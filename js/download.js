/**
 * download.js — ダウンロード処理（F9）
 */

export function initDownload() {
  const btn = document.getElementById('btn-download');
  btn.addEventListener('click', () => {
    const canvas = document.getElementById('canvas-preview');
    if (!canvas || canvas.width === 0) return;

    const dataURL = canvas.toDataURL('image/png');
    const timestamp = Date.now();
    const link = document.createElement('a');
    link.download = `acrylic-stand-${timestamp}.png`;
    link.href = dataURL;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });
}
