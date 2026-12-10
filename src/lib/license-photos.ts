export function licensePhotoPaths(
  photos: { storage_path: string; sort_order: number; created_at: string }[],
  licensedPath: string,
) {
  const rest = [...photos]
    .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at))
    .map((photo) => photo.storage_path)
    .filter((path) => path !== licensedPath);
  return licensedPath ? [licensedPath, ...rest] : rest;
}
