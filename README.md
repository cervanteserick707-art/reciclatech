# ReciclaTech

Aplicación web móvil, libre y sin instalar, para saber **dónde reciclar en Othón P. Blanco
(Chetumal, Quintana Roo)**. Funciona sin conexión después de la primera visita.

## Qué hace

- **Escanear** (`escanear.html`): tomas una foto de tu residuo y eliges el material a mano.
- **Escanear con IA** (`escanear-ia.html`, beta): un modelo de visión **corre dentro de tu
  teléfono** y te sugiere el material. La foto nunca se sube a ningún servidor.
- **Directorio**: centros de acopio con precios, horarios y condiciones.
- **Mapa**: los centros geolocalizados.
- **Acerca**: información del proyecto.

Tú siempre confirmas el material. La IA sugiere; no decide.

> **Asistencia de IA en el desarrollo.** El código y las recomendaciones técnicas de
> este proyecto se produjeron con asistencia de inteligencia artificial, como apoyo
> para avanzar el prototipo. El autor definió el alcance, recopiló y verificó los datos
> en campo, probó el funcionamiento sin conexión y validó cada cambio. Ver
> "Uso de asistencia de inteligencia artificial" en `acerca.html`.

## Cómo abrirlo en local

No funciona con doble clic (`file://`): la cámara y los módulos necesitan un servidor.

```bash
cd VSCODE/reciclatech
python3 -m http.server 8000
```

Luego abre <http://localhost:8000/>.

## La IA (beta)

| Dato | Valor |
|---|---|
| Modelo | [`ditoow/trashscan8n`](https://huggingface.co/ditoow/trashscan8n) — YOLOv8n |
| Formato | ONNX (`modelo/basura.onnx`, 12.3 MB) |
| Runtime | `onnxruntime-web` 1.20.1 (WebAssembly) |
| Clases | `paper`, `plastic`, `metal`, `organic`, `other` |
| Entrada | 640×640 RGB (letterbox) |
| Umbral | 0.45 de confianza |
| Licencia | MIT |
| Dónde corre | En el dispositivo. Sin API, sin cuenta, sin fotos enviadas |

### Limitaciones declaradas

- **Cubre 3 de los 9 materiales** de la app: papel, plástico y metal. La clase
  `plastic` se mapea a PET porque el caso de uso principal es la botella y el modelo
  no distingue PET de plástico rígido. Vidrio, cartón, electrónicos y tapas se eligen
  a mano.
- Es un modelo **genérico** entrenado con residuos de otros países. En pruebas propias
  funciona bien con botellas y vasos de plástico; con latas, cartón y vidrio suele
  responder «no estoy seguro».
- Cuando la confianza es baja, la app **lo dice** en lugar de inventar un material.
- Primera carga: ~23 MB (12 MB del modelo + 11 MB del runtime). Después queda en caché
  y funciona sin internet.

### Por qué no se envía la foto a la nube

Privacidad, costo y funcionamiento en zonas sin señal. La inferencia local es la única
forma de cumplir las tres a la vez. El precio es el peso de la primera descarga.

## Estructura

```text
.
├── index.html / escanear.html / escanear-ia.html / directorio.html / mapa.html / acerca.html
├── css/base.css
├── js/
│   ├── app.js          menú, conexión, service worker
│   ├── datos.js        MATERIALES y CENTROS (fuente de la verdad)
│   ├── detector.js     modelo ONNX: preprocesado, inferencia, NMS
│   ├── escanear.js     flujo manual
│   ├── escanear-ia.js  flujo manual + botón de IA
│   └── vendor/         ort.min.js, wasm, leaflet
├── modelo/basura.onnx
└── sw.js               caché offline (v4)
```

## Créditos

- Modelo: `ditoow/trashscan8n` (MIT).
- Runtime: [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT).
- Mapas: [Leaflet](https://leafletjs.com/) + OpenStreetMap.

## Licencia

MIT. Ver `LICENSE`.
