// utils.js — AYUDAS COMPARTIDAS
//utilidades compartidas por las pantallas.
//Escapa el texto para insertarlo de forma segura dentro de HTML. 
export function esc(texto) {  // → vuelve seguro un texto antes de meterlo en HTML
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

//Minusculas y sin acentos, para búsquedas tolerantes (oton = Othón)
export function normalizar(texto) {   // quita acentos y mayúsculas para buscar
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function tieneCoordenadas(centro) {  //→ dice si un centro se puede pintar en el mapa
  return Number.isFinite(centro?.lat) && Number.isFinite(centro?.lng);
}

// Devuelve la evidencia SOLO si el centro está marcado como verificado.
// Así un centro ámbar nunca muestra una fecha de verificación.
export function evidencia(centro) {
  return centro?.estado === 'verificado' && centro.verificado
    ? String(centro.verificado)
    : '';
}


