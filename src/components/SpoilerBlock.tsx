"use client";

import React, { useState } from "react";
import { AlertTriangle, Eye, EyeOff } from "lucide-react";

interface SpoilerBlockProps {
  content: string;
  hasSpoiler: boolean;
}

export default function SpoilerBlock({ content, hasSpoiler }: SpoilerBlockProps) {
  const [revealed, setRevealed] = useState(!hasSpoiler);

  if (!hasSpoiler || revealed) {
    return (
      <div className="relative">
        <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{content}</p>
        {hasSpoiler && (
          <button
            type="button"
            onClick={() => setRevealed(false)}
            className="mt-2 text-xs text-psiko-muted hover:text-slate-400 flex items-center gap-1 transition-colors"
          >
            <EyeOff className="w-3.5 h-3.5" /> Ocultar spoiler de nuevo
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="my-2 rounded-xl border border-amber-200/15 bg-amber-200/[0.03] p-4 text-center flex flex-col items-center justify-center gap-2">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-200/75">
        <AlertTriangle className="h-3.5 w-3.5" />
        <span>Contiene spoilers</span>
      </div>
      <p className="max-w-sm text-xs text-psiko-muted">
        Esta opinión contiene revelaciones importantes sobre la trama de la película.
      </p>
      <button
        type="button"
        onClick={() => setRevealed(true)}
        className="mt-1 flex items-center gap-1.5 rounded-lg border border-amber-200/20 bg-amber-200/[0.06] px-4 py-1.5 text-xs font-semibold text-amber-100/80 transition-colors hover:bg-amber-200/[0.1] hover:text-amber-50"
      >
        <Eye className="w-3.5 h-3.5" /> Mostrar contenido
      </button>
    </div>
  );
}
