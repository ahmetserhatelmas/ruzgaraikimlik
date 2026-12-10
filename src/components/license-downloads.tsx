import { Download } from "lucide-react";

const FILES = [
  ["photo", "Fotoğraf"],
  ["video", "Video"],
  ["voice", "Ses"],
] as const;

export function LicenseDownloads({ purchaseId }: { purchaseId: string }) {
  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      {FILES.map(([kind, label]) => (
        <a key={kind} href={`/api/license/${purchaseId}/${kind}`} className="btn-ghost px-3 py-1.5 text-xs">
          <Download className="size-3.5" /> {label} indir
        </a>
      ))}
    </div>
  );
}
