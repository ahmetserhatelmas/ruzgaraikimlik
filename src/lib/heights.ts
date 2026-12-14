const MIN_CM = 140;
const MAX_CM = 210;

export const HEIGHTS = Array.from({ length: MAX_CM - MIN_CM + 1 }, (_, index) => MIN_CM + index);

export function heightOf(value: string | null | undefined) {
  const height = Number.parseInt(String(value ?? "").trim(), 10);
  return HEIGHTS.includes(height) ? height : null;
}
