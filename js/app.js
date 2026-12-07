// directorio.js — PANTALLA "CENTROS DE ACOPIO"
// Flujo: crearFiltros() → render() → crearTarjeta()
// render() filtra por material + texto + cercanía y pinta la lista.
const botonMenu = document.querySelector('[data-menu]');
const nav = document.querySelector('[data-nav]');

botonMenu?.addEventListener('click', () => {
  const abierto = nav.dataset.abierto === 'true';
  nav.dataset.abierto = String(!abierto);
  botonMenu.setAttribute('aria-expanded', String(!abierto));
});


const indicador = document.querySelector('[data-conexion]');

function pintarConexion() {
  if (!indicador) return;
  const enLinea = navigator.onLine;
  indicador.textContent = enLinea ? 'Con conexión' : 'Sin conexión · datos locales';
  indicador.dataset.estado = enLinea ? 'online' : 'offline';
}

window.addEventListener('online', pintarConexion);
window.addEventListener('offline', pintarConexion);
pintarConexion();

const anio = document.querySelector('[data-anio]');
if (anio) anio.textContent = String(new Date().getFullYear());

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .catch((error) => console.warn('Service worker no registrado:', error));
  });
}
