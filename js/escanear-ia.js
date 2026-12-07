// escanear-ia.js — PANTALLA "ESCANEAR (IA)" — versión beta
// Cámara → foto → [Analizar con IA] → detector local (ONNX/WASM) → confirmas material
// Si el detector falla o no está seguro, el flujo manual sigue intacto.
import { MATERIALES, CENTROS, materialPorId, precioTexto, estadoInfo } from './datos.js';
import { esc, tieneCoordenadas } from './utils.js';
import { detectar, UMBRAL } from './detector.js';

const video = document.querySelector('[data-video]');
const foto = document.querySelector('[data-foto]');
const canvas = document.querySelector('[data-canvas]');
const lona = document.querySelector('[data-lona]');
const botonIniciar = document.querySelector('[data-iniciar]');
const botonCapturar = document.querySelector('[data-capturar]');
const botonReiniciar = document.querySelector('[data-reiniciar]');
const botonAnalizar = document.querySelector('[data-analizar]');
const mensaje = document.querySelector('[data-mensaje]');
const estadoIA = document.querySelector('[data-ia]');
const contenedorMateriales = document.querySelector('[data-materiales]');
const resultados = document.querySelector('[data-resultados]');

let stream = null;
let analizando = false;
let ultimasCajas = [];

function mostrarMensaje(texto, tipo = 'info') {
  mensaje.hidden = false;
  mensaje.textContent = texto;
  mensaje.classList.toggle('aviso--alerta', tipo === 'alerta');
}

function ocultarMensaje() {
  mensaje.hidden = true;
}

function detenerCamara() {
  if (!stream) return;
  stream.getTracks().forEach((pista) => pista.stop());
  stream = null;
  video.srcObject = null;
  video.hidden = true;
}

async function iniciarCamara() {
  ocultarMensaje();

  if (!navigator.mediaDevices?.getUserMedia) {
    mostrarMensaje(
      'Tu navegador no permite la cámara en esta dirección. Abre la app desde ' +
        'http://localhost:8000 en lugar de hacer doble clic en el archivo.',
      'alerta'
    );
    return;
  }

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
      audio: false
    });

    video.srcObject = stream;
    video.hidden = false;
    foto.hidden = true;
    botonCapturar.hidden = false;
    botonIniciar.hidden = true;
    botonReiniciar.hidden = true;
    botonAnalizar.hidden = true;
    await video.play();
  } catch (error) {
    const textos = {
      NotAllowedError: 'Diste "bloquear" al permiso de cámara. Actívalo en el candado de la barra de direcciones.',
      NotFoundError: 'No encontramos una cámara en este dispositivo. Usa la selección manual de abajo.',
      NotReadableError: 'Otra aplicación está usando la cámara. Cierra Zoom, Teams o la app de cámara.'
    };
    mostrarMensaje(textos[error.name] ?? `No pudimos abrir la cámara (${error.name}).`, 'alerta');
    botonIniciar.hidden = false;
  }
}

function tomarFoto() {
  if (!video.videoWidth) return;

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const contexto = canvas.getContext('2d');
  contexto.drawImage(video, 0, 0, canvas.width, canvas.height);

  foto.src = canvas.toDataURL('image/jpeg', 0.85);
  foto.hidden = false;
  video.hidden = true;
  botonCapturar.hidden = true;
  botonAnalizar.hidden = false;
  botonAnalizar.disabled = false;
  botonReiniciar.hidden = false;
  limpiarIA();

  detenerCamara();
  mostrarMensaje('Foto lista. Puedes analizarla con IA o elegir el material tú.');
}

function limpiarIA() {
  ultimasCajas = [];
  lona.getContext('2d').clearRect(0, 0, lona.width, lona.height);
  estadoIA.hidden = true;
  estadoIA.textContent = '';
  estadoIA.dataset.tono = '';
}

// Dibuja las cajas sobre la foto. La foto usa object-fit: contain, así que
// hay que mapear las coordenadas de la imagen real al rectángulo mostrado.
function dibujarCajas(detecciones) {
  ultimasCajas = detecciones;

  const rect = foto.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  const dpr = window.devicePixelRatio || 1;
  lona.width = Math.round(rect.width * dpr);
  lona.height = Math.round(rect.height * dpr);

  const ctx = lona.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);

  const iw = foto.naturalWidth || canvas.width;
  const ih = foto.naturalHeight || canvas.height;
  const escala = Math.min(rect.width / iw, rect.height / ih);
  const ox = (rect.width - iw * escala) / 2;
  const oy = (rect.height - ih * escala) / 2;

  ctx.lineWidth = 3;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textBaseline = 'top';

  for (const deteccion of detecciones) {
    const [x1, y1, x2, y2] = deteccion.caja;
    const x = ox + x1 * escala;
    const y = oy + y1 * escala;
    const w = Math.max(2, (x2 - x1) * escala);
    const h = Math.max(2, (y2 - y1) * escala);

    ctx.strokeStyle = deteccion.id ? '#0f7a4d' : '#d08a00';
    ctx.strokeRect(x, y, w, h);

    const texto = `${deteccion.etiqueta} ${Math.round(deteccion.confianza * 100)}%`;
    const ancho = Math.min(ctx.measureText(texto).width + 12, rect.width);
    const alto = 22;
    const ty = y - alto >= 0 ? y - alto : y;

    ctx.fillStyle = deteccion.id ? 'rgba(15,122,77,.92)' : 'rgba(208,138,0,.92)';
    ctx.fillRect(x, ty, ancho, alto);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(texto, x + 6, ty + 4);
  }
}

async function analizar() {
  if (analizando) return;
  analizando = true;

  botonAnalizar.disabled = true;
  botonAnalizar.textContent = 'Analizando…';
  ocultarMensaje();
  estadoIA.hidden = false;
  estadoIA.dataset.tono = '';
  estadoIA.textContent = 'Preparando el detector…';

  try {
    const detecciones = await detectar(canvas, (texto) => {
      estadoIA.textContent = texto;
    });
    dibujarCajas(detecciones);

    const segura = detecciones.find((d) => d.id && d.confianza >= UMBRAL);

    if (!segura) {
      const otra = detecciones[0];
      estadoIA.dataset.tono = 'alerta';
      estadoIA.textContent = otra
        ? `No estoy seguro (${otra.etiqueta} ${Math.round(otra.confianza * 100)} %). Elige el material.`
        : 'No detecté un residuo claro. Elige el material.';
      return;
    }

    const material = materialPorId(segura.id);
    const pct = Math.round(segura.confianza * 100);
    estadoIA.dataset.tono = 'ok';
    const pista = segura.etiqueta === 'plástico'
      ? ' Si es plástico rígido, elige ese material.'
      : '';
    estadoIA.textContent =
      `Sugerencia: ${material?.nombre ?? segura.etiqueta} (${pct} %). ` +
      `Confírmalo abajo.${pista}`;

    mostrarCentros(segura.id);
  } catch (error) {
    console.error('[detector]', error);
    estadoIA.dataset.tono = 'alerta';
    estadoIA.textContent =
      'No se pudo analizar la foto. Elige el material manualmente; el resto funciona igual.';
  } finally {
    analizando = false;
    botonAnalizar.disabled = false;
    botonAnalizar.textContent = 'Analizar con IA (beta)';
  }
}

function crearBotonesMaterial() {
  contenedorMateriales.innerHTML = MATERIALES.map(
    (m) => `
      <li>
        <button class="chip" type="button" data-id="${m.id}">
          <span aria-hidden="true">${m.icono}</span> ${m.nombre}
        </button>
      </li>`
  ).join('');

  contenedorMateriales.querySelectorAll('[data-id]').forEach((boton) => {
    boton.addEventListener('click', () => mostrarCentros(boton.dataset.id));
  });
}

function mostrarCentros(idMaterial) {
  const material = materialPorId(idMaterial);
  const centros = CENTROS.filter((c) => c.materiales.includes(idMaterial));

  contenedorMateriales.querySelectorAll('[data-id]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.id === idMaterial));
  });

  if (centros.length === 0) {
    resultados.innerHTML = `
      <p class="aviso aviso--alerta">
        Todavía no tenemos un centro registrado para ${esc(material?.nombre ?? 'este material')}.
        Estamos levantando el directorio.
      </p>`;
    return;
  }

  const tarjetas = centros
    .map((centro) => {
      const precio = centro.precios?.[idMaterial] ?? null;
      const etiqueta = estadoInfo(centro.estado);
      const enlace = tieneCoordenadas(centro)
        ? `<a class="boton boton--primario boton--mini"
             href="https://www.google.com/maps/dir/?api=1&destination=${centro.lat},${centro.lng}"
             target="_blank" rel="noopener">Cómo llegar</a>`
        : '<span class="tarjeta__meta">Ubicación pendiente</span>';

      return `
        <article class="tarjeta">
          <div class="tarjeta__cab">
            <h3>${esc(centro.nombre)}</h3>
            ${etiqueta.visible
              ? `<span class="insignia insignia--${etiqueta.clase}">${etiqueta.texto}</span>`
              : ''}
          </div>
          <p class="tarjeta__dir">${esc(centro.direccion)}</p>
          <dl class="precios">
            <div><dt>${esc(material?.nombre ?? idMaterial)}</dt><dd>${esc(precioTexto(precio))}</dd></div>
          </dl>
          <p class="tarjeta__dir">${esc(centro.condiciones)}</p>
          <div class="tarjeta__pie">
            <span class="tarjeta__meta">${esc(centro.horario)}</span>
            ${enlace}
          </div>
        </article>`;
    })
    .join('');

  resultados.innerHTML = `
    <h2>Dónde llevar tu ${esc(material?.nombre ?? 'residuo')}</h2>
    <div class="rejilla">${tarjetas}</div>`;
}

crearBotonesMaterial();

botonIniciar.addEventListener('click', iniciarCamara);
botonCapturar.addEventListener('click', tomarFoto);
botonAnalizar.addEventListener('click', analizar);
botonReiniciar.addEventListener('click', () => {
  foto.hidden = true;
  botonReiniciar.hidden = true;
  botonAnalizar.hidden = true;
  botonIniciar.hidden = false;
  limpiarIA();
  iniciarCamara();
});

// Si cambia el tamaño de la ventana, las cajas se reacomodan.
window.addEventListener('resize', () => {
  if (ultimasCajas.length && !foto.hidden) dibujarCajas(ultimasCajas);
});

window.addEventListener('pagehide', detenerCamara);
