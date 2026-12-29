export const filename = 'ziganalytics-crypto-bingo-2027.png';
export const shareText = 'My 5 crypto predictions for 2027.\n\nWhich one is the most unrealistic?\n\nMade with ZigAnalytics';
export const xIntent = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(shareText);

export function canvasToPng(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG could not be generated.')), 'image/png');
  });
}
export function downloadPng(blob, doc = document, urls = URL) {
  const url = urls.createObjectURL(blob);
  const anchor = doc.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  doc.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => urls.revokeObjectURL(url), 60_000);
}

export async function sharePng(blob, { nav = navigator, makeFile = (b) => new File([b], filename, { type: 'image/png' }), download = downloadPng, open = (url) => window.open(url, '_blank', 'noopener,noreferrer') } = {}) {
  let file;
  try { file = makeFile(blob); } catch { /* older browser, use fallback */ }
  const data = { files: file ? [file] : [], text: shareText };
  let canShare = false;
  try { canShare = !!(file && nav.share && nav.canShare?.(data)); } catch { /* fallback */ }
  if (canShare) {
    try {
      await nav.share(data);
      return 'shared';
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled';
      // Once the native sheet has failed, browser activation may have expired.
      download(blob);
      return 'manual';
    }
  }
  download(blob);
  open(xIntent);
  return 'manual';
}
