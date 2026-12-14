import { Download } from "lucide-react";

export function LicenseDownloads({
  purchaseId,
  photoCount = 1,
  videoCount = 1,
  voiceCount = 1,
}: {
  purchaseId: string;
  photoCount?: number;
  videoCount?: number;
  voiceCount?: number;
}) {
  const photos = Math.max(0, photoCount);
  const videos = Math.max(0, videoCount);
  const voices = Math.max(0, voiceCount);
  const files = [
    ...Array.from({ length: photos }, (_, index) => ({
      href: photos === 1 ? "photo" : `photo?n=${index + 1}`,
      label: photos === 1 ? "Fotoğraf" : `Fotoğraf ${index + 1}`,
    })),
    ...Array.from({ length: videos }, (_, index) => ({
      href: videos === 1 ? "video" : `video?n=${index + 1}`,
      label: videos === 1 ? "Video" : `Video ${index + 1}`,
    })),
    ...Array.from({ length: voices }, (_, index) => ({
      href: voices === 1 ? "voice" : `voice?n=${index + 1}`,
      label: voices === 1 ? "Ses" : `Ses ${index + 1}`,
    })),
  ];

  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      {files.map((file) => (
        <a key={file.href} href={`/api/license/${purchaseId}/${file.href}`} className="btn-ghost px-3 py-1.5 text-xs">
          <Download className="size-3.5" /> {file.label} indir
        </a>
      ))}
    </div>
  );
}
