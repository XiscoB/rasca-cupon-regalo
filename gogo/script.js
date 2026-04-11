(() => {
  const config = {
    brushRadius: 20,
    unlockThresholdPercent: 50,
    checkRevealIntervalMs: 300,
    feedbackVisibleMs: 1500,
    sampleStepPx: 4,
  };

  // Base area in natural image coordinates.
  const scratchArea = {
    x: 0,
    y: 0,
    width: null,
    height: null,
  };

  const img = document.getElementById("coupon");
  const canvas = document.getElementById("scratch");
  const feedback = document.getElementById("feedback");

  if (!img || !canvas || !feedback) {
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
  let unlocked = false;
  let lastRevealCheck = 0;
  let feedbackTimeoutId = null;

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

  function drawScratchLayer() {
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    // Cover only the target area.
    ctx.fillStyle = "#c0c0c0";
    ctx.fillRect(
      scaledArea.x,
      scaledArea.y,
      scaledArea.width,
      scaledArea.height,
    );

    // Light pattern to make the paint feel less flat.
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

    // Draw with CSS pixels while the backing store remains sharp.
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
    unlocked = false;
    if (feedbackTimeoutId) {
      clearTimeout(feedbackTimeoutId);
      feedbackTimeoutId = null;
    }
    feedback.classList.remove("is-visible");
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

    // Connect points to avoid dotted holes when moving fast.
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

  function maybeShowFeedback(now) {
    if (unlocked || now - lastRevealCheck < config.checkRevealIntervalMs) {
      return;
    }

    lastRevealCheck = now;
    if (getScratchedPercentInArea() >= config.unlockThresholdPercent) {
      unlocked = true;
      feedback.classList.add("is-visible");
      feedbackTimeoutId = window.setTimeout(() => {
        feedback.classList.remove("is-visible");
        feedbackTimeoutId = null;
      }, config.feedbackVisibleMs);
    }
  }

  function onPointerDown(event) {
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    isDrawing = true;
    lastPoint = null;
    eraseAt(getPoint(event));
    maybeShowFeedback(performance.now());
  }

  function onPointerMove(event) {
    if (!isDrawing) {
      return;
    }

    event.preventDefault();
    eraseAt(getPoint(event));
    maybeShowFeedback(performance.now());
  }

  function onPointerEnd() {
    isDrawing = false;
    lastPoint = null;
  }

  function init() {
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
