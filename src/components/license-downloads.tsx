import { Download } from "lucide-react";

export function LicenseDownloads({ purchaseId, photoCount = 1 }: { purchaseId: string; photoCount?: number }) {
  const count = Math.max(1, photoCount);
  const files = [
    ...Array.from({ length: count }, (_, index) => ({
      href: count === 1 ? "photo" : `photo?n=${index + 1}`,
      label: count === 1 ? "Fotoğraf" : `Fotoğraf ${index + 1}`,
    })),
    { href: "video", label: "Video" },
    { href: "voice", label: "Ses" },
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
