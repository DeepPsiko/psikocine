import React from "react";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { ratingSummary } from "@/lib/movie-select";
import { Film, ArrowRight, Star } from "lucide-react";

export const metadata: Metadata = {
  title: "Historial de Sábados — Psikos",
  description: "Registro cronológico de todas las películas vistas por el grupo Psikos en sus Sábados de Películas.",
};

export const revalidate = 60;

const serif = { fontFamily: "Georgia, 'Times New Roman', serif" };

function shortDate(date: Date) {
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short" })
    .format(date)
    .replace(".", "");
}

export default async function SaturdayHistoryPage() {
  const [events, ratingStats] = await Promise.all([
    prisma.saturdayEvent.findMany({
      where: {
        status: { in: ["FINISHED", "ENDED"] },
        winnerMovieId: { not: null },
      },
      orderBy: { date: "desc" },
      select: {
        id: true,
        date: true,
        notes: true,
        _count: { select: { candidates: true, votes: true } },
        winnerMovie: {
          select: {
            id: true,
            title: true,
            poster: true,
            director: true,
            genres: {
              select: { genre: { select: { name: true } } },
            },
          },
        },
      },
    }),
    prisma.rating.groupBy({
      by: ["movieId"],
      _count: { _all: true },
      _sum: { value: true },
    }),
  ]);

  const ratingStatsByMovie = new Map(ratingStats.map((s) => [s.movieId, s]));

  // Group sessions by the year of their date (events already come newest first)
  const groups = new Map<string, typeof events>();
  for (const ev of events) {
    const year = String(new Date(ev.date).getFullYear());
    const list = groups.get(year) ?? [];
    list.push(ev);
    groups.set(year, list);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-[-0.025em] text-white sm:text-4xl">
            Historial de Sábados
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
            Índice de proyecciones del club, agrupado por año.
          </p>
        </div>

        <Link
          href="/saturday"
          className="group inline-flex shrink-0 items-center gap-2 self-start border-b border-indigo-400/50 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-200 transition-colors hover:border-indigo-300 hover:text-white sm:self-auto"
        >
          Próximo sábado
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
        </Link>
      </header>

      {events.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-center">
          <Film className="h-10 w-10 text-slate-700" />
          <h3 className="mt-4 text-base font-bold text-white">
            No hay sábados en el historial todavía
          </h3>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-psiko-muted">
            Cuando se complete la primera votación y sesión, aparecerá
            registrada en esta cronología.
          </p>
        </div>
      ) : (
        <div className="space-y-12">
          {Array.from(groups.entries()).map(([year, yearEvents]) => (
            <section key={year} className="flex gap-5 sm:gap-8">
              {/* Year column */}
              <div className="w-[70px] shrink-0 sm:w-[92px]">
                <p
                  style={serif}
                  className="text-[34px] font-bold leading-[0.9] tracking-[-0.03em] text-white sm:text-[40px]"
                >
                  {year}
                </p>
                <p className="mt-2 text-[9px] font-bold uppercase tracking-[0.18em] text-psiko-muted">
                  {yearEvents.length}{" "}
                  {yearEvents.length === 1 ? "sesión" : "sesiones"}
                </p>
              </div>

              {/* Sessions */}
              <div className="min-w-0 flex-1">
                {yearEvents.map((ev, index) => {
                  const movie = ev.winnerMovie;
                  if (!movie) return null;

                  const { averageRating: avg } = ratingSummary(
                    ratingStatsByMovie.get(movie.id)
                  );
                  const totalVotes = ev._count.votes;
                  const hasVoting = ev._count.candidates > 0 || totalVotes > 0;

                  return (
                    <div
                      key={ev.id}
                      className="flex items-center gap-3 border-b border-white/[0.05] py-4 first:pt-0 last:border-0 sm:gap-4"
                    >
                      <span
                        style={serif}
                        className="w-5 shrink-0 text-center text-[11px] italic tabular-nums text-psiko-muted sm:w-6"
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <Link
                        href={`/movies/${movie.id}`}
                        tabIndex={-1}
                        aria-hidden="true"
                        className="shrink-0 overflow-hidden rounded-md ring-1 ring-white/10 transition-all duration-300 hover:ring-indigo-400/40"
                      >
                        <Image
                          src={movie.poster}
                          alt=""
                          width={40}
                          height={60}
                          sizes="(min-width: 640px) 40px, 36px"
                          className="aspect-[2/3] w-9 object-cover transition-transform duration-500 hover:scale-[1.04] sm:w-10"
                        />
                      </Link>

                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/movies/${movie.id}`}
                          style={serif}
                          className="block truncate text-[15px] font-bold text-slate-100 transition-colors hover:text-indigo-300 sm:text-base"
                        >
                          {movie.title}
                        </Link>
                        <p className="mt-1 truncate text-[10.5px] text-psiko-muted">
                          Dir. {movie.director}
                          {movie.genres.length > 0 && (
                            <>
                              {" · "}
                              {movie.genres
                                .slice(0, 2)
                                .map((g) => g.genre.name)
                                .join(", ")}
                            </>
                          )}
                          {" · "}
                          {shortDate(new Date(ev.date))}
                        </p>
                        {ev.notes && (
                          <p
                            style={serif}
                            className="mt-1 line-clamp-1 text-[11px] italic text-psiko-muted"
                          >
                            “{ev.notes}”
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="flex items-center justify-end gap-1 text-xs font-bold tabular-nums text-indigo-200/90">
                          <Star
                            className={`h-3 w-3 ${
                              avg > 0
                                ? "fill-indigo-300 text-indigo-300"
                                : "text-psiko-muted"
                            }`}
                          />
                          {avg > 0 ? avg.toFixed(1) : "—"}
                        </p>
                        <p className="mt-1 text-[9px] uppercase tracking-[0.14em] text-psiko-muted">
                          {hasVoting
                            ? `${totalVotes} ${
                                totalVotes === 1 ? "voto" : "votos"
                              }`
                            : "Sin votación"}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
