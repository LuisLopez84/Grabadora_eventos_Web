let lastUrl = location.href;

setInterval(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    chrome.runtime.sendMessage("URL_CHANGED");
  }
}, 500);

chrome.runtime.onMessage.addListener((msg) => {
  if (msg === "STOP_RECORDER") {
    window.__AUTOGEN_steps = [];
    window.__AUTOGEN_ACTIVE__ = false;
  }

  if (msg === "DOWNLOAD_JSON") {
    if (window.saveRecording) {
      window.saveRecording();
    } else {
      alert("No hay grabación activa.");
    }
  }
});
