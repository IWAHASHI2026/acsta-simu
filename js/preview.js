/**
 * preview.js — プレビュー生成・表示（F8）
 */
import { getBaseOffset } from './base.js';

const ACRYLIC_OVERLAY_ALPHA = 0.08;
const BASE_HEIGHT = 30;
const BASE_EXTRA_WIDTH = 40;
const CLAW_WIDTH = 20;
const CLAW_HEIGHT = 8;
const PADDING = 40;
const SHADOW_BLUR = 20;

export function generatePreview(editCanvas, canvasPx) {
  const previewCanvas = document.getElementById('canvas-preview');
  const ctx = previewCanvas.getContext('2d');

  const baseOffset = getBaseOffset();

  // Get the bounding box of non-transparent pixels
  const bounds = getContentBounds(editCanvas);
  if (!bounds) {
    // No content
    previewCanvas.width = 200;
    previewCanvas.height = 200;
    ctx.fillStyle = '#ccc';
    ctx.textAlign = 'center';
    ctx.fillText('画像がありません', 100, 100);
    return;
  }

  const contentW = bounds.right - bounds.left;
  const contentH = bounds.bottom - bounds.top;

  // Canvas dimensions
  const totalW = contentW + PADDING * 2;
  const totalH = contentH + PADDING * 2 + BASE_HEIGHT + CLAW_HEIGHT;

  previewCanvas.width = totalW;
  previewCanvas.height = totalH;

  // Clear with transparent
  ctx.clearRect(0, 0, totalW, totalH);

  // Draw checkerboard background
  drawCheckerboard(ctx, totalW, totalH);

  // Draw shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.15)';
  ctx.shadowBlur = SHADOW_BLUR;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 4;

  // Outline for the acrylic shape
  ctx.beginPath();
  ctx.rect(PADDING, PADDING, contentW, contentH);
  ctx.fillStyle = 'rgba(255,255,255,0.01)';
  ctx.fill();
  ctx.restore();

  // Draw the cut-out image
  ctx.drawImage(
    editCanvas,
    bounds.left, bounds.top, contentW, contentH,
    PADDING, PADDING, contentW, contentH
  );

  // Acrylic overlay effect
  ctx.save();
  ctx.globalAlpha = ACRYLIC_OVERLAY_ALPHA;
  ctx.fillStyle = '#fff';
  ctx.fillRect(PADDING, PADDING, contentW, contentH);
  ctx.restore();

  // Highlight line at top
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(PADDING + 10, PADDING + 2);
  ctx.lineTo(PADDING + contentW - 10, PADDING + 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // Edge highlight (subtle border)
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(PADDING + 0.5, PADDING + 0.5, contentW - 1, contentH - 1);
  ctx.restore();

  // --- Base / Stand ---
  const baseTop = PADDING + contentH;
  const baseCenterX = PADDING + contentW / 2 + baseOffset;
  const baseW = contentW * 0.4 + BASE_EXTRA_WIDTH;

  // Claw (connection piece)
  ctx.save();
  ctx.fillStyle = '#999';
  ctx.fillRect(baseCenterX - CLAW_WIDTH / 2, baseTop, CLAW_WIDTH, CLAW_HEIGHT);
  ctx.restore();

  // Base (trapezoid-ish shape)
  const topW = baseW * 0.8;
  const bottomW = baseW;
  const by = baseTop + CLAW_HEIGHT;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(baseCenterX - topW / 2, by);
  ctx.lineTo(baseCenterX + topW / 2, by);
  ctx.lineTo(baseCenterX + bottomW / 2, by + BASE_HEIGHT);
  ctx.lineTo(baseCenterX - bottomW / 2, by + BASE_HEIGHT);
  ctx.closePath();

  // Gradient for 3D effect
  const grad = ctx.createLinearGradient(0, by, 0, by + BASE_HEIGHT);
  grad.addColorStop(0, '#C0C0C0');
  grad.addColorStop(0.5, '#A8A8A8');
  grad.addColorStop(1, '#808080');
  ctx.fillStyle = grad;
  ctx.fill();

  // Base border
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Base top highlight
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(baseCenterX - topW / 2 + 4, by + 2);
  ctx.lineTo(baseCenterX + topW / 2 - 4, by + 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function getContentBounds(canvas) {
  const ctx = canvas.getContext('2d');
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let top = canvas.height, bottom = 0, left = canvas.width, right = 0;
  let found = false;

  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const alpha = data[(y * canvas.width + x) * 4 + 3];
      if (alpha > 10) {
        found = true;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
        if (x < left) left = x;
        if (x > right) right = x;
      }
    }
  }

  if (!found) return null;

  // Add small margin
  const margin = 4;
  return {
    top: Math.max(0, top - margin),
    bottom: Math.min(canvas.height, bottom + margin),
    left: Math.max(0, left - margin),
    right: Math.min(canvas.width, right + margin),
  };
}

function drawCheckerboard(ctx, w, h) {
  const size = 10;
  ctx.save();
  for (let y = 0; y < h; y += size) {
    for (let x = 0; x < w; x += size) {
      ctx.fillStyle = ((x / size + y / size) % 2 === 0) ? '#FFFFFF' : '#E0E0E0';
      ctx.fillRect(x, y, size, size);
    }
  }
  ctx.restore();
}
