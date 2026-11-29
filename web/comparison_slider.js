const { app } = window.comfyAPI.app;
const { api } = window.comfyAPI.api;

function createSlider(node) {
  const root = document.createElement("div");
  root.className = "image-comparison-slider-root";
  root.style.cssText = "display:flex;flex-direction:column;gap:7px;width:100%;padding:6px;box-sizing:border-box;background:#17191d;border-radius:5px;color:#eee";
  if (!document.getElementById("image-comparison-slider-style")) {
    const style = document.createElement("style");
    style.id = "image-comparison-slider-style";
    style.textContent = ".image-comparison-slider-root:fullscreen{width:100vw;height:100vh;padding:16px;gap:10px;border-radius:0;box-sizing:border-box}.image-comparison-slider-root:fullscreen [data-role=compare-stage]{height:auto!important;flex:1;min-height:0}";
    document.head.append(style);
  }

  const toolbar = document.createElement("div");
  toolbar.style.cssText = "display:flex;align-items:center;justify-content:space-between;min-height:28px;color:#bbb;font:11px system-ui,sans-serif";
  const hint = document.createElement("span");
  hint.textContent = "Arraste a linha para comparar";
  const fullscreenButton = document.createElement("button");
  fullscreenButton.type = "button";
  fullscreenButton.textContent = "Tela cheia ⛶";
  fullscreenButton.title = "Alternar tela cheia";
  fullscreenButton.style.cssText = "border:1px solid #484b50;border-radius:4px;padding:4px 9px;color:#eee;background:#292b30;cursor:pointer";
  toolbar.append(hint, fullscreenButton);

  const stage = document.createElement("div");
  stage.dataset.role = "compare-stage";
  stage.style.cssText = "position:relative;width:100%;height:220px;overflow:hidden;background:#08090b;cursor:ew-resize;touch-action:none;user-select:none";
  const imageA = document.createElement("img");
  imageA.alt = "Imagem A";
  imageA.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none";
  const imageBClip = document.createElement("div");
  imageBClip.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none";
  const imageB = document.createElement("img");
  imageB.alt = "Imagem B";
  imageB.style.cssText = "position:absolute;top:0;left:0;width:100%;height:100%;max-width:none;object-fit:contain;pointer-events:none";
  imageBClip.append(imageB);
  const divider = document.createElement("div");
  divider.style.cssText = "position:absolute;top:0;bottom:0;left:50%;width:2px;background:white;box-shadow:0 0 4px #000;transform:translateX(-1px);pointer-events:none";
  const handle = document.createElement("div");
  handle.textContent = "↔";
  handle.style.cssText = "position:absolute;left:50%;top:50%;display:grid;place-items:center;width:32px;height:32px;border:2px solid white;border-radius:50%;background:#202328;color:white;font:16px system-ui;transform:translate(-50%,-50%);box-shadow:0 1px 5px #000;pointer-events:none";
  const badge = (text, side) => {
    const el = document.createElement("span");
    el.textContent = text;
    el.style.cssText = `position:absolute;top:8px;${side}:8px;padding:3px 7px;border-radius:3px;background:#000a;color:#fff;font:11px system-ui;pointer-events:none`;
    return el;
  };
  stage.append(imageA, imageBClip, divider, handle, badge("A", "left"), badge("B", "right"));

  const range = document.createElement("input");
  range.type = "range";
  range.min = "0";
  range.max = "100";
  range.value = "50";
  range.setAttribute("aria-label", "Posição do slider de comparação");
  range.style.cssText = "width:100%;margin:0;accent-color:#5ca9ff;cursor:ew-resize";
  const status = document.createElement("div");
  status.textContent = "Execute o node para comparar as imagens.";
  status.style.cssText = "color:#bbb;font:11px/1.4 system-ui,sans-serif";
  root.append(toolbar, stage, range, status);

  const widget = node.addDOMWidget("comparison_slider", "IMAGE_COMPARISON_SLIDER", root, {
    serialize: false,
    hideOnZoom: false,
    getMinHeight: () => 260,
    getMaxHeight: () => 260,
  });
  widget.serializeValue = () => undefined;
  for (const event of ["pointerdown", "mousedown", "wheel"]) {
    root.addEventListener(event, (e) => e.stopPropagation());
  }
  fullscreenButton.addEventListener("click", async (event) => {
    event.stopPropagation();
    try {
      if (document.fullscreenElement === root) await document.exitFullscreen();
      else await root.requestFullscreen();
    } catch (error) {
      status.textContent = `Não foi possível abrir tela cheia: ${error.message}`;
    }
  });

  const state = { root, stage, imageA, imageB, imageBClip, divider, handle, range,
    status, disposed: false, revision: 0, dragging: false };
  const onFullscreenChange = () => {
    fullscreenButton.textContent = document.fullscreenElement === root ? "Sair da tela cheia ⛶" : "Tela cheia ⛶";
  };
  document.addEventListener("fullscreenchange", onFullscreenChange);
  const setPosition = (value) => {
    const position = Math.max(0, Math.min(100, Number(value)));
    state.position = position;
    range.value = String(position);
    imageBClip.style.clipPath = `inset(0 0 0 ${position}%)`;
    divider.style.left = `${position}%`;
    handle.style.left = `${position}%`;
  };
  setPosition(50);
  range.addEventListener("input", (event) => {
    event.stopPropagation();
    setPosition(range.value);
  });
  const setFromPointer = (event) => {
    const rect = stage.getBoundingClientRect();
    setPosition(((event.clientX - rect.left) / rect.width) * 100);
  };
  stage.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
    state.dragging = true;
    stage.setPointerCapture(event.pointerId);
    setFromPointer(event);
  });
  stage.addEventListener("pointermove", (event) => {
    if (!state.dragging) return;
    event.stopPropagation();
    setFromPointer(event);
  });
  const stopDragging = (event) => {
    if (event) event.stopPropagation();
    state.dragging = false;
  };
  stage.addEventListener("pointerup", stopDragging);
  stage.addEventListener("pointercancel", stopDragging);

  state.load = (comparison) => {
    if (!comparison?.a?.filename || !comparison?.b?.filename) return;
    const revision = ++state.revision;
    status.textContent = "Carregando imagens…";
    let loaded = 0;
    const onLoad = () => {
      if (state.disposed || revision !== state.revision) return;
      loaded += 1;
      if (loaded === 2) status.textContent = "Arraste a linha ou use o controle para comparar.";
    };
    const onError = () => {
      if (!state.disposed && revision === state.revision) status.textContent = "Não foi possível carregar as imagens. Execute o node novamente.";
    };
    imageA.onload = onLoad;
    imageB.onload = onLoad;
    imageA.onerror = onError;
    imageB.onerror = onError;
    const urlFor = (file) => {
      const query = new URLSearchParams({ filename: file.filename, subfolder: file.subfolder ?? "", type: file.type ?? "temp" });
      return api.apiURL(`/view?${query}`);
    };
    imageA.src = urlFor(comparison.a);
    imageB.src = urlFor(comparison.b);
  };
  state.dispose = () => {
    state.disposed = true;
    state.revision += 1;
    document.removeEventListener("fullscreenchange", onFullscreenChange);
    root.remove();
  };
  return state;
}

app.registerExtension({
  name: "ComfyUI.ImageComparisonSlider",
  async beforeRegisterNodeDef(nodeType, nodeData) {
    if (nodeData?.name !== "ComfyUIImageComparisonSlider") return;
    const onNodeCreated = nodeType.prototype.onNodeCreated;
    nodeType.prototype.onNodeCreated = function (...args) {
      const result = onNodeCreated?.apply(this, args);
      this._imageComparisonSlider = createSlider(this);
      return result;
    };
    const onExecuted = nodeType.prototype.onExecuted;
    nodeType.prototype.onExecuted = function (message) {
      const result = onExecuted?.apply(this, arguments);
      this._imageComparisonSlider?.load(message?.comparison_slider?.[0]);
      return result;
    };
    const onRemoved = nodeType.prototype.onRemoved;
    nodeType.prototype.onRemoved = function (...args) {
      this._imageComparisonSlider?.dispose();
      return onRemoved?.apply(this, args);
    };
  },
});
