"use client";

import React, { useState } from "react";
import { Star, Trash2, Check } from "lucide-react";
import { useToast } from "./Toast";
import { RatingDistribution } from "@/types";

interface RatingWidgetProps {
  movieId: string;
  initialRating?: number | null;
  averageRating: number;
  ratingCount: number;
  distribution?: RatingDistribution[];
  isAuthenticated: boolean;
  onRatingChanged?: (newAvg: number, newCount: number, userRating: number | null) => void;
}

const STARS = [1, 2, 3, 4, 5];

/**
 * Componente para renderizar una estrella (vacía, mitad, o completa)
 */
function StarGlyph({
  fill,
  sizeClass = "h-12 w-12",
  className = "",
}: {
  fill: "full" | "half" | "empty";
  sizeClass?: string;
  className?: string;
}) {
  return (
    <div className={`relative ${sizeClass} ${className} shrink-0 select-none`}>
      {/* Estrella base vacía */}
      <Star className="h-full w-full text-slate-700 stroke-[1.5]" />

      {/* Estrella completa rellena */}
      {fill === "full" && (
        <Star className="absolute inset-0 h-full w-full fill-amber-300 text-amber-300 stroke-[1.5] transition-colors" />
      )}

      {/* Media estrella rellena (cortada al 50%) */}
      {fill === "half" && (
        <div className="pointer-events-none absolute inset-0 w-1/2 overflow-hidden">
          <Star
            className={`${sizeClass} max-w-none fill-amber-300 text-amber-300 stroke-[1.5] transition-colors`}
          />
        </div>
      )}
    </div>
  );
}

export default function RatingWidget({
  movieId,
  initialRating = null,
  averageRating,
  ratingCount,
  distribution = [],
  isAuthenticated,
  onRatingChanged,
}: RatingWidgetProps) {
  const { toast } = useToast();
  const [userRating, setUserRating] = useState<number | null>(initialRating);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const activeValue = hoverRating !== null ? hoverRating : userRating || 0;

  const handleRate = async (value: number) => {
    if (!isAuthenticated) {
      toast("Debes iniciar sesión para calificar", "error");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`/api/movies/${movieId}/rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Error al calificar", "error");
        return;
      }

      setUserRating(value);
      toast(`¡Calificado con ${value} ${value === 1 ? "estrella" : "estrellas"}!`, "success");
      if (onRatingChanged) {
        onRatingChanged(data.averageRating, data.ratingCount, value);
      }
    } catch {
      toast("Error de conexión al guardar tu voto", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRating = async () => {
    if (!isAuthenticated || userRating === null) return;

    try {
      setLoading(true);
      const res = await fetch(`/api/movies/${movieId}/rate`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Error al eliminar calificación", "error");
        return;
      }

      setUserRating(null);
      toast("Calificación eliminada", "info");
      if (onRatingChanged) {
        onRatingChanged(data.averageRating, data.ratingCount, null);
      }
    } catch {
      toast("Error al eliminar calificación", "error");
    } finally {
      setLoading(false);
    }
  };

  const getStarFill = (starIndex: number, currentVal: number): "full" | "half" | "empty" => {
    if (currentVal >= starIndex) return "full";
    if (currentVal >= starIndex - 0.5) return "half";
    return "empty";
  };

  const roundedAverage = Math.round(averageRating * 2) / 2;

  return (
    <section
      aria-label="Valoraciones"
      className="w-full overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02]"
    >
      {/* 1. Cabecera con Promedio General */}
      <div className="border-b border-white/[0.07] p-4 sm:p-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-psiko-muted">
          Valoración del club
        </p>

        <div className="mt-3 flex items-end gap-2.5">
          <span className="text-4xl font-black leading-none tracking-[-0.03em] text-white tabular-nums">
            {averageRating > 0 ? averageRating.toFixed(1) : "—"}
          </span>
          <span className="pb-0.5 text-sm font-semibold text-psiko-muted">/ 5</span>
          <div className="ml-auto flex items-center gap-0.5 pb-0.5" aria-hidden="true">
            {STARS.map((s) => (
              <StarGlyph
                key={s}
                fill={
                  roundedAverage >= s ? "full" : roundedAverage >= s - 0.5 ? "half" : "empty"
                }
                sizeClass="h-4 w-4"
              />
            ))}
          </div>
        </div>

        <p className="mt-2 text-xs text-psiko-muted">
          Basado en {ratingCount} {ratingCount === 1 ? "calificación" : "calificaciones"} de Psikos
        </p>
      </div>

      {/* 2. Zona de Calificación del Usuario */}
      <div className="space-y-3 border-b border-white/[0.07] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-psiko-muted">
            Tu calificación
          </span>

          {userRating !== null && (
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-300/15 bg-amber-300/[0.07] px-2 py-0.5 text-[11px] font-bold tabular-nums text-amber-200/90">
                <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                {userRating}
              </span>
              <button
                type="button"
                onClick={handleDeleteRating}
                disabled={loading}
                className="rounded-md p-1 text-psiko-muted transition-colors hover:bg-rose-400/10 hover:text-rose-300 disabled:opacity-50"
                title="Eliminar mi calificación"
                aria-label="Eliminar mi calificación"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="min-h-[20px] text-center text-xs">
          {hoverRating !== null ? (
            <span className="inline-flex items-center gap-1 font-semibold text-amber-200/90">
              <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
              Votar con {hoverRating} {hoverRating === 1 ? "estrella" : "estrellas"}
            </span>
          ) : userRating !== null ? (
            <span className="inline-flex items-center gap-1.5 text-psiko-muted">
              <Check className="h-3.5 w-3.5 text-emerald-300" />
              Has votado con {userRating} {userRating === 1 ? "estrella" : "estrellas"}
            </span>
          ) : (
            <span className="text-psiko-muted">
              {isAuthenticated ? "Elige una puntuación" : "Inicia sesión para votar"}
            </span>
          )}
        </div>

        {/* 5 Estrellas Interactivas con Soporte de Mitad */}
        <div
          role="group"
          aria-label="Calificar película"
          className="flex items-center justify-center gap-0.5 sm:gap-1.5"
          onMouseLeave={() => setHoverRating(null)}
        >
          {STARS.map((star) => {
            const fill = getStarFill(star, activeValue);

            return (
              <div key={star} className="group/star relative">
                {/* Visual de la estrella */}
                <StarGlyph
                  fill={fill}
                  sizeClass="h-12 w-12"
                  className="transition-transform duration-150 group-hover/star:scale-105"
                />

                {/* Mitad Izquierda (media estrella: star - 0.5) */}
                <button
                  type="button"
                  disabled={loading}
                  onMouseEnter={() => setHoverRating(star - 0.5)}
                  onFocus={() => setHoverRating(star - 0.5)}
                  onBlur={() => setHoverRating(null)}
                  onClick={() => handleRate(star - 0.5)}
                  className="absolute left-0 top-0 z-10 h-full w-1/2 cursor-pointer rounded-l-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-300 disabled:cursor-wait"
                  title={`${star - 0.5} estrellas`}
                  aria-label={`Calificar con ${star - 0.5} estrellas`}
                />

                {/* Mitad Derecha (estrella completa: star) */}
                <button
                  type="button"
                  disabled={loading}
                  onMouseEnter={() => setHoverRating(star)}
                  onFocus={() => setHoverRating(star)}
                  onBlur={() => setHoverRating(null)}
                  onClick={() => handleRate(star)}
                  className="absolute right-0 top-0 z-10 h-full w-1/2 cursor-pointer rounded-r-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-300 disabled:cursor-wait"
                  title={`${star} estrellas`}
                  aria-label={`Calificar con ${star} estrellas`}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Barras de Distribución de Votos */}
      {distribution && distribution.length > 0 && (
        <div className="space-y-2 p-4 sm:p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-psiko-muted">
            Distribución de votos
          </p>

          <div className="space-y-2 pt-1">
            {distribution.map((dist) => (
              <div key={dist.star} className="flex items-center gap-3 text-[11px]">
                <span className="flex w-9 shrink-0 items-center justify-end gap-1 font-medium tabular-nums text-slate-300">
                  {dist.star}
                  <Star className="h-3 w-3 fill-amber-300/80 text-amber-300/80" aria-hidden="true" />
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-amber-300/80 transition-all duration-500"
                    style={{ width: `${dist.percentage}%` }}
                  />
                </div>
                <span className="w-14 shrink-0 text-right tabular-nums text-psiko-muted">
                  {dist.percentage}%{" "}
                  <span className="text-[10px] text-psiko-muted">({dist.count})</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
