"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { Search, Film, Check } from "lucide-react";
import { MovieItem } from "@/types";

interface MoviePickerProps {
  movies: MovieItem[];
  selectedMovieId: string | null;
  onSelect: (movieId: string) => void;
  emptyMessage?: string;
}

export default function MoviePicker({
  movies,
  selectedMovieId,
  onSelect,
  emptyMessage = "No se encontraron películas en el catálogo.",
}: MoviePickerProps) {
  const [search, setSearch] = useState("");

  const filteredMovies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return movies;
    return movies.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.director.toLowerCase().includes(q) ||
        String(m.year).includes(q)
    );
  }, [movies, search]);

  return (
    <div className="space-y-2.5">
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-2.5 text-psiko-muted" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por título, director o año..."
          className="w-full rounded-xl border border-white/[0.08] bg-white/[0.02] py-2 pl-9 pr-4 text-xs text-white placeholder-psiko-muted transition-colors focus:border-indigo-400/50 focus:outline-none"
        />
      </div>

      <div className="max-h-64 divide-y divide-white/[0.05] overflow-y-auto rounded-2xl border border-white/[0.07]">
        {filteredMovies.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            <Film className="w-6 h-6 mx-auto text-psiko-muted mb-1.5" />
            <p>{emptyMessage}</p>
          </div>
        ) : (
          filteredMovies.map((movie) => {
            const isSelected = selectedMovieId === movie.id;
            return (
              <button
                type="button"
                key={movie.id}
                onClick={() => onSelect(movie.id)}
                className={`w-full flex items-center gap-3 p-2.5 text-left transition-colors ${
                  isSelected
                    ? "bg-indigo-500/10"
                    : "hover:bg-white/[0.04]"
                }`}
              >
                <Image
                  src={movie.poster}
                  alt=""
                  width={40}
                  height={56}
                  sizes="40px"
                  className="w-10 h-14 object-cover rounded-lg shrink-0 border border-white/10"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-white truncate">{movie.title}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                    {movie.year} · {movie.director}
                  </p>
                  <p className="text-[11px] text-amber-400/90 font-medium">
                    ⭐ {movie.averageRating > 0 ? movie.averageRating.toFixed(1) : "Sin calificar"}
                  </p>
                </div>
                <div
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                    isSelected
                      ? "bg-indigo-600 border-indigo-500 text-white"
                      : "border-slate-700 text-transparent"
                  }`}
                >
                  <Check className="w-3 h-3" />
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
