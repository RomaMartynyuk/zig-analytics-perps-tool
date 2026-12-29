export const filename = 'ziganalytics-crypto-bingo-2027.png';
export const shareText = 'My 5 crypto predictions for 2027.\n\nWhich one is the most unrealistic?\n\nMade with ZigAnalytics';
export const xIntent = 'https://x.com/intent/tweet?text=' + encodeURIComponent(shareText);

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

const makePngFile = blob => new File([blob], filename, { type: 'image/png' });
const openX = url => window.open(url, '_blank', 'noopener,noreferrer');

// Open while the click still has browser activation, before the download.
// X Web Intent cannot attach a local image file.
export function shareOnX(blob, { download = downloadPng, open = openX } = {}) {
  try { open(xIntent); } catch { /* the UI provides a manual composer link */ }
  download(blob);
  return 'manual';
}

function nativeShareData(blob, nav, makeFile) {
  try {
    const data = { files: [makeFile(blob)], text: shareText };
    return nav.share && nav.canShare?.(data) ? data : null;
  } catch { return null; }
}

export function canSharePng(blob, nav = navigator) {
  return !!blob && !!nativeShareData(blob, nav, makePngFile);
}

export async function sharePng(blob, { nav = navigator, makeFile = makePngFile, download = downloadPng, open = openX } = {}) {
  const data = nativeShareData(blob, nav, makeFile);
  if (data) {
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
  return shareOnX(blob, { download, open });
}
