// escanear.js — PANTALLA "ESCANEAR"
// Cámara (getUserMedia) → foto → eliges material → mostrarCentros()
import { MATERIALES, CENTROS, materialPorId, precioTexto, estadoInfo } from './datos.js';
import { esc, tieneCoordenadas } from './utils.js';

const video = document.querySelector('[data-video]');
const foto = document.querySelector('[data-foto]');
const canvas = document.querySelector('[data-canvas]');
const botonIniciar = document.querySelector('[data-iniciar]');
const botonCapturar = document.querySelector('[data-capturar]');
const botonReiniciar = document.querySelector('[data-reiniciar]');
const mensaje = document.querySelector('[data-mensaje]');
const contenedorMateriales = document.querySelector('[data-materiales]');
const resultados = document.querySelector('[data-resultados]');

let stream = null;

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
  botonReiniciar.hidden = false;

  detenerCamara();
  mostrarMensaje('Foto lista. Ahora confirma el material.');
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
botonReiniciar.addEventListener('click', () => {
  foto.hidden = true;
  botonReiniciar.hidden = true;
  botonIniciar.hidden = false;
  iniciarCamara();
});

window.addEventListener('pagehide', detenerCamara);

