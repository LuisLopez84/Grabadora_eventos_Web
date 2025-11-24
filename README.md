# AutoGen QA Recorder - Chrome Extension

**Qué hace**: Esta extensión inyecta un recorder en las páginas abiertas del navegador. Captura clicks, inputs y cambios (incluyendo elementos dentro de Shadow DOM) y permite descargar la grabación en formato JSON para ser transformada por AutoGen backend.

## Instalación (modo desarrollador)

1. Descomprime `autogen-recorder-extension.zip`.
2. Abre `chrome://extensions/` y activa *Modo desarrollador*.
3. Haz clic en *Cargar descomprimida* y selecciona la carpeta `autogen-recorder-extension`.

## Uso

1. Haz clic en el icono de la extensión y pulsa **Start Recording**.
2. Navega por la aplicación (login, módulos, etc.). La extensión se inyecta en cada página cargada.
3. Cuando termines, pulsa **Download JSON** en el popup (o ejecuta `saveRecording()` en la consola de la pestaña activa).
4. El JSON se guardará en tu carpeta Descargas.

## Notas

- La extensión usa `chrome.scripting.executeScript` para inyectar `recorder.js` en todas las pestañas abiertas.
- Si la página es de distinto origen y contiene `iframe` cross-origin, la extensión no podrá acceder al contenido de ese iframe por razones de seguridad del navegador.
