/**
 * upload.js — 画像アップロード処理（F1）
 */
import { goToEdit } from './app.js';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_DIMENSION = 1200;

function processFile(file) {
  if (!file) return;

  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    alert('JPG または PNG ファイルのみ対応しています。');
    return;
  }

  if (file.size > MAX_FILE_SIZE) {
    alert('ファイルサイズが 10MB を超えています。');
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      // Resize if needed
      let { width, height } = img;
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      // Draw to offscreen canvas for resized image
      const offscreen = document.createElement('canvas');
      offscreen.width = width;
      offscreen.height = height;
      const ctx = offscreen.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      const resizedImg = new Image();
      resizedImg.onload = () => {
        goToEdit(resizedImg);
      };
      resizedImg.src = offscreen.toDataURL('image/png');
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

export function initUpload() {
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');

  // File input
  fileInput.addEventListener('change', (e) => {
    processFile(e.target.files[0]);
    fileInput.value = '';
  });

  // Drag & Drop
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    processFile(file);
  });
}
