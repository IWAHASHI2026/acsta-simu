/**
 * brush.js — ブラシツール（消しゴム/復元）（F3, F4, F5）
 */
import { getCanvasState, getMask, applyMask } from './canvas.js';

let currentTool = 'eraser'; // 'eraser' | 'restore'
let brushSize = 20;
let isDrawing = false;
let lastPoint = null;
let initialized = false;

export function initBrush() {
  const btnEraser = document.getElementById('btn-eraser');
  const btnRestore = document.getElementById('btn-restore');
  const brushSlider = document.getElementById('brush-size');
  const brushSizeValue = document.getElementById('brush-size-value');

  if (!initialized) {
    // Tool selection (only bind once)
    btnEraser.addEventListener('click', () => {
      currentTool = 'eraser';
      btnEraser.classList.add('active');
      btnRestore.classList.remove('active');
    });

    btnRestore.addEventListener('click', () => {
      currentTool = 'restore';
      btnRestore.classList.add('active');
      btnEraser.classList.remove('active');
    });

    // Brush size
    brushSlider.addEventListener('input', (e) => {
      brushSize = parseInt(e.target.value, 10);
      brushSizeValue.textContent = brushSize;
    });

    // Global up events (only bind once)
    document.addEventListener('mouseup', onPointerUp);
  }

  // Drawing events on cursor canvas (top layer)
  const { cursorCanvas } = getCanvasState();
  if (!cursorCanvas) return;

  // Remove previous canvas-specific listeners if re-initializing
  cursorCanvas.removeEventListener('mousedown', onPointerDown);
  cursorCanvas.removeEventListener('mousemove', onPointerMove);
  cursorCanvas.removeEventListener('touchstart', onTouchStart);
  cursorCanvas.removeEventListener('touchmove', onTouchMove);
  cursorCanvas.removeEventListener('touchend', onPointerUp);
  cursorCanvas.removeEventListener('mousemove', drawCursor);
  cursorCanvas.removeEventListener('mouseleave', clearCursor);

  cursorCanvas.style.cursor = 'none';

  // Mouse events
  cursorCanvas.addEventListener('mousedown', onPointerDown);
  cursorCanvas.addEventListener('mousemove', onPointerMove);

  // Touch events
  cursorCanvas.addEventListener('touchstart', onTouchStart, { passive: false });
  cursorCanvas.addEventListener('touchmove', onTouchMove, { passive: false });
  cursorCanvas.addEventListener('touchend', onPointerUp);

  // Cursor preview
  cursorCanvas.addEventListener('mousemove', drawCursor);
  cursorCanvas.addEventListener('mouseleave', clearCursor);

  initialized = true;
}

function getCanvasPoint(clientX, clientY) {
  const { cursorCanvas, transform } = getCanvasState();
  const rect = cursorCanvas.getBoundingClientRect();
  const scaleToCanvas = cursorCanvas.width / rect.width;
  const x = (clientX - rect.left) * scaleToCanvas;
  const y = (clientY - rect.top) * scaleToCanvas;
  // Account for pan/zoom transform
  return {
    x: (x - transform.x) / transform.scale,
    y: (y - transform.y) / transform.scale,
  };
}

function onPointerDown(e) {
  const { spaceDown, isPanning } = getCanvasState();
  if (e.button === 2 || spaceDown || isPanning) return;

  isDrawing = true;
  const pt = getCanvasPoint(e.clientX, e.clientY);
  lastPoint = pt;
  paintAt(pt.x, pt.y);
}

function onPointerMove(e) {
  if (!isDrawing) return;
  const { spaceDown, isPanning } = getCanvasState();
  if (spaceDown || isPanning) return;

  const pt = getCanvasPoint(e.clientX, e.clientY);
  if (lastPoint) {
    paintLine(lastPoint.x, lastPoint.y, pt.x, pt.y);
  }
  lastPoint = pt;
}

function onPointerUp() {
  isDrawing = false;
  lastPoint = null;
}

function onTouchStart(e) {
  if (e.touches.length !== 1) return;
  e.preventDefault();
  const touch = e.touches[0];
  isDrawing = true;
  const pt = getCanvasPoint(touch.clientX, touch.clientY);
  lastPoint = pt;
  paintAt(pt.x, pt.y);
}

function onTouchMove(e) {
  if (e.touches.length !== 1 || !isDrawing) return;
  e.preventDefault();
  const touch = e.touches[0];
  const pt = getCanvasPoint(touch.clientX, touch.clientY);
  if (lastPoint) {
    paintLine(lastPoint.x, lastPoint.y, pt.x, pt.y);
  }
  lastPoint = pt;
}

function paintAt(x, y) {
  const { maskCtx } = getMask();
  const { transform } = getCanvasState();
  const r = brushSize / (2 * transform.scale);

  maskCtx.save();
  maskCtx.beginPath();
  maskCtx.arc(x, y, r, 0, Math.PI * 2);

  if (currentTool === 'eraser') {
    maskCtx.globalCompositeOperation = 'destination-out';
    maskCtx.fillStyle = '#000';
  } else {
    maskCtx.globalCompositeOperation = 'source-over';
    maskCtx.fillStyle = '#fff';
  }
  maskCtx.fill();
  maskCtx.restore();

  applyMask();
}

function paintLine(x1, y1, x2, y2) {
  const { maskCtx } = getMask();
  const { transform } = getCanvasState();
  const r = brushSize / (2 * transform.scale);

  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(1, Math.ceil(dist / (r * 0.3)));

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;

    maskCtx.save();
    maskCtx.beginPath();
    maskCtx.arc(x, y, r, 0, Math.PI * 2);

    if (currentTool === 'eraser') {
      maskCtx.globalCompositeOperation = 'destination-out';
      maskCtx.fillStyle = '#000';
    } else {
      maskCtx.globalCompositeOperation = 'source-over';
      maskCtx.fillStyle = '#fff';
    }
    maskCtx.fill();
    maskCtx.restore();
  }

  applyMask();
}

function drawCursor(e) {
  const { cursorCtx, cursorCanvas } = getCanvasState();
  if (!cursorCtx) return;

  const rect = cursorCanvas.getBoundingClientRect();
  const scaleToCanvas = cursorCanvas.width / rect.width;
  const x = (e.clientX - rect.left) * scaleToCanvas;
  const y = (e.clientY - rect.top) * scaleToCanvas;
  const r = brushSize / 2;

  cursorCtx.clearRect(0, 0, cursorCanvas.width, cursorCanvas.height);
  cursorCtx.save();
  cursorCtx.beginPath();
  cursorCtx.arc(x, y, r, 0, Math.PI * 2);
  cursorCtx.strokeStyle = currentTool === 'eraser' ? 'rgba(255,80,80,0.7)' : 'rgba(80,200,80,0.7)';
  cursorCtx.lineWidth = 1.5;
  cursorCtx.stroke();

  // Crosshair
  cursorCtx.beginPath();
  cursorCtx.moveTo(x - 4, y);
  cursorCtx.lineTo(x + 4, y);
  cursorCtx.moveTo(x, y - 4);
  cursorCtx.lineTo(x, y + 4);
  cursorCtx.strokeStyle = 'rgba(0,0,0,0.5)';
  cursorCtx.lineWidth = 1;
  cursorCtx.stroke();

  cursorCtx.restore();
}

function clearCursor() {
  const { cursorCtx, cursorCanvas } = getCanvasState();
  if (cursorCtx) {
    cursorCtx.clearRect(0, 0, cursorCanvas.width, cursorCanvas.height);
  }
}
