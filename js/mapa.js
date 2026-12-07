// mapa.js — PANTALLA "MAPA"
// Crea el mapa Leaflet, pinta un marcador por centro y sus popups.
// render() se vuelve a llamar cada vez que cambias de filtro.
import { //pinta y filtra la lista de centros de acopio, materiales, precios y estados.
  MATERIALES,
  CENTROS,
  materialPorId,
  precioTexto,
  estadoInfo
} from './datos.js';
import { esc, tieneCoordenadas, evidencia } from './utils.js';

const contenedorFiltros = document.querySelector('[data-filtros]');
const contador = document.querySelector('[data-contador]');
const botonGeo = document.querySelector('[data-geo]');
const nodoMapa = document.querySelector('[data-mapa]');

const CENTRO_CHETUMAL = [18.5145, -88.3035];
const estado = { material: 'todos' };

const mapa = L.map(nodoMapa, {
  center: CENTRO_CHETUMAL,
  zoom: 13,
  scrollWheelZoom: false 
});

mapa.on('click', () => mapa.scrollWheelZoom.enable());

L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; colaboradores de OpenStreetMap'
}).addTo(mapa);

const capaCentros = L.layerGroup().addTo(mapa);

function popupDe(centro) {
  const etiqueta = estadoInfo(centro.estado);

  const materiales = centro.materiales.length
    ? centro.materiales
        .map((id) => esc(materialPorId(id)?.nombre ?? id))
        .join(' · ')
    : 'Materiales por confirmar';

  const precios = centro.materiales.length
    ? centro.materiales
        .map((id) => {
          const precio = centro.precios?.[id] ?? null;
          return `${esc(materialPorId(id)?.nombre ?? id)}: ${esc(precioTexto(precio))}`;
        })
        .join('<br>')
    : 'Precios sin confirmar';

  const telefono = centro.telefono
    ? `<br><a href="tel:${esc(String(centro.telefono).replace(/\s/g, ''))}">${esc(centro.telefono)}</a>`
    : '';

  const enlace = tieneCoordenadas(centro)
    ? `<a href="https://www.google.com/maps/dir/?api=1&destination=${centro.lat},${centro.lng}"
          target="_blank" rel="noopener">Cómo llegar</a>`
    : 'Ubicación pendiente';

  const verificacion = evidencia(centro)
    ? `<small class="popup__evidencia">✔ ${esc(evidencia(centro))}</small><br>`
    : '';

  return `
    <strong>${esc(centro.nombre)}</strong><br>
    ${etiqueta.visible ? `<em>${etiqueta.texto}</em><br>` : ''}
    ${esc(centro.direccion)}<br>
    <small>${materiales}</small><br>
    <small>${precios}</small><br>
    <small>${esc(centro.horario)}</small>${telefono}<br>
    ${verificacion}
    ${enlace}`;
}

function iconoDe(centro) {
  const colores = {
    verificado: '#0f7a4d',        // lo confirmamos
    'no-verificado': '#d08a00',   // solo fuentes públicas
    itinerante: '#2a6fb0'         // programa con fecha variable
  };
  return L.divIcon({
    className: '',
    html: `<span style="display:block;width:18px;height:18px;border-radius:50%;
             background:${colores[centro.estado] ?? '#d08a00'};
             border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9]
  });
}

function render() {
  capaCentros.clearLayers();

  const visibles = CENTROS.filter(
    (c) =>
      tieneCoordenadas(c) &&
      (estado.material === 'todos' || c.materiales.includes(estado.material))
  );

  visibles.forEach((centro) => {
    L.marker([centro.lat, centro.lng], { icon: iconoDe(centro) })
      .bindPopup(popupDe(centro))
      .addTo(capaCentros);
  });

  contador.textContent = `${visibles.length} punto${visibles.length === 1 ? '' : 's'} en el mapa`;

  if (visibles.length > 0) {
    const limites = L.latLngBounds(visibles.map((c) => [c.lat, c.lng]));
    mapa.fitBounds(limites, { padding: [40, 40], maxZoom: 14 });
  }
}

function crearFiltros() {
  const opciones = [{ id: 'todos', nombre: 'Todos', icono: '♻' }, ...MATERIALES];

  contenedorFiltros.innerHTML = opciones
    .map(
      (m) => `
        <li>
          <button class="chip" type="button" data-material="${m.id}"
                  aria-pressed="${m.id === estado.material}">
            <span aria-hidden="true">${m.icono}</span> ${m.nombre}
          </button>
        </li>`
    )
    .join('');

  contenedorFiltros.querySelectorAll('[data-material]').forEach((boton) => {
    boton.addEventListener('click', () => {
      estado.material = boton.dataset.material;
      crearFiltros();
      render();
    });
  });
}

function centrarEnUsuario() {
  if (!navigator.geolocation) {
    contador.textContent = 'Tu navegador no tiene GPS disponible';
    return;
  }

  botonGeo.disabled = true;
  botonGeo.textContent = 'Ubicando…';

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const punto = [pos.coords.latitude, pos.coords.longitude];
      L.circleMarker(punto, {
        radius: 8,
        color: '#0f7a4d',
        fillColor: '#0f7a4d',
        fillOpacity: 0.9
      })
        .addTo(mapa)
        .bindPopup('Estás aquí');

      mapa.setView(punto, 14);
      botonGeo.disabled = false;
      botonGeo.textContent = 'Centrar en mi ubicación';
    },
    () => {
      botonGeo.disabled = false;
      botonGeo.textContent = 'Reintentar ubicación';
      contador.textContent = 'No pudimos obtener tu ubicación';
    },
    { timeout: 10000, maximumAge: 60000 }
  );
}

crearFiltros();
render();
botonGeo.addEventListener('click', centrarEnUsuario);

if (!navigator.onLine) {
  const nota = document.querySelector('[data-nota]');
  nota.textContent =
    'Sin conexión: las calles del mapa no cargan, pero los puntos y sus datos sí están disponibles.';
  nota.classList.add('aviso', 'aviso--alerta');
}

