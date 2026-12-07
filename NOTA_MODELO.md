# Nota del modelo — ReciclaTech IA (beta)

Documento técnico de la IA de `escanear-ia.html`. Los valores están verificados
contra los archivos reales del repositorio, no contra la documentación del autor.

## Ficha

| Campo | Valor |
|---|---|
| Nombre | `trashscan8n` |
| Autor | `ditoow` (Hugging Face) |
| Tipo | Detección de objetos (YOLOv8n) |
| Exportador | PyTorch 2.11.0 / Ultralytics |
| Archivo | `modelo/basura.onnx` — 12 268 356 bytes |
| SHA-256 | `16a67dd3155931cd00abd655dfaa11cc8fc564b3746c3f7c1da10a170c202b07` |
| Licencia | MIT |

## Entrada y salida (verificadas con onnxruntime)

```text
entrada : images   [1, 3, 640, 640]  float32
salida  : output0  [1, 9, 8400]      float32
```

`9 = 4 coordenadas (cx, cy, w, h) + 5 clases`. `8400` son las anclas de las tres
escalas del detector. **No hay objectness**: a diferencia de YOLOv5, la puntuación
de cada caja es directamente la probabilidad de la clase.

## Clases

| Índice | Clase | id en `datos.js` |
|---|---|---|
| 0 | `paper` | `papel` |
| 1 | `plastic` | `pet` |
| 2 | `metal` | `metal` |
| 3 | `organic` | — (no es material de la app) |
| 4 | `other` | — |

Las clases 3 y 4 devuelven `id: null` y la interfaz responde «no estoy seguro».

**Nota sobre `plastic`:** el modelo no distingue PET de plástico rígido. Se mapea a
`pet` porque el caso de uso principal es la botella y porque `pet` tiene 6 centros en
el directorio, frente a 1 de `plastico`. La interfaz avisa de la ambigüedad y la
persona siempre confirma.

## Preprocesado

1. Letterbox a 640×640 conservando la proporción, relleno gris `rgb(114,114,114)`.
2. Normalización a `[0, 1]` dividiendo entre 255.
3. Reordenado de HWC a NCHW.

El postproceso deshace el letterbox antes de dibujar, por eso las cajas coinciden
con la foto original.

## Postproceso

1. Recorrer las 8400 anclas y quedarse con `max(probabilidades)`.
2. Descartar por debajo de **0.45** (`CONF` en `js/detector.js`).
3. NMS por clase con IoU **0.45** (`IOU`).
4. Ordenar por confianza y mapear a id.

## Runtime

| Campo | Valor |
|---|---|
| Librería | `onnxruntime-web` 1.20.1 |
| Backend | `wasm` |
| Hilos | **1** — sin cabeceras COOP/COEP los hilos no arrancan |
| Archivos | `js/vendor/ort.min.js`, `ort-wasm-simd-threaded.mjs`, `ort-wasm-simd-threaded.wasm` |

## Rendimiento medido

Chromium 131 headless, escritorio, servidor local:

| Caso | Tiempo |
|---|---|
| Carga del modelo + primera inferencia | ~0.8 s (local, sin red real) |
| Inferencia posterior | < 0.2 s |

Pendiente: medir en un teléfono real con datos móviles. Esa cifra es la que
importa para la entrega.

## Pruebas de aceptación (imágenes reales)

Umbral 0.45. Resultados obtenidos con el modelo actual:

| Imagen | Resultado | ¿Correcto? |
|---|---|---|
| Botella de plástico | `plastic` 72 % | ✅ |
| Montón de latas | sin detección | ✅ (no inventa) |
| Caja de cartón | sin detección | ✅ (no inventa) |
| Botellas de vidrio | `other` 90 % → rechazado | ✅ (no hay clase vidrio) |
| Montón de basura | sin detección | ✅ |

Conclusión honesta: el modelo es **conservador**. Acierta en plástico y prefiere
callar antes que adivinar. Eso es aceptable para una beta con confirmación manual,
pero **no cubre los nueve materiales**.

## Prueba de aceptación propuesta para la defensa

1. Abrir `escanear-ia.html`.
2. Activar cámara, centrar una botella de plástico y tomar la foto.
3. Pulsar «Analizar con IA (beta)».
4. Verificar: caja verde sobre el residuo, sugerencia con porcentaje y chip
   «Plástico rígido» preseleccionado.
5. Repetir con un objeto que **no** sea residuo (una mano, la mesa).
   Debe responder «No detecté un residuo claro».
6. Activar el modo avión y repetir: debe seguir funcionando tras la primera carga.

## Modelos descartados y por qué

| Modelo | Motivo del descarte |
|---|---|
| `ditoow/trashscan8s` | 43 MB, sin mejora medible frente a la 8n |
| `avgsoyam/yolo-garbage-detector-onnx` | Puntuaciones máximas de 0.03: modelo sin entrenar |
| `sengtha/iany-waste-v1` | Es un clasificador, no un detector; confianzas de 20-30 % |
| COCO-SSD | Solo conoce `bottle`, `wine glass` y `cup`; exige tfjs 4.x (incompatible con el entorno actual) |
| Roboflow / APIs en la nube | Envían la foto fuera del dispositivo; se descartó por privacidad |

## Cómo actualizar el modelo

1. Sustituir `modelo/basura.onnx` por el nuevo export.
2. Si cambian las clases, actualizar `A_ID` y `NOMBRES` en `js/detector.js`.
3. Ajustar `CONF` si el nuevo modelo es más o menos conservador.
4. Subir la versión de `CACHE` en `sw.js`.
5. Repetir la tabla de pruebas de aceptación.
