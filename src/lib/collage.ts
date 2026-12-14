import sharp from "sharp";

const BASE_HEIGHT = 1600;
const GAP = 6;
const BACKGROUND = { r: 255, g: 255, b: 255, alpha: 1 };

// Çekimleri kenar boşluğu kalmadan dizer. Kısa satır, genişliğe yayılacak şekilde büyür.
export async function renderCollage(inputs: Buffer[]) {
  const aspects = await Promise.all(
    inputs.map(async (input) => {
      const meta = await sharp(input, { failOn: "none" }).rotate().metadata();
      const natural = (meta.width ?? 3) / (meta.height ?? 4);
      return Math.min(Math.max(natural, 0.62), 0.86);
    }),
  );

  const columns = aspects.length <= 4 ? aspects.length : 3;
  const rows: number[][] = [];
  for (let index = 0; index < aspects.length; index += columns) rows.push(aspects.slice(index, index + columns));

  const widthAt = (row: number[], height: number) =>
    row.reduce((sum, aspect) => sum + height * aspect, 0) + GAP * Math.max(0, row.length - 1);
  const canvasWidth = Math.round(Math.max(...rows.map((row) => widthAt(row, BASE_HEIGHT))));

  const placed: { index: number; width: number; height: number; left: number; top: number }[] = [];
  let top = 0;
  let sourceIndex = 0;
  for (const row of rows) {
    const sumAspect = row.reduce((sum, aspect) => sum + aspect, 0);
    const height = Math.max(1, Math.round((canvasWidth - GAP * Math.max(0, row.length - 1)) / sumAspect));
    let left = 0;
    row.forEach((aspect, rowIndex) => {
      const last = rowIndex === row.length - 1;
      const width = last ? canvasWidth - left : Math.max(1, Math.round(height * aspect));
      placed.push({ index: sourceIndex, width, height, left, top });
      left += width + (last ? 0 : GAP);
      sourceIndex += 1;
    });
    top += height + GAP;
  }

  const composites = await Promise.all(
    placed.map(async (panel) => {
      const data = await sharp(inputs[panel.index], { failOn: "none" })
        .rotate()
        .resize(panel.width, panel.height, { fit: "cover", position: "centre" })
        .jpeg({ quality: 92 })
        .toBuffer();
      return { input: data, left: panel.left, top: panel.top };
    }),
  );

  return sharp({
    create: { width: canvasWidth, height: Math.max(1, top - GAP), channels: 3, background: BACKGROUND },
  })
    .composite(composites)
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();
}
