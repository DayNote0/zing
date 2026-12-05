import { Id } from '@/convex/_generated/dataModel';

export async function uploadImageFromUri(
  uri: string,
  mimeType: string | undefined,
  generateUploadUrl: () => Promise<string>,
): Promise<Id<'_storage'>> {
  const uploadUrl = await generateUploadUrl();
  const response = await fetch(uri);
  const blob = await response.blob();
  const result = await fetch(uploadUrl, {
    method: 'POST',
    headers: { 'Content-Type': mimeType ?? 'image/jpeg' },
    body: blob,
  });
  const { storageId } = (await result.json()) as { storageId: Id<'_storage'> };
  return storageId;
}