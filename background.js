let recording = false;

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg === "START_RECORDING") {
    recording = true;
    injectIntoActiveTab();
  }

  if (msg === "STOP_RECORDING") {
    recording = false;
    chrome.tabs.query({}, tabs => {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, "STOP_RECORDER");
      });
    });
  }

  if (msg === "DOWNLOAD_RECORDING") {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      chrome.tabs.sendMessage(tabs[0].id, "DOWNLOAD_JSON");
    });
  }
});

function injectIntoActiveTab() {
  chrome.tabs.query({}, tabs => {
    tabs.forEach(tab => {
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["recorder.js"]
      });
    });
  });
}
