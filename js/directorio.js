//pinta y filtra la lista de centros de acopio.
import {
  MATERIALES,
  CENTROS,
  materialPorId,
  precioTexto,
  distanciaKm,
  estadoInfo
} from './datos.js';
import { esc, normalizar, tieneCoordenadas, evidencia } from './utils.js';

const contenedorFiltros = document.querySelector('[data-filtros]');
const lista = document.querySelector('[data-lista]');
const contador = document.querySelector('[data-contador]');
const buscador = document.querySelector('[data-buscador]');
const botonGeo = document.querySelector('[data-geo]');

const estado = {
  material: 'todos',
  texto: '',
  posicion: null 
};


function crearFiltros() {
  const opciones = [{ id: 'todos', nombre: 'Todos', icono: '♻' }, ...MATERIALES];

  contenedorFiltros.innerHTML = opciones
    .map(
      (m) => `
        <li>
          <button class="chip" type="button" data-material="${esc(m.id)}"
                  aria-pressed="${m.id === estado.material}">
            <span aria-hidden="true">${esc(m.icono)}</span> ${esc(m.nombre)}
          </button>
        </li>`
    )
    .join('');

  contenedorFiltros.querySelectorAll('[data-material]').forEach((boton) => {
    boton.addEventListener('click', () => {
      estado.material = boton.dataset.material;
      crearFiltros(); // repinta los aria-pressed
      render();
    });
  });
}

function crearTarjeta(centro) {
 
  const materiales = centro.materiales.length
    ? centro.materiales
        .map((id) => materialPorId(id)?.nombre ?? id)
        .map((nombre) => `<li>${esc(nombre)}</li>`)
        .join('')
    : '<li>Materiales por confirmar</li>';

  const precios = centro.materiales.length
    ? centro.materiales
        .map((id) => {
          const precio = centro.precios?.[id] ?? null;
          return `
            <div>
              <dt>${esc(materialPorId(id)?.nombre ?? id)}</dt>
              <dd>${esc(precioTexto(precio))}</dd>
            </div>`;
        })
        .join('')
    : '<div><dt>Precios</dt><dd>Sin confirmar</dd></div>';

  const distancia =
    typeof centro._distancia === 'number'
      ? `<span class="distancia">a ${centro._distancia.toFixed(1)} km</span> · `
      : '';

  const etiqueta = estadoInfo(centro.estado);
  const insignia = etiqueta.visible
    ? `<span class="insignia insignia--${etiqueta.clase}">${etiqueta.texto}</span>`
    : '';

  const telefono = centro.telefono
    ? `<a class="tarjeta__tel" href="tel:${esc(String(centro.telefono).replace(/\s/g, ''))}">
         ${esc(centro.telefono)}
       </a>`
    : '<span class="tarjeta__meta">Sin teléfono público</span>';

  const enlaceMapa = tieneCoordenadas(centro)
    ? `<a class="boton boton--primario boton--mini"
          href="https://www.google.com/maps/dir/?api=1&destination=${centro.lat},${centro.lng}"
          target="_blank" rel="noopener">Cómo llegar</a>`
    : '<span class="tarjeta__meta">Ubicación pendiente</span>';

  // La nota solo se muestra en programas itinerantes (ej: Fechas).
  const nota = centro.nota && centro.estado === 'itinerante'
    ? `<p class="tarjeta__nota">${esc(centro.nota)}</p>`
    : '';

  // La evidencia solo aparece en centros verificados: fecha y cómo se comprobó.
  const verificacion = evidencia(centro)
    ? `<p class="tarjeta__evidencia">✔ ${esc(evidencia(centro))}</p>`
    : '';

  return `
    <article class="tarjeta">
      <div class="tarjeta__cab">
        <h3>${esc(centro.nombre)}</h3>
        ${insignia}
      </div>
      <p class="tarjeta__dir">${esc(centro.direccion)}</p>
      <ul class="lista-materiales">${materiales}</ul>
      <dl class="precios">${precios}</dl>
      <p class="tarjeta__dir">${esc(centro.condiciones)}</p>
      ${nota}
      ${verificacion}
      <p class="tarjeta__meta">Horario: ${esc(centro.horario)}</p>
      <div class="tarjeta__pie">
        <span class="tarjeta__meta">${distancia}${telefono}</span>
        ${enlaceMapa}
      </div>
    </article>`;
}

function render() {
  // filtra por los materiales
  let filas = CENTROS.filter(
    (c) => estado.material === 'todos' || c.materiales.includes(estado.material)
  );

  //filtra por el texto
  if (estado.texto) {
    filas = filas.filter((c) =>
      normalizar(`${c.nombre} ${c.direccion}`).includes(estado.texto)
    );
  }

  //ordena por si hay cercanía por si hay GPS
  if (estado.posicion) {
    filas = filas
      .map((c) =>
        tieneCoordenadas(c)
          ? {
              ...c,
              _distancia: distanciaKm(
                estado.posicion.lat,
                estado.posicion.lng,
                c.lat,
                c.lng
              )
            }
          : { ...c }
      )
      .sort((a, b) => (a._distancia ?? Infinity) - (b._distancia ?? Infinity));
  }

  // d) pintar
  if (filas.length === 0) {
    const material = materialPorId(estado.material);
    lista.innerHTML = `
      <p class="aviso aviso--alerta">
        Ningún centro del directorio registra
        <strong>${esc(material?.nombre ?? 'ese material')}</strong> todavía.
        Es un hallazgo del levantamiento: no encontramos un comprador permanente
        de ese material en Chetumal. Estamos ampliando el directorio.
      </p>`;
  } else {
    lista.innerHTML = filas.map(crearTarjeta).join('');
  }

  contador.textContent = `${filas.length} centro${filas.length === 1 ? '' : 's'}`;
}


function pedirUbicacion() {
  if (!navigator.geolocation) {
    contador.textContent = 'Tu navegador no tiene GPS disponible';
    return;
  }

  botonGeo.disabled = true;
  botonGeo.textContent = 'Ubicando…';

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      estado.posicion = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      botonGeo.textContent = 'Ordenado por cercanía';
      render();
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

buscador.addEventListener('input', (evento) => {
  estado.texto = normalizar(evento.target.value.trim());
  render();
});

botonGeo.addEventListener('click', pedirUbicacion);

