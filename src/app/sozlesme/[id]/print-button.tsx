"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="btn-dark">
      <Printer className="size-4" /> Yazdır / PDF
    </button>
  );
}
