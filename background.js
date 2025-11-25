// Background script para la extensión AutoGen QA Recorder
console.log('Background script cargado correctamente');

// Manejar la instalación de la extensión
chrome.runtime.onInstalled.addListener(() => {
  console.log('Extensión AutoGen QA Recorder instalada');
  // Inicializar el estado de grabación
  chrome.storage.local.set({ isRecording: false, recordedSteps: [] });
});

// Comunicación con el content script y popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Mensaje recibido en background:', message.action);

  switch (message.action) {
    case 'startRecording':
      chrome.storage.local.set({ isRecording: true, recordedSteps: [] });
      sendResponse({ status: 'recording_started' });
      break;

    case 'stopRecording':
      chrome.storage.local.get(['recordedSteps'], (result) => {
        const steps = result.recordedSteps || [];
        chrome.storage.local.set({ isRecording: false });
        sendResponse({
          status: 'recording_stopped',
          steps: steps
        });
      });
      return true;

    case 'downloadRecording':
      if (message.data && message.filename) {
        downloadJSON(message.data, message.filename);
        sendResponse({ status: 'download_started' });
      } else {
        sendResponse({ status: 'download_failed', error: 'Datos faltantes' });
      }
      break;

    case 'getRecordingStatus':
      chrome.storage.local.get(['isRecording', 'recordedSteps'], (result) => {
        sendResponse({
          isRecording: result.isRecording || false,
          stepCount: (result.recordedSteps || []).length
        });
      });
      return true;
  }
});

// Función para descargar el JSON
function downloadJSON(data, filename) {
  try {
    console.log('Iniciando descarga:', filename);

    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], {
      type: 'application/json;charset=utf-8'
    });

    const url = URL.createObjectURL(blob);

    chrome.downloads.download({
      url: url,
      filename: filename,
      saveAs: false
    }, (downloadId) => {
      if (chrome.runtime.lastError) {
        console.error('Error en chrome.downloads:', chrome.runtime.lastError);
        // Fallback: usar content script
        triggerDownloadViaContentScript(data, filename);
      } else {
        console.log('Descarga iniciada con ID:', downloadId);
        // Limpiar después de 30 segundos
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
    });

  } catch (error) {
    console.error('Error en downloadJSON:', error);
    triggerDownloadViaContentScript(data, filename);
  }
}

// Método alternativo que envía la descarga al content script
function triggerDownloadViaContentScript(data, filename) {
  console.log('Usando método alternativo de descarga');

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0] && tabs[0].id) {
      chrome.tabs.sendMessage(tabs[0].id, {
        action: 'triggerDownloadWithData',
        data: data,
        filename: filename
      }).catch(err => console.log('No se pudo enviar mensaje al content script:', err));
    }
  });
}

// Mantener vivo el service worker
chrome.runtime.onStartup.addListener(() => {
  console.log('Service worker iniciado');
});

// Escuchar cambios de pestaña para continuar la grabación
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url && tab.url.startsWith('http')) {
    chrome.storage.local.get(['isRecording'], (result) => {
      if (result.isRecording) {
        console.log('Pestaña actualizada, continuando grabación:', tab.url);
        setTimeout(() => {
          chrome.tabs.sendMessage(tabId, {
            action: 'continueRecording'
          }).catch(() => {
            console.log('Content script no disponible aún en:', tab.url);
          });
        }, 500);
      }
    });
  }
});