// Saves text or a Blob as a file in the browser
export function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const downloadText = (text, fileName, type = 'text/plain;charset=utf-8') => downloadBlob(new Blob([text], { type }), fileName);
export const safeFileName = (name, fallback = 'file') => String(name || fallback).replace(/[^\w]+/g, '_').slice(0, 60) || fallback;
