"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { Search, Filter, SlidersHorizontal, Star, Film, RotateCcw, Plus, ChevronDown } from "lucide-react";
import MovieCard from "@/components/MovieCard";
import { MovieItem } from "@/types";

const GENRES = [
  "Todos",
  "Acción",
  "Aventura",
  "Animación",
  "Comedia",
  "Crimen",
  "Drama",
  "Terror",
  "Ciencia ficción",
  "Fantasía",
  "Romance",
  "Suspenso",
  "Thriller",
];

const SORT_OPTIONS = [
  { value: "newly_added", label: "Agregadas recientemente" },
  { value: "top_rated", label: "Mejor calificadas" },
  { value: "most_voted", label: "Más votadas" },
  { value: "most_reviewed", label: "Más comentadas" },
  { value: "recent", label: "Año: Más recientes" },
  { value: "oldest", label: "Año: Más antiguas" },
];

const PAGE_SIZE = 18;
const DEFAULT_FILTERS_KEY = "|Todos||newly_added";

interface MoviesClientProps {
  initialMovies: MovieItem[];
}

export default function MoviesClient({ initialMovies }: MoviesClientProps) {
  const [movies, setMovies] = useState<MovieItem[]>(initialMovies);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const listRef = useRef<HTMLDivElement>(null);

  // Filters state
  const [query, setQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("Todos");
  const [minRating, setMinRating] = useState<number | "">("");
  const [sort, setSort] = useState("newly_added");
  const [showFilters, setShowFilters] = useState(false);

  const filtersKey = [query, selectedGenre, minRating, sort].join("|");
  const lastFetchedKeyRef = useRef(DEFAULT_FILTERS_KEY);

  useEffect(() => {
    // Initial movies are rendered on the server with the default filters.
    if (filtersKey === lastFetchedKeyRef.current) return;
    lastFetchedKeyRef.current = filtersKey;

    let active = true;
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (query.trim()) params.append("q", query.trim());
        if (selectedGenre && selectedGenre !== "Todos") params.append("genre", selectedGenre);
        if (minRating) params.append("minRating", minRating.toString());
        if (sort) params.append("sort", sort);

        const res = await fetch(`/api/movies?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok && active) {
          const data = await res.json();
          if (active) {
            setMovies(data.movies || []);
            setPage(1);
          }
        }
      } catch {
        // Ignored (including aborted requests)
      } finally {
        if (active) setLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [filtersKey, query, selectedGenre, minRating, sort]);

  const resetFilters = () => {
    setQuery("");
    setSelectedGenre("Todos");
    setMinRating("");
    setSort("newly_added");
  };

  const hasActiveFilters =
    query !== "" ||
    selectedGenre !== "Todos" ||
    minRating !== "" ||
    sort !== "newly_added";

  const totalPages = useMemo(() => Math.ceil(movies.length / PAGE_SIZE), [movies.length]);
  const pagedMovies = useMemo(
    () => movies.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [movies, page]
  );

  const goToPage = (next: number) => {
    setPage(next);
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-6 border-b border-white/[0.07] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-black tracking-[-0.025em] text-white sm:text-4xl">
            Películas de Psikos
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
            Explora títulos, calificaciones, reparto y opiniones de nuestro cine club.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <Link
            href="/movies/new"
            className="group inline-flex h-11 items-center gap-2 rounded-[10px] bg-amber-50 px-5 text-[11.5px] font-bold uppercase leading-none tracking-[0.15em] text-psiko-darker shadow-[0_14px_36px_-16px_rgba(234,179,8,0.45)] transition-all duration-300 hover:bg-white hover:shadow-[0_16px_40px_-14px_rgba(234,179,8,0.55)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Agregar película</span>
          </Link>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex h-11 items-center justify-center gap-2 rounded-[10px] border px-4 text-[11px] font-bold uppercase tracking-[0.12em] transition-colors md:hidden ${
              showFilters
                ? "border-amber-200/30 bg-amber-200/[0.08] text-amber-100"
                : "border-white/[0.1] bg-white/[0.03] text-slate-300"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>{showFilters ? "Ocultar" : "Filtros"}</span>
          </button>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="space-y-5 border-b border-white/[0.07] pb-6">
        <div className="flex flex-col items-stretch gap-4 md:flex-row md:items-center">
          {/* Search Input */}
          <div className="group relative flex-1">
            <Search className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-300/70 transition-colors group-focus-within:text-indigo-200" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por título, director, actor o género..."
              className="w-full border-0 border-b border-indigo-400/25 bg-transparent py-3 pl-7 pr-4 text-sm text-white placeholder-psiko-muted transition-colors focus:border-indigo-300/70 focus:outline-none"
            />
          </div>

          {/* Sort Selection */}
          <div className="relative w-full md:w-60">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full cursor-pointer appearance-none rounded-lg border border-white/[0.08] bg-white/[0.02] py-2.5 pl-3.5 pr-9 text-xs font-semibold tracking-[0.06em] text-slate-300 transition-colors hover:border-white/20 focus:border-amber-200/40 focus:outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-psiko-darker text-white">
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-psiko-muted" />
          </div>
        </div>

        {/* Extended filters (collapsible on mobile) */}
        <div className={`${showFilters ? "block" : "hidden md:block"} space-y-4 border-t border-white/[0.05] pt-4`}>
          {/* Genre chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
            <span className="mr-1 flex shrink-0 items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-psiko-muted">
              <Filter className="h-3 w-3" /> Género
            </span>
            {GENRES.map((g) => (
              <button
                key={g}
                onClick={() => setSelectedGenre(g)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  selectedGenre === g
                    ? "border-indigo-400/40 bg-indigo-500/15 font-semibold text-indigo-200"
                    : "border-white/[0.07] font-medium text-slate-400 hover:border-white/20 hover:text-white"
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          {/* Rating filter */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-3 text-xs">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-psiko-muted">
                Calificación mínima
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4].map((star) => (
                  <button
                    key={star}
                    onClick={() => setMinRating(minRating === star ? "" : star)}
                    className={`flex items-center gap-0.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                      minRating === star
                        ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-200"
                        : "border-white/[0.07] text-slate-400 hover:border-white/20 hover:text-white"
                    }`}
                  >
                    <span>{star}+</span>
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  </button>
                ))}
              </div>

              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="ml-3 flex items-center gap-1 font-semibold text-rose-400 transition-colors hover:text-rose-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Limpiar
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Grid of movies (5-6 desktop, 3-4 tablet, 2 mobile) */}
      <div ref={listRef} className="scroll-mt-24">
        {loading ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {[...Array(12)].map((_, i) => (
              <div
                key={i}
                className="aspect-[2/3] animate-pulse rounded-2xl border border-white/[0.05] bg-white/[0.03]"
              />
            ))}
          </div>
        ) : movies.length === 0 ? (
          <div className="space-y-3 rounded-3xl border border-white/[0.07] bg-white/[0.02] p-12 text-center">
            <Film className="mx-auto h-12 w-12 text-psiko-muted" />
            <h3 className="text-base font-bold text-white">No se encontraron películas</h3>
            <p className="mx-auto max-w-sm text-xs text-slate-400">
              Intenta cambiar los términos de búsqueda o filtros seleccionados.
            </p>
            <button
              onClick={resetFilters}
              className="mt-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-xs font-bold text-amber-200/80 transition-colors hover:border-white/20 hover:text-amber-100"
            >
              Restablecer filtros
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {pagedMovies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Paginación de películas"
                className="mt-10 flex flex-wrap items-center justify-center gap-1.5"
              >
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    onClick={() => goToPage(n)}
                    aria-current={page === n ? "page" : undefined}
                    className={`h-9 min-w-9 rounded-lg border px-2 text-xs font-bold tabular-nums transition-colors ${
                      page === n
                        ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-200"
                        : "border-white/[0.08] text-slate-400 hover:border-white/20 hover:text-white"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
