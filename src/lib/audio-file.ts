import { ALL_FORMATS, BufferSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output } from "mediabunny";

export async function audioOnlyM4a(file: Uint8Array) {
  const input = new Input({ source: new BufferSource(file), formats: ALL_FORMATS });
  try {
    const target = new BufferTarget();
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: "in-memory" }),
      target,
    });
    const conversion = await Conversion.init({ input, output, video: { discard: true } });
    if (!conversion.isValid || conversion.utilizedTracks.length === 0) {
      throw new Error("Bu kayıtta ses izi yok.");
    }
    await conversion.execute();
    if (!target.buffer) throw new Error("Ses dosyası boş.");
    return new Uint8Array(target.buffer);
  } finally {
    input.dispose();
  }
}
