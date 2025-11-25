document.addEventListener('DOMContentLoaded', function() {
  const startBtn = document.getElementById('startBtn');
  const stopBtn = document.getElementById('stopBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const statusDiv = document.getElementById('status');
  const stepCountDiv = document.getElementById('stepCount');

  // Verificar estado actual
  updateStatus();

  startBtn.addEventListener('click', startRecording);
  stopBtn.addEventListener('click', stopRecording);
  downloadBtn.addEventListener('click', downloadRecording);

  function updateStatus() {
    chrome.runtime.sendMessage({ action: 'getRecordingStatus' }, (response) => {
      if (response) {
        if (response.isRecording) {
          statusDiv.textContent = 'Grabando...';
          statusDiv.className = 'recording';
          startBtn.disabled = true;
          stopBtn.disabled = false;
          downloadBtn.disabled = true;
        } else {
          statusDiv.textContent = 'Grabación Detenida';
          statusDiv.className = 'stopped';
          startBtn.disabled = false;
          stopBtn.disabled = true;
          downloadBtn.disabled = response.stepCount === 0;
        }
        stepCountDiv.textContent = `Pasos grabados: ${response.stepCount || 0}`;
      }
    });
  }

  function startRecording() {
    chrome.runtime.sendMessage({ action: 'startRecording' }, (response) => {
      if (response && response.status === 'recording_started') {
        updateStatus();

        // Enviar mensaje a todas las pestañas para iniciar grabación
        chrome.tabs.query({}, (tabs) => {
          tabs.forEach(tab => {
            if (tab.url && tab.url.startsWith('http')) {
              chrome.tabs.sendMessage(tab.id, { action: 'startRecording' })
                .catch(err => console.log('No se pudo contactar la pestaña:', tab.url));
            }
          });
        });
      }
    });
  }

  function stopRecording() {
    chrome.runtime.sendMessage({ action: 'stopRecording' }, (response) => {
      if (response && response.status === 'recording_stopped') {
        updateStatus();

        // Enviar mensaje a todas las pestañas para detener grabación
        chrome.tabs.query({}, (tabs) => {
          tabs.forEach(tab => {
            if (tab.url && tab.url.startsWith('http')) {
              chrome.tabs.sendMessage(tab.id, { action: 'stopRecording' })
                .catch(err => console.log('No se pudo contactar la pestaña:', tab.url));
            }
          });
        });
      }
    });
  }

function downloadRecording() {
  console.log('Iniciando proceso de descarga...');

  chrome.storage.local.get(['recordedSteps'], (result) => {
    // VERIFICACIÓN MÁS ROBUSTA
    const steps = result.recordedSteps || [];
    if (steps.length > 0) {
      console.log(`Preparando ${steps.length} pasos para descarga`);

      const recordingData = {
        metadata: {
          name: 'AutoGen Recording',
          version: '1.1',
          created: new Date().toISOString(),
          totalSteps: steps.length,
          description: 'Grabación automática de flujo de usuario'
        },
        steps: steps  // Usar la variable steps en lugar de result.recordedSteps
      };

      // Generar nombre de archivo con timestamp legible
      const now = new Date();
      const timestamp = `${now.getFullYear()}-${(now.getMonth()+1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}_${now.getHours().toString().padStart(2, '0')}-${now.getMinutes().toString().padStart(2, '0')}-${now.getSeconds().toString().padStart(2, '0')}`;
      const filename = `autogen_recording_${timestamp}.json`;

      console.log('Enviando datos para descarga...');

      chrome.runtime.sendMessage({
        action: 'downloadRecording',
        data: recordingData,
        filename: filename
      }, (response) => {
        if (chrome.runtime.lastError) {
          console.error('Error al enviar mensaje:', chrome.runtime.lastError);
          alert('Error al iniciar descarga: ' + chrome.runtime.lastError.message);
          return;
        }

        if (response && response.status === 'download_started') {
          console.log('Descarga iniciada correctamente');
          alert(`✅ Descarga iniciada\nArchivo: ${filename}\nRevisa tu carpeta de Descargas`);
        } else {
          console.log('Respuesta inesperada:', response);
          alert('⚠️ La descarga se inició pero puede que necesites permisos adicionales');
        }
      });

    } else {
      console.log('No hay datos para descargar');
      alert('❌ No hay datos grabados para descargar.\nPrimero inicia una grabación, realiza algunas acciones y luego detén la grabación.');
    }
  });
}

  // Actualizar estado cada segundo cuando está grabando
  setInterval(() => {
    chrome.runtime.sendMessage({ action: 'getRecordingStatus' }, (response) => {
      if (response && response.isRecording) {
        stepCountDiv.textContent = `Pasos grabados: ${response.stepCount || 0}`;
      }
    });
  }, 1000);
});