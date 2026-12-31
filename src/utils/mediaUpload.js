import { upload as uploadToBlob } from '@vercel/blob/client';

export async function compressImageToDataUrl(file, maxDimension = 1600, quality = 0.84) {
  const rawDataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  if (typeof document === 'undefined') return rawDataUrl;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        const scale = maxDimension / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const compressed = canvas.toDataURL('image/jpeg', quality);
      resolve(compressed.length < String(rawDataUrl).length ? compressed : rawDataUrl);
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = String(rawDataUrl);
  });
}

export async function uploadImageAsset(file, cloudAvailable) {
  const dataUrl = await compressImageToDataUrl(file);

  const res = await fetch('/api/upload-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({
      fileName: file.name,
      contentType: 'image/jpeg',
      base64Data: dataUrl,
    }),
  }).catch(() => null);

  if (res) {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.url) return { url: data.url };
      if (res.status === 401) {
        return { error: 'Owner session expired. Please sign in again to upload photos.', unauthorized: true };
      }
      if (cloudAvailable) {
        return { error: data?.error || `Photo upload failed (HTTP ${res.status}).` };
      }
    }
  }

  if (cloudAvailable) {
    const statusText = res ? `HTTP ${res.status}` : 'network error';
    return { error: `Photo upload to Vercel failed (${statusText}). Try a smaller photo.` };
  }

  return { url: dataUrl };
}

export async function uploadBlobClientAsset(
  file,
  { folder, fallbackName, handleUploadUrl, failMessage, cloudAvailable, onProgress }
) {
  if (cloudAvailable) {
    try {
      const safeName = (file.name || fallbackName)
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .slice(-60);
      const blob = await uploadToBlob(`${folder}/${Date.now()}-${safeName}`, file, {
        access: 'public',
        handleUploadUrl,
        multipart: file.size > 5 * 1024 * 1024,
        onUploadProgress: (evt) => {
          if (onProgress && typeof evt?.percentage === 'number') {
            onProgress(Math.round(evt.percentage));
          }
        },
      });
      if (blob?.url) return { url: blob.url, name: file.name };
      return { error: 'Upload did not return a file URL.' };
    } catch (err) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('unauthorized') || msg.includes('401')) {
        return { error: 'Owner session expired. Please sign in again.', unauthorized: true };
      }
      return { error: err?.message || failMessage };
    }
  }

  return { url: URL.createObjectURL(file), name: file.name };
}
