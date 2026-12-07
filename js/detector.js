//detección de residuos con ONNX Runtime Web (100% local)
// Modelo: ditoow/trashscan8n (YOLOv8n, licencia MIT)
//   entrada : images  [1, 3, 640, 640] float32
//   salida  : output0 [1, 9, 8400]    (4 coords + 5 clases, 8400 anclas)
// La foto nunca sale del dispositivo: la inferencia ocurre en el navegador.

const LADO = 640;        // tamaño de entrada del modelo
const CONF = 0.45;       // umbral de confianza (por debajo: "no estoy seguro")
const IOU = 0.45;        // solapamiento máximo entre cajas
const RELLENO = 114;     // gris del letterbox (igual que Ultralytics)

// clases del modelo y su id en datos.js (null = no es un material de la app)
// OJO: el modelo no distingue PET de plástico rígido; ambos son "plastic".
// Se mapea a 'pet' porque el caso de uso principal es la botella y porque
// 'pet' tiene 6 centros en el directorio (frente a 1 de 'plastico').
// La persona siempre confirma, y la interfaz avisa de la ambigüedad.
const A_ID = {
  paper: 'papel',
  plastic: 'pet',
  metal: 'metal',
  organic: null,
  other: null
};

const NOMBRES = {
  paper: 'papel',
  plastic: 'plástico',
  metal: 'metal',
  organic: 'orgánico',
  other: 'otro'
};


const URL_MODELO = new URL('../modelo/basura.onnx', import.meta.url).href;
const URL_VENDOR = new URL('./vendor/', import.meta.url).href;
const URL_ORT = new URL('./vendor/ort.min.js', import.meta.url).href;

let sesion = null;
let enCurso = null;
let lienzoTmp = null;

export const CLASES = Object.keys(A_ID);
export const UMBRAL = CONF;

function cargarScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
    document.head.appendChild(s);
  });
}

async function asegurarOrt() {
  if (globalThis.ort) return globalThis.ort;
  await cargarScript(URL_ORT);
  if (!globalThis.ort) throw new Error('ONNX Runtime no quedó disponible.');
  return globalThis.ort;
}

async function descargarModelo(alEstado) {
  const respuesta = await fetch(URL_MODELO);
  if (!respuesta.ok) {
    throw new Error(`No se pudo descargar el modelo (HTTP ${respuesta.status}).`);
  }

  const total = Number(respuesta.headers.get('content-length')) || 0;
  if (!respuesta.body || !total) {
    return new Uint8Array(await respuesta.arrayBuffer());
  }

  const lector = respuesta.body.getReader();
  const trozos = [];
  let leido = 0;

  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    trozos.push(value);
    leido += value.length;
    alEstado?.(`Descargando modelo… ${Math.round((leido / total) * 100)} %`);
  }

  const salida = new Uint8Array(leido);
  let posicion = 0;
  for (const trozo of trozos) {
    salida.set(trozo, posicion);
    posicion += trozo.length;
  }
  return salida;
}

/** Carga el modelo una sola vez. Devuelve la sesión. */
export function cargarDetector(alEstado) {
  if (sesion) return Promise.resolve(sesion);
  if (enCurso) return enCurso;

  enCurso = (async () => {
    const ort = await asegurarOrt();

    // Sin cabeceras COOP/COEP (GitHub Pages) los hilos no funcionan: 1 hilo.
    ort.env.wasm.wasmPaths = URL_VENDOR;
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.simd = true;

    alEstado?.('Preparando el modelo…');
    const bytes = await descargarModelo(alEstado);

    alEstado?.('Iniciando el detector…');
    const s = await ort.InferenceSession.create(bytes, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all'
    });

    sesion = s;
    return s;
  })();

  enCurso.catch(() => { enCurso = null; });
  return enCurso;
}

/** Convierte la foto a un tensor NCHW 640x640 con letterbox. */
function aTensor(ort, fuente) {
  const iw = fuente.width || fuente.videoWidth || fuente.naturalWidth;
  const ih = fuente.height || fuente.videoHeight || fuente.naturalHeight;

  if (!lienzoTmp) {
    lienzoTmp = document.createElement('canvas');
    lienzoTmp.width = LADO;
    lienzoTmp.height = LADO;
  }

  const ctx = lienzoTmp.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = `rgb(${RELLENO},${RELLENO},${RELLENO})`;
  ctx.fillRect(0, 0, LADO, LADO);

  const r = Math.min(LADO / iw, LADO / ih);
  const nw = Math.round(iw * r);
  const nh = Math.round(ih * r);
  const dx = Math.floor((LADO - nw) / 2);
  const dy = Math.floor((LADO - nh) / 2);

  ctx.drawImage(fuente, dx, dy, nw, nh);

  const px = ctx.getImageData(0, 0, LADO, LADO).data;
  const area = LADO * LADO;
  const datos = new Float32Array(3 * area);

  for (let i = 0, p = 0; i < area; i++, p += 4) {
    datos[i] = px[p] / 255;
    datos[i + area] = px[p + 1] / 255;
    datos[i + 2 * area] = px[p + 2] / 255;
  }

  return { tensor: new ort.Tensor('float32', datos, [1, 3, LADO, LADO]), iw, ih, r, dx, dy };
}

function solape(a, b) {
  const x1 = Math.max(a[0], b[0]);
  const y1 = Math.max(a[1], b[1]);
  const x2 = Math.min(a[2], b[2]);
  const y2 = Math.min(a[3], b[3]);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  if (inter <= 0) return 0;
  const ua = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter;
  return ua > 0 ? inter / ua : 0;
}

function nms(cajas, puntajes, ids) {
  const conservar = [];
  const clases = [...new Set(ids)];

  for (const clase of clases) {
    let cola = ids
      .map((id, i) => (id === clase ? i : -1))
      .filter((i) => i >= 0)
      .sort((a, b) => puntajes[b] - puntajes[a]);

    while (cola.length) {
      const mejor = cola.shift();
      conservar.push(mejor);
      cola = cola.filter((i) => solape(cajas[mejor], cajas[i]) < IOU);
    }
  }

  return conservar;
}

/**
 * Detecta residuos en una imagen ya capturada.
 * @param {HTMLCanvasElement|HTMLImageElement|HTMLVideoElement} fuente
 * @returns {Promise<Array<{id: string|null, etiqueta: string, confianza: number, caja: number[]}>>}
 */
export async function detectar(fuente, alEstado) {
  if (!fuente) throw new Error('No hay imagen que analizar.');
  if (fuente.tagName === 'IMG' && !fuente.complete) {
    await fuente.decode().catch(() => {});
  }

  const s = await cargarDetector(alEstado);
  const ort = globalThis.ort;
  const { tensor, iw, ih, r, dx, dy } = aTensor(ort, fuente);

  const salida = await s.run({ images: tensor });
  const datos = salida[s.outputNames[0]].data;

  const anclas = 8400;
  const nc = CLASES.length;

  const cajas = [];
  const puntajes = [];
  const ids = [];

  for (let i = 0; i < anclas; i++) {
    let mejor = 0;
    let clase = 0;
    for (let c = 0; c < nc; c++) {
      const p = datos[(4 + c) * anclas + i];
      if (p > mejor) { mejor = p; clase = c; }
    }
    if (mejor < CONF) continue;

    const cx = datos[i];
    const cy = datos[anclas + i];
    const w = datos[2 * anclas + i];
    const h = datos[3 * anclas + i];

    cajas.push([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]);
    puntajes.push(mejor);
    ids.push(clase);
  }

  return nms(cajas, puntajes, ids)
    .map((i) => {
      const etiqueta = CLASES[ids[i]];
      // deshacer el letterbox y limitar a los bordes de la foto
      const caja = [
        Math.max(0, (cajas[i][0] - dx) / r),
        Math.max(0, (cajas[i][1] - dy) / r),
        Math.min(iw, (cajas[i][2] - dx) / r),
        Math.min(ih, (cajas[i][3] - dy) / r)
      ];
      return {
        id: A_ID[etiqueta] ?? null,
        etiqueta: NOMBRES[etiqueta] ?? etiqueta,
        confianza: puntajes[i],
        caja
      };
    })
    .sort((a, b) => b.confianza - a.confianza);
}

/** Libera la sesión (memoria) cuando ya no se usa. */
export async function liberar() {
  if (!sesion) return;
  try { await sesion.release?.(); } catch { /* sin release */ }
  sesion = null;
  enCurso = null;
}
