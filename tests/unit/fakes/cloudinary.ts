// Records what would be deleted from Cloudinary.
export const deleted: string[] = [];
export async function deleteAsset(publicId: string) {
  deleted.push(publicId);
}
export async function deleteFolder(prefix: string) {
  deleted.push(prefix);
}
