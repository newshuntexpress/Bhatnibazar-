import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { generateDocId } from './geo';

const MAX_RAW_BYTES = 12 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const TARGET_DATA_URL_CHARS = 300_000; // ~220 KB binary, well inside 1 MB Firestore doc limit
const HARD_MAX_DATA_URL_CHARS = 440_000;
const HARD_MAX_BYTES = 340_000;

export type MediaScope = 'shop' | 'product' | 'banner' | 'category';

const MEDIA_PREFIX = 'media:';
const mediaCache = new Map<string, string>();
const inflightRequests = new Map<string, Promise<string>>();

export function isMediaRef(value?: string | null): boolean {
  return Boolean(value && value.startsWith(MEDIA_PREFIX) && value.length > MEDIA_PREFIX.length);
}

export function extractMediaId(ref: string): string {
  return ref.slice(MEDIA_PREFIX.length);
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const b64 = dataUrl.slice(commaIdx + 1);
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.max(1, Math.floor((b64.length * 3) / 4) - padding);
}

function loadHtmlImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Invalid or corrupted image file.'));
    };
    img.src = objectUrl;
  });
}

function renderToDataUrl(
  img: HTMLImageElement,
  maxWidth: number,
  quality: number,
  preferType: 'image/webp' | 'image/jpeg'
): { dataUrl: string; contentType: 'image/webp' | 'image/jpeg' } {
  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not process image in this browser.');

  // Fill white behind transparent PNGs when converting to JPEG
  if (preferType === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);

  let dataUrl = canvas.toDataURL(preferType, quality);
  let actualType: 'image/webp' | 'image/jpeg' = preferType;

  // Some browsers (e.g., older Safari/WebViews) silently fall back to PNG for WebP
  if (!dataUrl.startsWith(`data:${preferType};base64,`)) {
    actualType = 'image/jpeg';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  return { dataUrl, contentType: actualType };
}

export async function compressImageToDataUrl(
  file: File,
  maxWidth = 1024
): Promise<{ dataUrl: string; contentType: 'image/webp' | 'image/jpeg'; sizeBytes: number }> {
  const mime = file.type.toLowerCase();
  const extMatch = file.name.toLowerCase().match(/\.(jpe?g|png|webp)$/);
  if (!ALLOWED_TYPES.includes(mime) && !(mime === '' && extMatch)) {
    throw new Error('Only JPG, PNG, or WebP images are supported.');
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error('Image must be smaller than 12 MB.');
  }

  const img = await loadHtmlImage(file);
  const attempts: Array<{ width: number; quality: number; type: 'image/webp' | 'image/jpeg' }> = [
    { width: Math.min(maxWidth, 1080), quality: 0.78, type: 'image/webp' },
    { width: Math.min(maxWidth, 920), quality: 0.68, type: 'image/webp' },
    { width: Math.min(maxWidth, 760), quality: 0.58, type: 'image/webp' },
    { width: Math.min(maxWidth, 680), quality: 0.58, type: 'image/jpeg' },
    { width: Math.min(maxWidth, 540), quality: 0.5, type: 'image/jpeg' },
  ];

  let best: { dataUrl: string; contentType: 'image/webp' | 'image/jpeg'; sizeBytes: number } | null = null;

  for (const step of attempts) {
    const out = renderToDataUrl(img, step.width, step.quality, step.type);
    const sizeBytes = estimateBase64Bytes(out.dataUrl);
    if (!best || out.dataUrl.length < best.dataUrl.length) {
      best = { ...out, sizeBytes };
    }
    if (out.dataUrl.length <= TARGET_DATA_URL_CHARS && sizeBytes <= HARD_MAX_BYTES) {
      return { ...out, sizeBytes };
    }
  }

  if (best && best.dataUrl.length <= HARD_MAX_DATA_URL_CHARS && best.sizeBytes <= HARD_MAX_BYTES) {
    return best;
  }

  throw new Error('Image is too large after compression. Please choose a smaller photo.');
}

/**
 * Compresses and saves an image inside the dedicated Firestore `/media/{mediaId}` collection.
 * Returns a lightweight `media:<mediaId>` reference so shop/product docs stay tiny.
 * Works immediately without requiring Firebase Storage activation or external API keys.
 */
export async function uploadCompressedImage(
  file: File,
  scopeOrPath: MediaScope | string,
  maxWidth = 1024
): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in first to upload photos.');
  }

  const scope: MediaScope =
    scopeOrPath === 'banner' || scopeOrPath.startsWith('banners/')
      ? 'banner'
      : scopeOrPath === 'category' || scopeOrPath.startsWith('categories/')
      ? 'category'
      : scopeOrPath === 'product' || scopeOrPath.startsWith('products/')
      ? 'product'
      : 'shop';

  const { dataUrl, contentType, sizeBytes } = await compressImageToDataUrl(file, maxWidth);
  const mediaId = generateDocId('img');
  const mediaRef = `${MEDIA_PREFIX}${mediaId}`;

  try {
    try {
      await setDoc(doc(db, 'media', mediaId), {
        mediaId,
        ownerUid: currentUser.uid,
        scope,
        contentType,
        dataUrl,
        sizeBytes,
        isPublic: true,
        createdAt: serverTimestamp(),
      });
    } catch (firstErr) {
      const code = (firstErr as { code?: string })?.code || '';
      const msg = firstErr instanceof Error ? firstErr.message.toLowerCase() : String(firstErr).toLowerCase();
      if (code === 'permission-denied' || msg.includes('permission') || msg.includes('insufficient')) {
        await currentUser.getIdToken(true).catch(() => {});
        await setDoc(doc(db, 'media', mediaId), {
          mediaId,
          ownerUid: currentUser.uid,
          scope,
          contentType,
          dataUrl,
          sizeBytes,
          isPublic: true,
          createdAt: serverTimestamp(),
        });
      } else {
        throw firstErr;
      }
    }
    mediaCache.set(mediaRef, dataUrl);
    return mediaRef;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `media/${mediaId}`);
  }
}

export function getCachedMediaUrl(value?: string | null): string {
  if (!value) return '';
  if (!isMediaRef(value)) return value;
  return mediaCache.get(value) || '';
}

export async function resolveMediaUrl(value?: string | null): Promise<string> {
  if (!value) return '';
  if (!isMediaRef(value)) return value;

  const cached = mediaCache.get(value);
  if (cached) return cached;

  const pending = inflightRequests.get(value);
  if (pending) return pending;

  const mediaId = extractMediaId(value);
  const promise = getDoc(doc(db, 'media', mediaId))
    .then((snap) => {
      if (!snap.exists()) return '';
      const dataUrl = String((snap.data() as { dataUrl?: string }).dataUrl || '');
      if (dataUrl) mediaCache.set(value, dataUrl);
      return dataUrl;
    })
    .catch(() => '')
    .finally(() => {
      inflightRequests.delete(value);
    });

  inflightRequests.set(value, promise);
  return promise;
}

export async function deleteMediaIfOwned(value?: string | null): Promise<void> {
  if (!isMediaRef(value)) return;
  const mediaId = extractMediaId(value!);
  try {
    await deleteDoc(doc(db, 'media', mediaId));
    mediaCache.delete(value!);
  } catch {
    // Non-fatal cleanup
  }
}
