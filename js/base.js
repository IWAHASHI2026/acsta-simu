/**
 * base.js — 台座の描画・位置調整（F7）
 */

let baseHandle;
let baseArea;
let isDragging = false;
let dragStartX = 0;
let baseOffsetX = 0;
let canvasWidth = 600;

export function initBase(canvasPx) {
  canvasWidth = canvasPx;
  baseHandle = document.getElementById('base-handle');
  baseArea = document.getElementById('base-area');

  // Set base width to 40% of canvas
  const baseBodyWidth = Math.round(canvasWidth * 0.4);
  const clawWidth = Math.round(baseBodyWidth * 0.15);

  const body = baseHandle.querySelector('.base-handle__body');
  const claw = baseHandle.querySelector('.base-handle__claw');

  body.style.width = baseBodyWidth + 'px';
  claw.style.width = clawWidth + 'px';

  // Reset position
  baseOffsetX = 0;
  baseHandle.style.transform = `translateX(${baseOffsetX}px)`;

  // Mouse events
  baseHandle.addEventListener('mousedown', onDragStart);
  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', onDragEnd);

  // Touch events
  baseHandle.addEventListener('touchstart', onTouchDragStart, { passive: false });
  document.addEventListener('touchmove', onTouchDragMove, { passive: false });
  document.addEventListener('touchend', onDragEnd);
}

function onDragStart(e) {
  isDragging = true;
  dragStartX = e.clientX - baseOffsetX;
  baseHandle.style.cursor = 'grabbing';
  e.preventDefault();
}

function onDragMove(e) {
  if (!isDragging) return;
  const newX = e.clientX - dragStartX;
  const maxOffset = canvasWidth * 0.3;
  baseOffsetX = Math.max(-maxOffset, Math.min(maxOffset, newX));
  baseHandle.style.transform = `translateX(${baseOffsetX}px)`;
}

function onDragEnd() {
  isDragging = false;
  if (baseHandle) baseHandle.style.cursor = 'grab';
}

function onTouchDragStart(e) {
  if (e.touches.length !== 1) return;
  e.preventDefault();
  isDragging = true;
  dragStartX = e.touches[0].clientX - baseOffsetX;
}

function onTouchDragMove(e) {
  if (!isDragging || e.touches.length !== 1) return;
  e.preventDefault();
  const newX = e.touches[0].clientX - dragStartX;
  const maxOffset = canvasWidth * 0.3;
  baseOffsetX = Math.max(-maxOffset, Math.min(maxOffset, newX));
  baseHandle.style.transform = `translateX(${baseOffsetX}px)`;
}

export function getBaseOffset() {
  return baseOffsetX;
}

export function resetBase() {
  baseOffsetX = 0;
  if (baseHandle) {
    baseHandle.style.transform = `translateX(0px)`;
  }
}
