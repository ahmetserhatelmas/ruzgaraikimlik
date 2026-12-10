export function catalogThumb(src: string) {
  return `/api/media/thumb?src=${encodeURIComponent(src)}`;
}
