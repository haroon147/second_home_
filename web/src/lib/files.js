/**
 * Files are kept in Firestore (no Firebase Storage): base64 text split into chunks.
 *   uploads/{id}            { kind, name, type, size, chunks, createdAt }
 *   uploads/{id}/chunks/{n} { data }    n = 0..9, each ≤ 700,000 characters
 * Photos are shrunk first (longest side 1600 px, JPEG) so they stay small.
 */
export const CHUNK = 700000;
export const MAX_FILE = 5 * 1024 * 1024;
export const okFileType = (f) => ['application/pdf', 'image/jpeg', 'image/png'].includes(f?.type);

const toBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

/** Big photos → JPEG, max 1600 px. Anything else is returned as it is. */
export async function shrink(file) {
  if (!file.type.startsWith('image/') || file.size < 300 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

/** Saves the file under uploads/{id} in one batch. Returns the path to store on the booking/request. */
export async function saveFile(f, id, kind, original) {
  const file = await shrink(original);
  const data = await toBase64(file);
  const parts = [];
  for (let i = 0; i < data.length; i += CHUNK) parts.push(data.slice(i, i + CHUNK));
  if (!parts.length || parts.length > 10) throw new Error('File too large');

  const { db, doc, writeBatch, serverTimestamp } = f;
  const batch = writeBatch(db);
  batch.set(doc(db, 'uploads', id), {
    kind,
    name: (file.name.replace(/[^\w.-]+/g, '_').slice(-80) || 'file'),
    type: file.type,
    size: file.size,
    chunks: parts.length,
    createdAt: serverTimestamp(),
  });
  parts.forEach((part, i) => batch.set(doc(db, 'uploads', id, 'chunks', String(i)), { data: part }));
  await batch.commit();
  return `uploads/${id}`;
}
