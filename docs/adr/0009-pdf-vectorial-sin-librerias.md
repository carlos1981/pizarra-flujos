# 0009 · PDF vectorial propio, leído del lienzo, sin librerías

- **Estado:** Aceptada
- **Fecha:** 2026-12-22 (versión 3.8)

## Contexto
Se necesitaba exportar a PDF en local (a veces sin internet) y en el artefacto, donde abrir la ventana de impresión no es fiable. Las librerías habituales (jsPDF, html2canvas) rompen 0002 y además producen imágenes, no vectores.

## Decisión
- El PDF se genera en el navegador leyendo lo que hay dibujado: cajas y estilos (`getComputedStyle`), líneas de texto (`Range.getClientRects`) y flechas (`path` en SVG).
- Se escribe directamente como PDF 1.4: Helvetica con WinAnsi, transparencias con ExtGState y compresión con `CompressionStream` cuando existe.
- La página crece con el diagrama, a escala de lectura.
- Las fichas (y el Gherkin) se maquetan aparte, en A4.

## Alternativas consideradas
- **`window.print()`:** no funciona bien dentro del artefacto y no controla el tamaño de página.
- **Captura a imagen:** pierde calidad al ampliar y pesa más.
- **jsPDF o similar:** añade una dependencia (ver 0002).

## Consecuencias
- El PDF sale fiel a la pizarra y vectorial.
- Limitaciones aceptadas: Helvetica en lugar de IBM Plex Sans (cada línea se ajusta con `Tz`), los iconos SVG pequeños no salen y los caracteres fuera de cp1252 se sustituyen.
- Cualquier cambio visual de las tarjetas aparece solo en el PDF. Elementos nuevos que no deban salir se excluyen en `pdfCapture`.
