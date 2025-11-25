// Content Script para grabar interacciones incluyendo Shadow DOM
class DOMRecorder {
  constructor() {
    this.recordedSteps = [];
    this.isRecording = false;
    this.boundHandlers = new Map(); // Para almacenar los handlers bindeados
    this.init();
  }

  init() {
    console.log('DOM Recorder inicializado');

    // Escuchar mensajes del background/popup
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      console.log('Content script recibió:', message.action);
      switch (message.action) {
        case 'startRecording':
          this.startRecording();
          sendResponse({ status: 'started' });
          break;

        case 'stopRecording':
          this.stopRecording();
          sendResponse({ status: 'stopped' });
          break;

        case 'continueRecording':
          if (this.isRecording) {
            this.recordPageLoad();
          }
          sendResponse({ status: 'continued' });
          break;
      }
      return true;
    });

    // Verificar estado actual al cargar
    chrome.storage.local.get(['isRecording'], (result) => {
      if (result.isRecording) {
        this.isRecording = true;
        this.setupEventListeners();
        this.recordPageLoad();
      }
    });
  }

  startRecording() {
    this.isRecording = true;
    this.recordedSteps = [];
    this.setupEventListeners();
    this.recordPageLoad();
    console.log('Grabación iniciada en:', window.location.href);
  }

  stopRecording() {
    this.isRecording = false;
    this.removeEventListeners();

    // Enviar datos grabados al background
    chrome.storage.local.get(['recordedSteps'], (result) => {
      const allSteps = [...(result.recordedSteps || []), ...this.recordedSteps];
      chrome.storage.local.set({ recordedSteps: allSteps });
    });

    console.log('Grabación detenida. Pasos:', this.recordedSteps.length);
  }

  setupEventListeners() {
    // Crear handlers bindeados y almacenarlos
    const handlers = {
      click: this.handleClick.bind(this),
      dblclick: this.handleDoubleClick.bind(this),
      contextmenu: this.handleRightClick.bind(this),
      input: this.handleInput.bind(this),
      change: this.handleChange.bind(this),
      submit: this.handleSubmit.bind(this),
      keydown: this.handleKeyDown.bind(this),
      keyup: this.handleKeyUp.bind(this),
      focus: this.handleFocus.bind(this),
      blur: this.handleBlur.bind(this)
    };

    this.boundHandlers = handlers;

    // Agregar event listeners
    Object.entries(handlers).forEach(([event, handler]) => {
      document.addEventListener(event, handler, true);
    });

    console.log('Event listeners configurados');
  }

  removeEventListeners() {
    // Remover event listeners usando los handlers almacenados
    Object.entries(this.boundHandlers).forEach(([event, handler]) => {
      document.removeEventListener(event, handler, true);
    });

    this.boundHandlers.clear();
    console.log('Event listeners removidos');
  }

  recordStep(step) {
    if (!this.isRecording) return;

    const fullStep = {
      timestamp: new Date().toISOString(),
      url: window.location.href,
      title: document.title,
      ...step
    };

    this.recordedSteps.push(fullStep);

    // Actualizar almacenamiento global
    chrome.storage.local.get(['recordedSteps'], (result) => {
      const allSteps = [...(result.recordedSteps || []), fullStep];
      chrome.storage.local.set({ recordedSteps: allSteps });
    });
  }

  recordPageLoad() {
    this.recordStep({
      action: 'page_load',
      element: {
        tagName: 'BODY',
        url: window.location.href,
        title: document.title
      }
    });
  }

  // Manejar eventos de clic (incluyendo Shadow DOM)
  handleClick(event) {
    const element = this.findElementInShadowDOM(event.target);
    if (this.shouldRecordElement(element)) {
      this.recordStep({
        action: 'click',
        element: this.getElementInfo(element),
        coordinates: {
          x: event.clientX,
          y: event.clientY
        }
      });
    }
  }

  handleDoubleClick(event) {
    const element = this.findElementInShadowDOM(event.target);
    if (this.shouldRecordElement(element)) {
      this.recordStep({
        action: 'double_click',
        element: this.getElementInfo(element),
        coordinates: {
          x: event.clientX,
          y: event.clientY
        }
      });
    }
  }

  handleRightClick(event) {
    const element = this.findElementInShadowDOM(event.target);
    if (this.shouldRecordElement(element)) {
      this.recordStep({
        action: 'right_click',
        element: this.getElementInfo(element),
        coordinates: {
          x: event.clientX,
          y: event.clientY
        }
      });
    }
  }

  handleInput(event) {
    const element = this.findElementInShadowDOM(event.target);
    if (this.shouldRecordElement(element) && element.value !== undefined) {
      this.recordStep({
        action: 'input',
        element: this.getElementInfo(element),
        value: element.value,
        inputType: element.type
      });
    }
  }

  handleChange(event) {
    const element = this.findElementInShadowDOM(event.target);
    if (this.shouldRecordElement(element)) {
      this.recordStep({
        action: 'change',
        element: this.getElementInfo(element),
        value: element.value,
        checked: element.checked,
        selected: element.selected
      });
    }
  }

  handleSubmit(event) {
    event.preventDefault();
    const element = this.findElementInShadowDOM(event.target);
    this.recordStep({
      action: 'form_submit',
      element: this.getElementInfo(element)
    });
  }

  handleKeyDown(event) {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) {
      this.recordStep({
        action: 'key_down',
        element: this.getElementInfo(event.target),
        key: event.key,
        code: event.code
      });
    }
  }

  handleKeyUp(event) {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) {
      this.recordStep({
        action: 'key_up',
        element: this.getElementInfo(event.target),
        key: event.key,
        code: event.code
      });
    }
  }

  handleFocus(event) {
    const element = this.findElementInShadowDOM(event.target);
    if (this.shouldRecordElement(element)) {
      this.recordStep({
        action: 'focus',
        element: this.getElementInfo(element)
      });
    }
  }

  handleBlur(event) {
    const element = this.findElementInShadowDOM(event.target);
    if (this.shouldRecordElement(element)) {
      this.recordStep({
        action: 'blur',
        element: this.getElementInfo(element)
      });
    }
  }

  // Buscar elementos en Shadow DOM
  findElementInShadowDOM(element) {
    let currentElement = element;

    // Navegar hacia arriba a través de los shadow roots
    while (currentElement && currentElement !== document) {
      if (currentElement.getRootNode() instanceof ShadowRoot) {
        // Este elemento está en un Shadow DOM
        const shadowHost = currentElement.getRootNode().host;
        return shadowHost || currentElement;
      }
      currentElement = currentElement.parentElement;
    }

    return element;
  }

  shouldRecordElement(element) {
    // No grabar elementos del sistema o muy genéricos
    const ignoreTags = ['HTML', 'BODY', 'HEAD', 'SCRIPT', 'STYLE', 'META', 'LINK'];
    const ignoreTypes = ['hidden', 'password'];

    return element &&
           element.tagName &&
           !ignoreTags.includes(element.tagName) &&
           !ignoreTypes.includes(element.type);
  }

  getElementInfo(element) {
    const info = {
      tagName: element.tagName,
      id: element.id || '',
      className: element.className || '',
      name: element.name || '',
      type: element.type || '',
      value: element.value || '',
      text: element.textContent?.substring(0, 100) || '', // Limitar longitud
      placeholder: element.placeholder || ''
    };

    // Obtener selector único si es posible
    info.selector = this.generateSelector(element);

    return info;
  }

  generateSelector(element) {
    if (element.id) {
      return `#${element.id}`;
    }

    if (element.className) {
      const classes = element.className.split(' ').filter(c => c).join('.');
      if (classes) {
        return `${element.tagName.toLowerCase()}.${classes}`;
      }
    }

    return element.tagName.toLowerCase();
  }
}

// ===== FUNCIONES DE DESCARGA (FUERA DE LA CLASE) =====

// Manejar descargas desde el background
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Content script recibió mensaje:', message.action);

  switch (message.action) {
    case 'triggerDownload':
      triggerDownload(message.url, message.filename);
      sendResponse({ status: 'download_triggered' });
      break;

    case 'triggerDownloadWithData':
      triggerDownloadWithData(message.data, message.filename);
      sendResponse({ status: 'download_with_data_triggered' });
      break;
  }
  return true;
});

// Función para activar descarga desde content script con URL
function triggerDownload(url, filename) {
  try {
    console.log('Activando descarga con URL:', filename);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    console.log('Descarga activada via content script:', filename);

    // Limpiar URL después de un tiempo
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
        console.log('URL revocada');
      } catch (e) {
        console.log('Error al revocar URL:', e);
      }
    }, 30000);

  } catch (error) {
    console.error('Error en triggerDownload:', error);
  }
}

// Función para activar descarga desde content script con datos
function triggerDownloadWithData(data, filename) {
  try {
    console.log('Activando descarga con datos:', filename);
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    console.log('Descarga con datos activada:', filename);

    // Limpiar URL después de un tiempo
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
        console.log('URL revocada');
      } catch (e) {
        console.log('Error al revocar URL:', e);
      }
    }, 30000);

  } catch (error) {
    console.error('Error en triggerDownloadWithData:', error);
  }
}

// Inicializar el grabador cuando se carga el content script
console.log('Cargando AutoGen QA Recorder...');
const domRecorder = new DOMRecorder();