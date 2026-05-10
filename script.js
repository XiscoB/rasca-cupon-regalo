(() => {
  const DEFAULT_CONFIG = {
    mode: "simple",
    brushRadius: 40,
    revealThresholdPercent: 50,
    completeThresholdPercent: 98,
    checkRevealIntervalMs: 300,
    feedbackVisibleMs: 1500,
    sampleStepPx: 4,
    simpleMessage: "🎉 ¡Sorpresa desbloqueada!",
    progressMessage: "Sigue rascando para conseguir tu enlace",
    linkText: "Ir a tu enlace",
    linkUrl: "",
    openInNewTab: false,
  };

  const scratchArea = {
    x: 0,
    y: 0,
    width: null,
    height: null,
  };

  const img = document.getElementById("coupon");
  const canvas = document.getElementById("scratch");
  const feedback = document.getElementById("feedback");
  const feedbackText = document.getElementById("feedbackText");
  const feedbackLink = document.getElementById("feedbackLink");

  if (!img || !canvas || !feedback || !feedbackText || !feedbackLink) {
    return;
  }

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return;
  }

  let dpr = Math.max(1, window.devicePixelRatio || 1);
  let scaledArea = { x: 0, y: 0, width: 0, height: 0 };
  let isDrawing = false;
  let lastPoint = null;
  let revealed = false;
  let linkReady = false;
  let lastRevealCheck = 0;
  let feedbackTimeoutId = null;
  let config = { ...DEFAULT_CONFIG };

  function clampNumber(value, min, max, fallback) {
    if (typeof value !== "number" || Number.isNaN(value)) {
      return fallback;
    }
    return Math.min(max, Math.max(min, value));
  }

  function normalizeUrl(url) {
    if (typeof url !== "string") {
      return "";
    }

    const trimmed = url.trim();
    if (!trimmed) {
      return "";
    }

    if (/^[a-z][a-z\d+.-]*:/i.test(trimmed)) {
      return trimmed;
    }

    return `https://${trimmed}`;
  }

  function applyUserConfig(rawConfig) {
    const mode = rawConfig?.mode === "link" ? "link" : "simple";
    const linkUrl = normalizeUrl(rawConfig?.linkUrl);

    config = {
      ...DEFAULT_CONFIG,
      mode,
      brushRadius: clampNumber(
        rawConfig?.brushRadius,
        4,
        120,
        DEFAULT_CONFIG.brushRadius,
      ),
      revealThresholdPercent: clampNumber(
        rawConfig?.revealThresholdPercent,
        1,
        100,
        DEFAULT_CONFIG.revealThresholdPercent,
      ),
      completeThresholdPercent: clampNumber(
        rawConfig?.completeThresholdPercent,
        1,
        100,
        DEFAULT_CONFIG.completeThresholdPercent,
      ),
      checkRevealIntervalMs: clampNumber(
        rawConfig?.checkRevealIntervalMs,
        50,
        5000,
        DEFAULT_CONFIG.checkRevealIntervalMs,
      ),
      feedbackVisibleMs: clampNumber(
        rawConfig?.feedbackVisibleMs,
        300,
        10000,
        DEFAULT_CONFIG.feedbackVisibleMs,
      ),
      sampleStepPx: clampNumber(
        rawConfig?.sampleStepPx,
        1,
        30,
        DEFAULT_CONFIG.sampleStepPx,
      ),
      simpleMessage:
        typeof rawConfig?.simpleMessage === "string" && rawConfig.simpleMessage
          ? rawConfig.simpleMessage
          : DEFAULT_CONFIG.simpleMessage,
      progressMessage:
        typeof rawConfig?.progressMessage === "string" &&
        rawConfig.progressMessage
          ? rawConfig.progressMessage
          : DEFAULT_CONFIG.progressMessage,
      linkText:
        typeof rawConfig?.linkText === "string" && rawConfig.linkText
          ? rawConfig.linkText
          : DEFAULT_CONFIG.linkText,
      linkUrl,
      openInNewTab:
        typeof rawConfig?.openInNewTab === "boolean"
          ? rawConfig.openInNewTab
          : DEFAULT_CONFIG.openInNewTab,
    };

    if (config.completeThresholdPercent < config.revealThresholdPercent) {
      config.completeThresholdPercent = config.revealThresholdPercent;
    }
  }

  function loadConfigFromGlobal() {
    if (!window.COUPON_CONFIG || typeof window.COUPON_CONFIG !== "object") {
      return false;
    }

    applyUserConfig(window.COUPON_CONFIG);
    return true;
  }

  async function loadConfig() {
    if (window.location.protocol === "file:") {
      loadConfigFromGlobal();
      return;
    }

    try {
      const response = await fetch("coupon.config.json", { cache: "no-store" });
      if (!response.ok) {
        loadConfigFromGlobal();
        return;
      }

      const json = await response.json();
      if (json && typeof json === "object") {
        applyUserConfig(json);
        return;
      }

      loadConfigFromGlobal();
    } catch {
      loadConfigFromGlobal();
    }
  }

  function pointInScratchArea(point) {
    return (
      point.x >= scaledArea.x &&
      point.x <= scaledArea.x + scaledArea.width &&
      point.y >= scaledArea.y &&
      point.y <= scaledArea.y + scaledArea.height
    );
  }

  function getPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  function clearFeedbackTimeout() {
    if (!feedbackTimeoutId) {
      return;
    }

    clearTimeout(feedbackTimeoutId);
    feedbackTimeoutId = null;
  }

  function hideFeedback() {
    feedback.classList.remove("is-visible");
    feedback.classList.remove("is-link-ready");
    feedbackText.textContent = "";
    feedbackLink.hidden = true;
    feedbackLink.removeAttribute("href");
    feedbackLink.removeAttribute("target");
    feedbackLink.removeAttribute("rel");
  }

  function showSimpleFeedback() {
    feedbackText.textContent = config.simpleMessage;
    feedbackLink.hidden = true;
    feedback.classList.remove("is-link-ready");
    feedback.classList.add("is-visible");

    clearFeedbackTimeout();
    feedbackTimeoutId = window.setTimeout(() => {
      feedback.classList.remove("is-visible");
      feedbackTimeoutId = null;
    }, config.feedbackVisibleMs);
  }

  function showLinkProgressFeedback() {
    feedbackText.textContent = config.progressMessage;
    feedbackLink.hidden = true;
    feedback.classList.remove("is-link-ready");
    feedback.classList.add("is-visible");
  }

  function showLinkReadyFeedback() {
    feedbackText.textContent = "Enlace desbloqueado:";
    feedbackLink.textContent = config.linkText;
    feedbackLink.href = config.linkUrl || "#";
    feedbackLink.hidden = false;

    if (config.openInNewTab) {
      feedbackLink.target = "_blank";
      feedbackLink.rel = "noopener noreferrer";
    } else {
      feedbackLink.target = "_self";
      feedbackLink.removeAttribute("rel");
    }

    feedback.classList.add("is-visible");
    feedback.classList.add("is-link-ready");
  }

  function drawScratchLayer() {
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    ctx.fillStyle = "#c0c0c0";
    ctx.fillRect(
      scaledArea.x,
      scaledArea.y,
      scaledArea.width,
      scaledArea.height,
    );

    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = "#8c8c8c";
    ctx.lineWidth = 1.5;

    for (
      let x = scaledArea.x - scaledArea.height;
      x < scaledArea.x + scaledArea.width + scaledArea.height;
      x += 12
    ) {
      ctx.beginPath();
      ctx.moveTo(x, scaledArea.y);
      ctx.lineTo(x + scaledArea.height, scaledArea.y + scaledArea.height);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#636363";
    ctx.font = "700 18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "RASCA AQUI",
      scaledArea.x + scaledArea.width / 2,
      scaledArea.y + scaledArea.height / 2,
    );
    ctx.restore();
  }

  function resetUnlockState() {
    revealed = false;
    linkReady = false;
    lastRevealCheck = 0;
    clearFeedbackTimeout();
    hideFeedback();
  }

  function resizeCanvasToImage() {
    const rect = img.getBoundingClientRect();
    if (
      !rect.width ||
      !rect.height ||
      !img.naturalWidth ||
      !img.naturalHeight
    ) {
      return;
    }

    dpr = Math.max(1, window.devicePixelRatio || 1);
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const scaleX = rect.width / img.naturalWidth;
    const scaleY = rect.height / img.naturalHeight;

    scaledArea = {
      x: scratchArea.x * scaleX,
      y: scratchArea.y * scaleY,
      width: (scratchArea.width ?? img.naturalWidth) * scaleX,
      height: (scratchArea.height ?? img.naturalHeight) * scaleY,
    };

    drawScratchLayer();
    resetUnlockState();
  }

  function eraseAt(point) {
    if (!pointInScratchArea(point)) {
      lastPoint = null;
      return;
    }

    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(point.x, point.y, config.brushRadius, 0, Math.PI * 2);
    ctx.fill();

    if (lastPoint && pointInScratchArea(lastPoint)) {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = config.brushRadius * 2;
      ctx.strokeStyle = "rgba(0, 0, 0, 1)";
      ctx.beginPath();
      ctx.moveTo(lastPoint.x, lastPoint.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
    }

    lastPoint = point;
  }

  function getScratchedPercentInArea() {
    if (scaledArea.width <= 0 || scaledArea.height <= 0) {
      return 0;
    }

    const x = Math.max(0, Math.floor(scaledArea.x * dpr));
    const y = Math.max(0, Math.floor(scaledArea.y * dpr));
    const width = Math.max(1, Math.floor(scaledArea.width * dpr));
    const height = Math.max(1, Math.floor(scaledArea.height * dpr));

    const maxWidth = Math.min(width, canvas.width - x);
    const maxHeight = Math.min(height, canvas.height - y);
    const imageData = ctx.getImageData(x, y, maxWidth, maxHeight).data;
    const step = Math.max(1, Math.floor(config.sampleStepPx * dpr));

    let transparent = 0;
    let samples = 0;

    for (let py = 0; py < maxHeight; py += step) {
      for (let px = 0; px < maxWidth; px += step) {
        const alpha = imageData[(py * maxWidth + px) * 4 + 3];
        if (alpha < 128) {
          transparent += 1;
        }
        samples += 1;
      }
    }

    return samples ? (transparent / samples) * 100 : 0;
  }

  function maybeReveal(now) {
    if (now - lastRevealCheck < config.checkRevealIntervalMs) {
      return;
    }

    lastRevealCheck = now;
    const scratchedPercent = getScratchedPercentInArea();

    if (config.mode === "simple") {
      if (!revealed && scratchedPercent >= config.revealThresholdPercent) {
        revealed = true;
        showSimpleFeedback();
      }
      return;
    }

    if (!revealed && scratchedPercent >= config.revealThresholdPercent) {
      revealed = true;
      showLinkProgressFeedback();
    }

    if (!linkReady && scratchedPercent >= config.completeThresholdPercent) {
      linkReady = true;
      showLinkReadyFeedback();
    }
  }

  function onPointerDown(event) {
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    isDrawing = true;
    lastPoint = null;
    eraseAt(getPoint(event));
    maybeReveal(performance.now());
  }

  function onPointerMove(event) {
    if (!isDrawing) {
      return;
    }

    event.preventDefault();
    eraseAt(getPoint(event));
    maybeReveal(performance.now());
  }

  function onPointerEnd() {
    isDrawing = false;
    lastPoint = null;
  }

  async function init() {
    applyUserConfig({});
    await loadConfig();

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerEnd);
    canvas.addEventListener("pointercancel", onPointerEnd);
    canvas.addEventListener("pointerleave", onPointerEnd);

    if (img.complete) {
      resizeCanvasToImage();
    } else {
      img.addEventListener("load", resizeCanvasToImage, { once: true });
    }

    window.addEventListener("resize", resizeCanvasToImage);

    if (window.ResizeObserver) {
      const observer = new ResizeObserver(() => {
        resizeCanvasToImage();
      });
      observer.observe(img);
    }
  }

  init();
})();
