// Shrinks a gallery photo (often 4–12 MB from a phone) to a crisp, upload-friendly JPEG.
// Browsers apply EXIF orientation when drawing, so portrait phone photos stay upright.

const MAX_SIDE = 1280;
const QUALITY = 0.88;

export async function prepareImage(file) {
  if (!file) throw new Error('No photo selected.');
  if (!file.type.startsWith('image/') && !/\.(heic|heif)$/i.test(file.name)) {
    throw new Error("That doesn't look like a photo. Please choose an image ♡");
  }
  if (file.size > 30 * 1024 * 1024) throw new Error('That photo is huge! Please pick one under 30 MB.');

  const img = await loadImage(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.round(img.naturalWidth * scale);
  const height = Math.round(img.naturalHeight * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; // flatten transparent PNGs
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', QUALITY);
  return { dataUrl, width, height };
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Couldn't open that photo. Try a JPG or PNG from your gallery ♡"));
    };
    img.src = url;
  });
}

export function dataUrlToFile(dataUrl, name) {
  const [head, b64] = dataUrl.split(',');
  const mime = /data:([^;]+)/.exec(head)?.[1] || 'image/jpeg';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], name, { type: mime });
}

// Share sheet on phones (save to Photos / send), plain download elsewhere.
export async function saveImage(src, name = 'my-sweater.jpg') {
  const file = src.startsWith('data:')
    ? dataUrlToFile(src, name)
    : new File([await (await fetch(src)).blob()], name, { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'My little sweater ♡' });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
