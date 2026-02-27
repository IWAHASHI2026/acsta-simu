/**
 * canvas.js — Canvas 管理・描画エンジン（F3, F4, F6）
 */

let originalCanvas, editCanvas, cursorCanvas;
let origCtx, editCtx, cursorCtx;
let canvasContainer;
let sourceImage = null;
let canvasSize = 600;

// Transform state for pan/zoom
let transform = { x: 0, y: 0, scale: 1 };
let imageOffset = { x: 0, y: 0 };
let imageDrawSize = { w: 0, h: 0 };

// Pan state
let isPanning = false;
let panStart = { x: 0, y: 0 };
let spaceDown = false;

// Pinch state
let lastPinchDist = 0;
let lastPinchCenter = { x: 0, y: 0 };

let panZoomInitialized = false;

export function getCanvasState() {
  return {
    originalCanvas,
    editCanvas,
    cursorCanvas,
    origCtx,
    editCtx,
    cursorCtx,
    transform,
    imageOffset,
    imageDrawSize,
    sourceImage,
    canvasSize,
    spaceDown,
    isPanning,
  };
}

export function initCanvas(image, sizePx) {
  sourceImage = image;
  canvasSize = sizePx;

  originalCanvas = document.getElementById('canvas-original');
  editCanvas = document.getElementById('canvas-edit');
  cursorCanvas = document.getElementById('canvas-cursor');
  canvasContainer = document.getElementById('canvas-container');

  // Set canvas dimensions
  [originalCanvas, editCanvas, cursorCanvas].forEach(c => {
    c.width = canvasSize;
    c.height = canvasSize;
    c.style.width = canvasSize + 'px';
    c.style.height = canvasSize + 'px';
  });

  canvasContainer.style.width = canvasSize + 'px';
  canvasContainer.style.height = canvasSize + 'px';

  origCtx = originalCanvas.getContext('2d');
  editCtx = editCanvas.getContext('2d');
  cursorCtx = cursorCanvas.getContext('2d');

  // Scale canvas to fit viewport
  fitCanvasToViewport();

  // Calculate image fit
  calcImageFit();

  // Draw original (hidden reference layer)
  drawOriginal();

  // Draw edit layer (copy of original)
  drawEditLayer();

  // Reset transform and mask
  transform = { x: 0, y: 0, scale: 1 };
  maskCanvas = null;
  maskCtx = null;

  // Setup pan/zoom events (only once)
  if (!panZoomInitialized) {
    setupPanZoom();
    panZoomInitialized = true;
  }

  window.addEventListener('resize', fitCanvasToViewport);
}

function fitCanvasToViewport() {
  const area = document.getElementById('canvas-area');
  if (!area) return;
  const rect = area.getBoundingClientRect();
  const maxW = rect.width - 40;
  const maxH = rect.height - 60;
  const ratio = Math.min(maxW / canvasSize, maxH / canvasSize, 1);

  canvasContainer.style.transform = `scale(${ratio})`;
  canvasContainer.style.transformOrigin = 'center center';
}

function calcImageFit() {
  const imgW = sourceImage.naturalWidth || sourceImage.width;
  const imgH = sourceImage.naturalHeight || sourceImage.height;
  const ratio = Math.min(canvasSize / imgW, canvasSize / imgH);
  imageDrawSize.w = Math.round(imgW * ratio);
  imageDrawSize.h = Math.round(imgH * ratio);
  imageOffset.x = Math.round((canvasSize - imageDrawSize.w) / 2);
  imageOffset.y = Math.round((canvasSize - imageDrawSize.h) / 2);
}

function drawOriginal() {
  origCtx.clearRect(0, 0, canvasSize, canvasSize);
  origCtx.save();
  origCtx.translate(transform.x, transform.y);
  origCtx.scale(transform.scale, transform.scale);
  origCtx.drawImage(sourceImage, imageOffset.x, imageOffset.y, imageDrawSize.w, imageDrawSize.h);
  origCtx.restore();
}

function drawEditLayer() {
  editCtx.clearRect(0, 0, canvasSize, canvasSize);
  editCtx.save();
  editCtx.translate(transform.x, transform.y);
  editCtx.scale(transform.scale, transform.scale);
  editCtx.drawImage(sourceImage, imageOffset.x, imageOffset.y, imageDrawSize.w, imageDrawSize.h);
  editCtx.restore();
}

export function redrawAll() {
  drawOriginal();
  // Edit layer: we don't redraw from scratch because it has eraser strokes.
  // Instead we rebuild it via an offscreen approach.
}

/**
 * Re-render edit canvas with current transform.
 * We store erase/restore operations as mask data, and composite accordingly.
 */
let maskCanvas = null;
let maskCtx = null;

export function getMask() {
  if (!maskCanvas) {
    maskCanvas = document.createElement('canvas');
    maskCanvas.width = canvasSize;
    maskCanvas.height = canvasSize;
    maskCtx = maskCanvas.getContext('2d');
    // Start fully opaque (white = visible)
    maskCtx.fillStyle = '#fff';
    maskCtx.fillRect(0, 0, canvasSize, canvasSize);
  }
  return { maskCanvas, maskCtx };
}

export function applyMask() {
  const { maskCanvas: mc } = getMask();
  editCtx.clearRect(0, 0, canvasSize, canvasSize);

  // Draw the original image
  editCtx.save();
  editCtx.translate(transform.x, transform.y);
  editCtx.scale(transform.scale, transform.scale);
  editCtx.drawImage(sourceImage, imageOffset.x, imageOffset.y, imageDrawSize.w, imageDrawSize.h);
  editCtx.restore();

  // Apply mask using destination-in (same transform as image)
  editCtx.save();
  editCtx.globalCompositeOperation = 'destination-in';
  editCtx.translate(transform.x, transform.y);
  editCtx.scale(transform.scale, transform.scale);
  editCtx.drawImage(mc, 0, 0);
  editCtx.restore();
}

export function resetMask() {
  if (maskCtx) {
    maskCtx.fillStyle = '#fff';
    maskCtx.fillRect(0, 0, canvasSize, canvasSize);
  }
}

// --- Pan / Zoom ---
function setupPanZoom() {
  const target = cursorCanvas;

  // Keyboard: Space for pan mode
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !spaceDown) {
      spaceDown = true;
      target.style.cursor = 'grab';
    }
  });
  document.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      spaceDown = false;
      if (!isPanning) target.style.cursor = 'none';
    }
  });

  // Mouse wheel zoom
  target.addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    const newScale = Math.max(0.5, Math.min(3.0, transform.scale + delta));
    transform.scale = newScale;
    redrawWithMask();
  }, { passive: false });

  // Right-click drag for pan
  target.addEventListener('contextmenu', (e) => e.preventDefault());

  target.addEventListener('mousedown', (e) => {
    if (e.button === 2 || spaceDown) {
      isPanning = true;
      panStart.x = e.clientX - transform.x;
      panStart.y = e.clientY - transform.y;
      target.style.cursor = 'grabbing';
      e.preventDefault();
    }
  });

  document.addEventListener('mousemove', (e) => {
    if (isPanning) {
      transform.x = e.clientX - panStart.x;
      transform.y = e.clientY - panStart.y;
      redrawWithMask();
    }
  });

  document.addEventListener('mouseup', (e) => {
    if (isPanning) {
      isPanning = false;
      target.style.cursor = spaceDown ? 'grab' : 'none';
    }
  });

  // Touch: 2-finger pan + pinch
  target.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      isPanning = true;
      const t = e.touches;
      lastPinchDist = Math.hypot(t[1].clientX - t[0].clientX, t[1].clientY - t[0].clientY);
      lastPinchCenter = {
        x: (t[0].clientX + t[1].clientX) / 2,
        y: (t[0].clientY + t[1].clientY) / 2,
      };
      panStart.x = lastPinchCenter.x - transform.x;
      panStart.y = lastPinchCenter.y - transform.y;
    }
  }, { passive: false });

  target.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const t = e.touches;
      const dist = Math.hypot(t[1].clientX - t[0].clientX, t[1].clientY - t[0].clientY);
      const center = {
        x: (t[0].clientX + t[1].clientX) / 2,
        y: (t[0].clientY + t[1].clientY) / 2,
      };

      // Pinch zoom
      const scaleDelta = dist / lastPinchDist;
      const newScale = Math.max(0.5, Math.min(3.0, transform.scale * scaleDelta));
      transform.scale = newScale;
      lastPinchDist = dist;

      // Pan
      transform.x = center.x - panStart.x;
      transform.y = center.y - panStart.y;
      lastPinchCenter = center;

      redrawWithMask();
    }
  }, { passive: false });

  target.addEventListener('touchend', () => {
    isPanning = false;
    lastPinchDist = 0;
  });
}

function redrawWithMask() {
  drawOriginal();
  applyMask();
}

export function resetCanvas() {
  sourceImage = null;
  transform = { x: 0, y: 0, scale: 1 };
  maskCanvas = null;
  maskCtx = null;
  if (editCtx) editCtx.clearRect(0, 0, canvasSize, canvasSize);
  if (origCtx) origCtx.clearRect(0, 0, canvasSize, canvasSize);
  if (cursorCtx) cursorCtx.clearRect(0, 0, canvasSize, canvasSize);
  window.removeEventListener('resize', fitCanvasToViewport);
}
