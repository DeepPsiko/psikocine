"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronDown, Star } from "lucide-react";

export interface RankedEntry {
  id: string;
  title: string;
  poster: string;
  year: number;
  director: string;
  genres: string[];
  averageRating: number;
  ratingCount: number;
  metric: string;
}

export interface RankingGroup {
  key: string;
  label: string;
  heading: string;
  description: string;
  entries: RankedEntry[];
}

export default function RankingsExplorer({
  rankings,
}: {
  rankings: RankingGroup[];
}) {
  const [active, setActive] = useState(rankings[0]?.key ?? "");
  const current = rankings.find((r) => r.key === active) ?? rankings[0];

  if (!current) return null;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.07] pb-4">
        <div className="min-w-0">
          <h2 className="text-2xl font-black tracking-[-0.025em] text-white sm:text-[28px]">
            {current.heading}
          </h2>
          <p className="mt-1 text-sm text-psiko-muted">{current.description}</p>
        </div>

        <div className="relative shrink-0">
          <select
            aria-label="Elegir clasificación"
            value={active}
            onChange={(e) => setActive(e.target.value)}
            className="h-9 cursor-pointer appearance-none rounded-lg border border-white/[0.08] bg-white/[0.02] pl-3.5 pr-9 text-xs font-semibold tracking-[0.06em] text-slate-300 transition-colors hover:border-white/20 focus:border-indigo-400/40 focus:outline-none"
          >
            {rankings.map((r) => (
              <option
                key={r.key}
                value={r.key}
                className="bg-psiko-darker text-white"
              >
                {r.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-psiko-muted" />
        </div>
      </div>

      {current.entries.length === 0 ? (
        <p className="py-10 text-center text-xs text-psiko-muted">
          Todavía no hay datos para esta clasificación.
        </p>
      ) : (
        <ol className="divide-y divide-white/[0.05]">
          {current.entries.map((entry, index) => (
            <li key={entry.id}>
              <Link
                href={`/movies/${entry.id}`}
                className="group flex items-center justify-between gap-4 py-4"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <span
                    className={`w-7 shrink-0 text-center font-mono text-xs tabular-nums ${
                      index < 3 ? "text-indigo-300" : "text-psiko-muted"
                    }`}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="shrink-0 overflow-hidden rounded-lg ring-1 ring-white/10 transition-all duration-300 group-hover:ring-indigo-400/40">
                    <Image
                      src={entry.poster}
                      alt=""
                      width={56}
                      height={84}
                      sizes="(min-width: 640px) 56px, 44px"
                      className="h-16 w-11 object-cover transition-transform duration-500 group-hover:scale-[1.03] sm:h-20 sm:w-14"
                    />
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-white transition-colors group-hover:text-indigo-200 sm:text-base">
                      {entry.title}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-psiko-muted">
                      {entry.year} · Dir. {entry.director}
                    </p>
                    {entry.genres.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-indigo-400/80">
                        {entry.genres.slice(0, 2).map((genre, i) => (
                          <React.Fragment key={genre}>
                            {i > 0 && <span className="text-slate-700">/</span>}
                            <span>{genre}</span>
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span className="text-base font-black tabular-nums text-white sm:text-lg">
                      {entry.averageRating.toFixed(1)}
                    </span>
                    <span className="text-[11px] text-psiko-muted">/ 5</span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-psiko-muted">
                    {entry.metric}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
