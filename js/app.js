/**
 * app.js — メインエントリー・画面遷移管理
 */
import { initUpload } from './upload.js';
import { initCanvas, getCanvasState, resetCanvas } from './canvas.js';
import { initBrush } from './brush.js';
import { initBase, resetBase } from './base.js';
import { generatePreview } from './preview.js';
import { initDownload } from './download.js';

// --- State ---
const state = {
  currentScreen: 'start',
  selectedSize: 'M',
  canvasPx: 600,
  image: null,
};

export function getState() {
  return state;
}

// --- Screen Navigation ---
function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(`screen-${name}`).classList.add('active');
  state.currentScreen = name;
}

export function goToEdit(image) {
  state.image = image;
  showScreen('edit');
  initCanvas(image, state.canvasPx);
  initBrush();
  initBase(state.canvasPx);
}

function goToPreview() {
  showScreen('preview');
  const { editCanvas } = getCanvasState();
  generatePreview(editCanvas, state.canvasPx);
}

function goToStart() {
  showScreen('start');
}

// --- Size Selection ---
function initSizeSelect() {
  const buttons = document.querySelectorAll('.size-btn');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.selectedSize = btn.dataset.size;
      state.canvasPx = parseInt(btn.dataset.px, 10);
    });
  });
}

// --- Reset ---
function initReset() {
  document.getElementById('btn-reset').addEventListener('click', () => {
    if (confirm('編集内容がすべて失われます。よろしいですか？')) {
      resetCanvas();
      resetBase();
      goToStart();
    }
  });
}

// --- Navigation Buttons ---
function initNav() {
  document.getElementById('btn-back-start').addEventListener('click', () => {
    if (confirm('編集内容がすべて失われます。よろしいですか？')) {
      resetCanvas();
      resetBase();
      goToStart();
    }
  });

  document.getElementById('btn-to-preview').addEventListener('click', () => {
    goToPreview();
  });

  document.getElementById('btn-back-edit').addEventListener('click', () => {
    showScreen('edit');
  });

  document.getElementById('btn-back-edit2').addEventListener('click', () => {
    showScreen('edit');
  });
}

// --- Init ---
function init() {
  initSizeSelect();
  initUpload();
  initNav();
  initReset();
  initDownload();
}

document.addEventListener('DOMContentLoaded', init);
