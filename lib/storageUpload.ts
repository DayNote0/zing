import * as FileSystem from 'expo-file-system/legacy';
import { Id } from '@/convex/_generated/dataModel';

function normalizeMime(mimeType: string | undefined, uri: string): string {
  const raw = (mimeType ?? '').trim().toLowerCase();
  if (raw === 'image/jpg' || raw === 'image/pjpeg') return 'image/jpeg';
  if (raw === 'image/jpeg' || raw === 'image/png' || raw === 'image/webp' || raw === 'image/heic') {
    return raw === 'image/heic' ? 'image/jpeg' : raw;
  }
  const lower = uri.toLowerCase();
  if (lower.includes('.png')) return 'image/png';
  if (lower.includes('.webp')) return 'image/webp';
  return 'image/jpeg';
}

/**
 * Upload a local image URI to Convex storage.
 * Uses expo-file-system BINARY upload — more reliable than fetch(fileUri) on Android content:// URIs.
 */
export async function uploadImageFromUri(
  uri: string,
  mimeType: string | undefined,
  generateUploadUrl: () => Promise<string>,
): Promise<Id<'_storage'>> {
  if (!uri) throw new Error('Missing image URI');

  const uploadUrl = await generateUploadUrl();
  const contentType = normalizeMime(mimeType, uri);

  const result = await FileSystem.uploadAsync(uploadUrl, uri, {
    httpMethod: 'POST',
    uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
    headers: { 'Content-Type': contentType },
  });

  if (result.status < 200 || result.status >= 300) {
    throw new Error(`Upload failed (${result.status}): ${result.body?.slice(0, 160) ?? ''}`);
  }

  let parsed: { storageId?: Id<'_storage'> };
  try {
    parsed = JSON.parse(result.body) as { storageId?: Id<'_storage'> };
  } catch {
    throw new Error('Upload response was not valid JSON');
  }

  if (!parsed.storageId) {
    throw new Error('Upload response missing storageId');
  }

  return parsed.storageId;
}
