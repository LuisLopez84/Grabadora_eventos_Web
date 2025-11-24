document.getElementById("start").onclick = () =>
  chrome.runtime.sendMessage("START_RECORDING");

document.getElementById("stop").onclick = () =>
  chrome.runtime.sendMessage("STOP_RECORDING");

document.getElementById("download").onclick = () =>
  chrome.runtime.sendMessage("DOWNLOAD_RECORDING");
