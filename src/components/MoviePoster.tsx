"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { Film } from "lucide-react";

interface MoviePosterProps {
  src?: string | null;
  title: string;
  year?: number | string;
  className?: string;
  aspectClass?: string;
  priority?: boolean;
  sizes?: string;
  alt?: string;
}

const DEFAULT_SIZES = "(min-width: 1024px) 240px, (min-width: 640px) 30vw, 46vw";

export default function MoviePoster({
  src,
  title,
  year,
  className = "",
  aspectClass = "aspect-[2/3]",
  priority = false,
  sizes = DEFAULT_SIZES,
  alt = "",
}: MoviePosterProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (src && !hasError) {
    const isDataUri = src.startsWith("data:");

    return (
      <div className={`relative ${aspectClass} w-full overflow-hidden bg-slate-900 ${className}`}>
        {isDataUri ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            onError={() => setHasError(true)}
            className="w-full h-full object-cover"
            loading={priority ? "eager" : "lazy"}
          />
        ) : (
          <Image
            src={src}
            alt={alt}
            fill
            priority={priority}
            sizes={sizes}
            onError={() => setHasError(true)}
            className="object-cover"
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative ${aspectClass} w-full overflow-hidden bg-gradient-to-tr from-slate-950 via-indigo-950/60 to-slate-900 border border-slate-800 flex flex-col items-center justify-center p-4 text-center select-none ${className}`}
    >
      <Film className="w-10 h-10 text-indigo-400/70 mb-2" aria-hidden="true" />
      <p className="text-xs font-bold text-white line-clamp-2 px-1">{title}</p>
      {year && <span className="text-[10px] text-indigo-300/80 mt-1">{year}</span>}
    </div>
  );
}
