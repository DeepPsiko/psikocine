"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MessageSquare, Send, AlertTriangle, ArrowRight } from "lucide-react";
import { useToast } from "./Toast";
import { ReviewItem } from "@/types";

interface ReviewFormProps {
  movieId: string;
  isAuthenticated: boolean;
  onReviewAdded: (newReview: ReviewItem) => void;
}

export default function ReviewForm({
  movieId,
  isAuthenticated,
  onReviewAdded,
}: ReviewFormProps) {
  const { toast } = useToast();
  const [content, setContent] = useState("");
  const [hasSpoiler, setHasSpoiler] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast("Debes iniciar sesión para publicar una opinión", "error");
      return;
    }
    if (!content.trim() || content.trim().length < 5) {
      toast("Tu opinión debe tener al menos 5 caracteres", "error");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`/api/movies/${movieId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, hasSpoiler }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Error al publicar opinión", "error");
        return;
      }

      toast("¡Tu opinión fue publicada!", "success");
      setContent("");
      setHasSpoiler(false);
      onReviewAdded(data.review);
    } catch {
      toast("Error de conexión al enviar opinión", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] px-6 py-8 text-center sm:px-8">
        <div className="flex items-center justify-center gap-3">
          <span
            aria-hidden="true"
            className="h-px w-6 bg-gradient-to-r from-transparent to-indigo-400/70"
          />
          <p className="font-serif text-sm italic leading-none text-indigo-200/80">
            Únete a la conversación
          </p>
        </div>
        <h3 className="mt-3 text-lg font-bold tracking-[-0.01em] text-white sm:text-xl">
          ¿Qué te pareció la película?
        </h3>
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-psiko-muted sm:text-[13px]">
          Inicia sesión para compartir tu opinión con el grupo de Psikos.
        </p>
        <Link
          href="/login"
          className="group mt-5 inline-flex h-11 items-stretch overflow-hidden rounded-[10px] bg-amber-50 text-psiko-darker shadow-[0_14px_36px_-16px_rgba(234,179,8,0.45)] transition-all duration-300 hover:bg-white"
        >
          <span className="flex items-center pl-5 pr-4 text-[11.5px] font-bold uppercase leading-none tracking-[0.15em]">
            Iniciar sesión para comentar
          </span>
          <span className="flex w-10 items-center justify-center border-l border-dashed border-psiko-darker/30">
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
          </span>
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 sm:p-5"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-400/25 bg-indigo-400/[0.08] text-indigo-200">
          <MessageSquare className="h-3.5 w-3.5" />
        </span>
        <div>
          <p className="text-sm font-bold text-white">Escribe tu opinión</p>
          <p className="text-[11px] text-psiko-muted">
            Comparte tu lectura con el club
          </p>
        </div>
      </div>

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Comparte qué te gustó, detalles de la dirección, interpretaciones o si la recomiendas al grupo..."
        rows={4}
        className="w-full resize-y rounded-xl border border-white/[0.08] bg-psiko-darker/50 p-3.5 text-sm text-slate-100 placeholder-psiko-muted transition-colors focus:border-indigo-400/50 focus:outline-none"
      />

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <label className="flex cursor-pointer select-none items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={hasSpoiler}
            onChange={(e) => setHasSpoiler(e.target.checked)}
            className="h-4 w-4 accent-indigo-500"
          />
          <span className="flex items-center gap-1.5 font-medium">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-300/90" /> Contiene spoilers
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting || !content.trim()}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-amber-50 px-5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-psiko-darker transition-colors duration-300 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{submitting ? "Publicando..." : "Publicar opinión"}</span>
        </button>
      </div>
    </form>
  );
}
