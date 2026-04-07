# Plan: Compresor de Imágenes

## Objetivo
Reducir peso de imágenes (KB) manteniendo calidad visual aceptable.

## Alcance MVP (una sola página)
- Carga de imagen.
- Control de calidad (0.1–1.0).
- Vista previa antes/después con tamaños.
- Botón descargar imagen comprimida.

## Flujo de usuario (1 paso)
1. Usuario sube imagen y ajusta calidad.
2. Descarga versión más ligera.

## Requisitos funcionales
- Mostrar tamaño original y tamaño final.
- Permitir compresión progresiva.
- Soportar JPG/WEBP en salida MVP.

## Requisitos no funcionales
- Todo local en navegador.
- No bloquear UI en imágenes medianas.
- Resultados consistentes.

## Implementación sugerida
- Usar `canvas` + `toBlob(type, quality)`.
- Si entrada es PNG, permitir salida JPG/WEBP con aviso.
- Comparar ratio de compresión en UI.

## Criterios de aceptación
- El archivo final pesa menos que el original en casos típicos.
- Se mantiene legibilidad visual razonable.
- Errores de archivo/formato se muestran claramente.

## Tareas de ejecución
1. Maquetar UI de carga y calidad.
2. Implementar compresión por canvas.
3. Mostrar comparación antes/después.
4. Agregar descarga.
5. Probar con fotos grandes y pequeñas.

