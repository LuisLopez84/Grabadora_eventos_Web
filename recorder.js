if (window.__AUTOGEN_ACTIVE__) {
  // Already loaded
  console.log("AutoGen Recorder already active");
} else {
  window.__AUTOGEN_ACTIVE__ = true;
  window.__AUTOGEN_steps = [];

  function sel(e){
    if(!e) return '';
    if(e.id) return '#'+e.id;
    if(e.className && typeof e.className === 'string' && e.className.trim()){
      return e.tagName.toLowerCase() + '.' + e.className.trim().split(/\s+/).join('.');
    }
    return e.tagName.toLowerCase();
  }

  function resolveShadowSelector(el){
    let path = [];
    let current = el;

    while(current){
      const part = sel(current);
      path.unshift(part);

      const root = current.getRootNode && current.getRootNode();
      if(root && root.host) current = root.host;
      else current = current.parentElement;
    }

    return path.join(" >> ");
  }

  function handler(ev){
    try{
      const t = ev.target;
      if(!t) return;
      const rect = t.getBoundingClientRect ? t.getBoundingClientRect() : { x: 0, y:0 };
      const step = {
        ts: new Date().toISOString(),
        action: ev.type,
        selector: resolveShadowSelector(t),
        tag: t.tagName,
        value: (t.value !== undefined ? t.value : null),
        x: rect.x || 0,
        y: rect.y || 0
      };
      window.__AUTOGEN_steps.push(step);
    }catch(e){ console.error("recorder handler error", e); }
  }

  ["click","input","change"].forEach(evt =>
    document.addEventListener(evt, handler, true)
  );

  window.saveRecording = function(){
    try{
      const data = JSON.stringify(window.__AUTOGEN_steps, null, 2);
      const blob = new Blob([data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      // Use chrome.downloads if available (from extension), otherwise fallback to anchor
      if (typeof chrome !== "undefined" && chrome.downloads && chrome.downloads.download) {
        chrome.downloads.download({ url: url, filename: "autogen_recording_" + Date.now() + ".json" }, function() {
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        });
      } else {
        const a = document.createElement("a");
        a.href = url;
        a.download = "autogen_recording_" + Date.now() + ".json";
        a.click();
        URL.revokeObjectURL(url);
      }
      console.log("Recording saved");
    }catch(e){ console.error("saveRecording error", e); }
  };

  console.log("AutoGen Recorder initialized on:", location.href);
}
