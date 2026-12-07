// datos.js — BASE DE DATOS DE LA APP
// Aquí se edita TODO el contenido: materiales, estados y centros.
// Ningún otro archivo debe tener datos "a mano".
// Orden: MATERIALES → ESTADOS → CENTROS → funciones auxiliares.

export const MATERIALES = [ // lista de materiales que se pueden reciclar, con icono y nombre
  // id = identificador único, icono = emoji, nombre = texto
  // El primer elemento es "Todos" para el filtro general.
  //Catálogo maestro. Los id (pet, lata…) son las llaves que usan todos los filtros.
  { id: 'todos',       nombre: 'Todos',         icono: '♻' },
  { id: 'pet',         nombre: 'Botella PET',   icono: '🍶' },
  { id: 'lata',        nombre: 'Lata y aluminio', icono: '🥫' },
  { id: 'carton',      nombre: 'Cartón',        icono: '📦' },
  { id: 'papel',       nombre: 'Papel',         icono: '📄' },
  { id: 'vidrio',      nombre: 'Vidrio',        icono: '🍾' },
  { id: 'metal',       nombre: 'Metales',       icono: '🔩' },
  { id: 'plastico',    nombre: 'Plástico rígido', icono: '🧴' },
  { id: 'electronicos', nombre: 'Electrónicos', icono: '💻' },
  { id: 'tapa',        nombre: 'Tapa plástica', icono: '🔵' },


];

// Etiquetas de estado para no repetir la lógica en cada pantalla. 
export const ESTADOS = { //Traduce 'itinerante' a texto y color. visible: false esconde "Sin verificar" sin borrar el dato.
  verificado:       { texto: 'Verificado',    clase: 'verificado',    visible: true  },
  'no-verificado':  { texto: 'Sin verificar', clase: 'no-verificado', visible: true },
  itinerante:       { texto: 'Itinerante',    clase: 'itinerante',    visible: true  }
};

export function estadoInfo(estado) { //Devuelve el objeto de ESTADOS para un centro dado. Si no existe, devuelve {visible: false}.
  return ESTADOS[estado] ?? { texto: '', clase: '', visible: false };
}

//DIRECCION, MATERIALES Y HORARIO DE CADA RECICLADORA 
export const CENTROS = [  // lista de centros de acopio, con coordenadas, materiales y precios
  // id = identificador único, nombre = texto, tipo = 'privada' o 'programa', esEjemplo = true/false, 
  // estado = 'verificado', 'no-verificado' o 'itinerante', direccion = texto, lat/lng = coordenadas, 
  // materiales = array de id de materiales, precios = objeto con precio por material, condiciones = texto, 
  // horario = texto, telefono = texto, verificado = fecha o null, fuente = texto, nota = texto o null
  // Los precios son opcionales y pueden omitirse si no se conocen.
  //La base real: 12 centros con dirección, coordenadas, materiales, precios, horario, fuente.
  // Los centros itinerantes no tienen dirección ni coordenadas fijas, solo el nombre del programa y la sede de la jornada.
  {
    id: 'chet-01',
    nombre: 'Recicla por tu Futuro',
    tipo: 'programa',
    esEjemplo: false,
    estado: 'itinerante',
    direccion: 'Domo Hábitat 1, C. Úrsulo Galván, Col. Proterritorio, C.P. 77086',
    lat: 18.53433,
    lng: -88.30371,
    materiales: ['lata', 'pet', 'papel', 'carton', 'plastico'],
    precios: {},
    condiciones:
      'Aluminio desde 2 kg, PET desde 10 kg, papel y cartón desde 30 kg, HDPE desde 30 kg. Todo limpio, separado y comprimido. Se cambia por canasta alimentaria; solo familias inscritas con identificación oficial vigente.',
    horario: 'Por jornada. Última confirmada: viernes 2 de octubre, 9:00 a 14:00. Sin fecha publicada para diciembre 2026.',
    telefono: null,
    verificado: null,
    fuente: 'Sede y fecha: HE. Dirección y coordenadas: GM.',
    nota: 'Programa estatal itinerante: la sede cambia en cada jornada.'
  },
  {
    id: 'chet-02',
    nombre: 'Transforma y Recolecta',
    tipo: 'programa',
    esEjemplo: false,
    estado: 'itinerante',
    direccion: 'Estacionamiento del Zoológico Payo Obispo, Av. Insurgentes s/n, Col. 17 de Octubre, C.P. 77015',
    lat: 18.51986,
    lng: -88.30382,
    materiales: ['electronicos'],
    precios: {},
    condiciones:
      'Recibe celulares, tabletas, computadoras, televisores, cafeteras, microondas, licuadoras, planchas, cargadores, baterías externas, impresoras y equipos de sonido.',
    horario: 'Por jornada. La de enero fue el sábado 17, 10:00 a 13:00. Sin fecha anunciada para 2026.',
    telefono: null,
    verificado: null,
    fuente: 'Sede y horario: HE. Materiales: LV y R360. Estado: QF.',
    nota: 'El 3 de noviembre de 2026 se reportó una jornada con 14 toneladas recolectadas. En 2025 también recibió llantas y aceite usado.'
  },
  {
    id: 'chet-03',
    nombre: "Recicladora Los Inge's",
    tipo: 'privada',
    esEjemplo: false,
    estado: 'verificado',
    direccion: 'Av. Constituyentes del 74, entre Otilio Montaño y Margarita Maza, C.P. 77086. Sin número exterior',
    lat: 18.5334,
    lng: -88.2956,
    materiales: ['lata', 'metal', 'pet'],
    precios: {},
    condiciones:
      'Compra aluminio (bote, perfil, traste, rin, spray), cobre, bronce, radiadores, acero inoxidable, fierro, baterías de auto y PET.',
    horario: 'Lun a Vie 9:00–17:00 · Sáb 9:00–15:30 · Dom cerrado',
    telefono: '983 141 1486',
    verificado: '2026-12-05 · llamada, en persona y Google Maps',
    fuente: 'Dirección, teléfono y materiales: RM. Horario: CM y GM.',
    nota: null
  },
  {
    id: 'chet-04',
    nombre: 'Recuperadora de Cartón del Sureste',
    tipo: 'privada',
    esEjemplo: false,
    estado: 'verificado',
    direccion: 'Zona Sin Asignación, C.P. 77014. Sin calle registrada',
    lat: 18.54259,
    lng: -88.27129,
    materiales: ['papel', 'carton'],
    precios: {},
    condiciones: 'Fibras secundarias (papel y cartón). Otros materiales requieren verificación.',
    horario: 'Lun a Vie 8:00–17:30 · Sáb 8:00–13:00 · Dom cerrado',
    telefono: '983 120 6388',
    verificado: '2026-12-05 · llamada telefónica',
    fuente: 'Dirección, teléfono y materiales: RM. Horario: CM y GM.',
    nota: null
  },
  {
    id: 'chet-05',
    nombre: 'Centro de Acopio CHETUMAL',
    tipo: 'privada',
    esEjemplo: false,
    estado: 'verificado',
    direccion: 'Col. David Gustavo, C.P. 77013. Sin calle ni número',
    lat: 18.50977,
    lng: -88.29897,
    materiales:['lata', 'carton', 'metal'],
    precios: {},
    condiciones: 'Confirmar por teléfono antes de llevar el material.',
    horario: 'Lun a Vie 8:30–16:00 · Sáb 8:30–14:00 · Dom cerrado',
    telefono: null,
    verificado: '2026-12-06 · en persona',
    fuente: 'CM y GM.',
    nota: null
  },
  {
    id: 'chet-06',
    nombre: 'Chatarrería Rogelio',
    tipo: 'privada',
    esEjemplo: false,
    estado: 'verificado',
    direccion: 'Av. Bugambilias, esquina C. Manuel Acuña 640, Col. Jardines, C.P. 77026',
    lat: 18.51245,
    lng: -88.32227,
    materiales: ['metal'],
    precios: {},
    condiciones: 'Chatarrería: compra metales. Materiales exactos no confirmados por la fuente.',
    horario: 'Lun a Vie 7:00–17:00 · Sáb 7:00–15:30 · Dom 8:00–13:00',
    telefono: '983 102 7403',
    verificado: '2026-12-05 · llamada telefónica',
    fuente: 'CM y GM.',
    notaInterna: 'La ficha no publica lista de materiales.'
  },
  {
    id: 'chet-07',
    nombre: 'Recicladora Los Chinitos 2',
    tipo: 'privada',
    esEjemplo: false,
    estado: 'no-verificado',
    direccion: 'Bermudas 280, Col. Caribe, C.P. 77086',
    lat: 18.54514,
    lng: -88.30025,
    materiales: ['pet', 'lata'],
    precios: {},
    condiciones: 'Confirmar por teléfono.',
    horario: 'Lun a Vie 9:00–18:00 · Sáb y Dom 10:00–13:00 (solo lo publica CM)',
    telefono: '983 177 3822',
    verificado: null,
    fuente: 'Dirección y teléfono: CM y GM. Horario: CM.',
    notaInterna: 'El horario de fin de semana proviene de una sola fuente.'
  },
  {
    id: 'chet-08',
    nombre: 'La Chatarra',
    tipo: 'privada',
    esEjemplo: false,
    estado: 'verificado',
    direccion: 'Av. Maxuxac Mz 230 Lt 7, Col. Proterritorio, C.P. 77086',
    lat: 18.53203,
    lng: -88.28703,
    materiales: ['metal'],
    precios: {},
    condiciones: 'Desechos metálicos. El registro la clasifica como comercio al por mayor de desechos metálicos.',
    horario: 'Horario sin confirmar',
    telefono: '983 118 4185',
    verificado: '2026-12-06 · en persona',
    fuente: 'GM, CM y ME.',
    notaInterna: 'Las fuentes dan dos domicilios distintos: Av. Maxuxac Mz 230 Lt 7 (GM) y Av. Machuxac 376 L3 (ME). También dos teléfonos: 983 118 4185 y 983 137 4397. Requiere verificación.'
  },
  {
    id: 'chet-09',
    nombre: 'Recuperadora del Sur',
    tipo: 'privada',
    esEjemplo: false,
    estado: 'verificado',
    direccion: 'C.P. 77086. Sin calle registrada',
    lat: 18.53219,
    lng: -88.2907,
    materiales: ['pet', 'metal', 'lata'],
    precios: {},
    condiciones: 'Materiales no documentados. Confirmar por teléfono.',
    horario: 'Lun a Vie 8:00–14:00 y 15:00–18:00 · Sáb 8:00–14:00 · Dom cerrado',
    telefono: null,
    verificado: '2026-12-06 · en persona',
    fuente: 'CM y GM.',
    nota: null
  },
  {
    id: 'chet-10',
    nombre: 'Recicladora Los Peques',
    tipo: 'privada',
    esEjemplo: false,
    estado: 'verificado',
    direccion: 'C.P. 77010. Sin calle registrada',
    lat: 18.52368,
    lng: -88.28434,
    materiales: ['metal', 'lata', 'carton', 'pet'],
    precios: {},
    condiciones: 'Confirmar por teléfono.',
    horario: 'Lun a Vie 8:00–17:00 · Sáb 8:00–14:00 · Dom cerrado',
    telefono: null,
    verificado: '2026-12-06 · en persona, antes de la lluvia', 
    fuente: 'CM y GM.',
    nota: null
  },
  {
    id: 'chet-11',
    nombre: 'Recicladora del Sureste',
    tipo: 'privada',
    esEjemplo: false,
    estado: 'no-verificado',
    direccion: 'Av. Insurgentes 118, C.P. 77010.',
    lat: 18.51776,
    lng: -88.2867,
    materiales: ['papel', 'carton'],
    precios: {},
    condiciones: 'Papel y cartón, según la categoría del directorio. Requiere verificación.',
    horario: 'Horario sin confirmar',
    telefono: '',
    verificado: null,
    fuente: 'PM, CM y GM.',
    notaInterna: ''
  },
  {
    id: 'chet-12',
    nombre: 'Centro Industrial de Reciclaje del Sur',
    tipo: 'privada',
    esEjemplo: false,
    estado: 'no-verificado',
    direccion: 'Carretera Federal s/n, C.P. 77965',
    lat: 18.51652,
    lng: -88.37513,
    materiales: ['pet', 'lata', 'vidrio', 'metal'],
    precios: {},
    condiciones: 'Verifica antes de acudir',
    horario: 'No publicado', 
    telefono: '998 839 0976',
    verificado: '2026-12-06 · en persona',
    fuente: 'CM y GM.',
    notaInterna: 'Las coordenadas quedan a unos 7.5 km al poniente del centro de Chetumal: confirmar si el predio está dentro de la ciudad. El teléfono tiene lada de Cancún (998).'
  }
]

export function materialPorId(id) { //Convierte 'pet' en "Botella PET" para mostrarlo.
  return MATERIALES.find((m) => m.id === id) ?? null;
}

export function centrosPorMaterial(id) { //Filtra por material. Hoy nadie la usa (cada pantalla filtra a su modo).
  if (!id || id === 'todos') return CENTROS;
  return CENTROS.filter((c) => c.materiales.includes(id));
}

//Fórmula de Haversine: distancia real entre dos coordenadas.
export function distanciaKm(lat1, lng1, lat2, lng2) { //Calcula la distancia entre dos coordenadas geográficas en km usando la fórmula de Haversine.
  const R = 6371; //RADIO DE LA TIERRA EN KM
  const rad = (grados) => (grados * Math.PI) / 180;

  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;

  return 2 * R * Math.asin(Math.sqrt(a));
}

export function precioTexto(precio) { //Convierte un número en texto para mostrarlo. null o undefined → "Consultar el precio", 
                                      // 0 → "Sin costo", >0 → "$X.XX / kg"
                                      //Convierte null → "Consultar el precio", 0 → "Sin costo".
  if (precio === null || precio === undefined) return 'Consultar el precio';
  if (precio === 0) return 'Sin costo';
  return `$${precio.toFixed(2)} / kg`;
}
