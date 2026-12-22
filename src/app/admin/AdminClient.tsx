"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Film,
  Calendar,
  Plus,
  Trash2,
  Edit,
  CheckCircle,
  AlertTriangle,
  Lock,
  Unlock,
  Shield,
  Vote,
} from "lucide-react";
import { useToast } from "@/components/Toast";
import UserAvatar from "@/components/UserAvatar";
import { MovieItem, ReviewItem, SafeUser, SaturdayEventItem } from "@/types";
import { formatDate } from "@/lib/utils";
import MoviePicker from "./MoviePicker";

interface AdminClientProps {
  initialMovies: MovieItem[];
  initialUsers: SafeUser[];
  initialReviews: (ReviewItem & { movieTitle: string })[];
  initialSaturdays: SaturdayEventItem[];
}

export default function AdminClient({
  initialMovies,
  initialUsers,
  initialReviews,
  initialSaturdays,
}: AdminClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<"MOVIES" | "SATURDAYS" | "REVIEWS" | "USERS">("MOVIES");
  const [movies, setMovies] = useState(initialMovies);
  const [users, setUsers] = useState(initialUsers);
  const [reviews, setReviews] = useState(initialReviews);
  const [saturdays, setSaturdays] = useState(initialSaturdays);
  const [moviesPage, setMoviesPage] = useState(1);
  const MOVIES_PER_PAGE = 10;
  const moviesTotalPages = Math.max(1, Math.ceil(movies.length / MOVIES_PER_PAGE));
  const currentMoviesPage = Math.min(moviesPage, moviesTotalPages);
  const pagedMovies = movies.slice(
    (currentMoviesPage - 1) * MOVIES_PER_PAGE,
    currentMoviesPage * MOVIES_PER_PAGE
  );

  // Keep local list in sync after router.refresh()
  useEffect(() => {
    setSaturdays(initialSaturdays);
  }, [initialSaturdays]);

  // New Saturday Event form state
  const [createMode, setCreateMode] = useState<"VOTING" | "DIRECT">("VOTING");
  const [newTitle, setNewTitle] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [newDirectMovieId, setNewDirectMovieId] = useState<string | null>(null);
  const [creatingSaturday, setCreatingSaturday] = useState(false);

  // Direct movie assignment on an existing Saturday event
  const [directEventId, setDirectEventId] = useState<string | null>(null);
  const [directMovieId, setDirectMovieId] = useState<string | null>(null);

  // Movie deletion
  const handleDeleteMovie = async (movieId: string, title: string) => {
    if (!confirm(`¿Estás seguro de que deseas eliminar permanentemente "${title}"? Esta acción no se puede deshacer.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/movies/${movieId}`, { method: "DELETE" });
      if (res.ok) {
        setMovies((prev) => prev.filter((m) => m.id !== movieId));
        toast(`Película "${title}" eliminada`, "info");
      } else {
        toast("Error al eliminar película", "error");
      }
    } catch {
      toast("Error de conexión al eliminar", "error");
    }
  };

  // Review deletion
  const handleDeleteReview = async (reviewId: string) => {
    if (!confirm("¿Eliminar esta opinión permanentemente?")) return;

    try {
      const res = await fetch(`/api/reviews/${reviewId}`, { method: "DELETE" });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
        toast("Opinión eliminada", "info");
      } else {
        toast("Error al eliminar opinión", "error");
      }
    } catch {
      toast("Error de conexión", "error");
    }
  };

  // Toggle user block
  const handleToggleBlock = async (userId: string, isBlocked: boolean) => {
    const action = isBlocked ? "desbloquear" : "bloquear";
    if (!confirm(`¿Deseas ${action} este usuario?`)) return;

    try {
      const res = await fetch(`/api/users/${userId}/block`, { method: "PUT" });
      const data = await res.json();
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, isBlocked: data.isBlocked } : u))
        );
        toast(`Usuario ${data.isBlocked ? "bloqueado" : "desbloqueado"}`, "info");
      } else {
        toast(data.error || "Error al cambiar estado", "error");
      }
    } catch {
      toast("Error de conexión", "error");
    }
  };

  // Toggle user role
  const handleToggleRole = async (userId: string, currentRole: string) => {
    const nextRole = currentRole === "ADMIN" ? "USER" : "ADMIN";
    const actionText = nextRole === "ADMIN" ? "hacer Administrador a" : "quitar permisos de Admin a";
    if (!confirm(`¿Deseas ${actionText} este usuario?`)) return;

    try {
      const res = await fetch(`/api/users/${userId}/role`, { method: "PUT" });
      const data = await res.json();
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, role: data.role } : u))
        );
        toast(`Rol cambiado a ${data.role === "ADMIN" ? "Administrador" : "Usuario"}`, "success");
      } else {
        toast(data.error || "Error al cambiar rol", "error");
      }
    } catch {
      toast("Error de conexión al cambiar rol", "error");
    }
  };

  // Close Saturday voting (optional manual winner) or assign a movie directly
  const handleFinishSaturday = async (saturdayId: string, winnerMovieId?: string) => {
    const confirmMessage = winnerMovieId
      ? "¿Asignar esta película directamente como la película del sábado y cerrar la votación? La fecha de hoy quedará guardada como la fecha del sábado."
      : "¿Cerrar la votación y declarar la película con más votos como ganadora? La fecha de hoy quedará guardada como la fecha del sábado.";
    if (!confirm(confirmMessage)) {
      return;
    }

    try {
      const res = await fetch(`/api/saturday/${saturdayId}/finish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(winnerMovieId ? { winnerMovieId } : {}),
      });
      const data = await res.json();
      if (res.ok) {
        const selectedMovie = winnerMovieId
          ? movies.find((m) => m.id === winnerMovieId) || null
          : null;
        setSaturdays((prev) =>
          prev.map((s) =>
            s.id === saturdayId
              ? {
                  ...s,
                  status: "FINISHED",
                  winnerMovieId: selectedMovie ? selectedMovie.id : s.winnerMovieId,
                  winnerMovie: selectedMovie ? selectedMovie : s.winnerMovie,
                }
              : s
          )
        );
        setDirectEventId(null);
        setDirectMovieId(null);
        toast(
          winnerMovieId
            ? "¡Película asignada directamente al sábado!"
            : "¡Votación cerrada y ganador anunciado con éxito!",
          "success"
        );
        router.refresh();
      } else {
        toast(data.error || "Error al cerrar votación", "error");
      }
    } catch {
      toast("Error al finalizar votación", "error");
    }
  };

  // Mark a confirmed Saturday as finished/ended so it stops showing on the home page
  const handleEndSaturday = async (saturdayId: string, title: string) => {
    if (
      !confirm(
        `¿Terminar el sábado "${title}"? Dejará de mostrarse en la página de inicio y se conservará en el historial.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/saturday/${saturdayId}/end`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSaturdays((prev) =>
          prev.map((s) =>
            s.id === saturdayId ? { ...s, status: "ENDED" as const } : s
          )
        );
        toast(`Sábado "${title}" terminado`, "success");
        router.refresh();
      } else {
        toast(data.error || "Error al terminar el sábado", "error");
      }
    } catch {
      toast("Error de conexión al terminar el sábado", "error");
    }
  };

  // Delete a Saturday event and its candidates/votes
  const handleDeleteSaturday = async (saturdayId: string, title: string) => {
    if (
      !confirm(
        `¿Estás seguro de que deseas eliminar permanentemente el sábado "${title}"? Se eliminarán también sus candidatas y votos. Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/saturday/${saturdayId}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSaturdays((prev) => prev.filter((s) => s.id !== saturdayId));
        if (directEventId === saturdayId) {
          setDirectEventId(null);
          setDirectMovieId(null);
        }
        toast(`Sábado "${title}" eliminado`, "info");
        router.refresh();
      } else {
        toast(data.error || "Error al eliminar sábado", "error");
      }
    } catch {
      toast("Error de conexión al eliminar sábado", "error");
    }
  };

  // Toggle the direct movie picker for an existing Saturday event
  const toggleDirectPicker = (saturdayId: string) => {
    setDirectEventId((prev) => (prev === saturdayId ? null : saturdayId));
    setDirectMovieId(null);
  };

  // Create new Saturday event (with voting or direct movie)
  const handleCreateSaturday = async (e: React.FormEvent) => {
    e.preventDefault();

    if (createMode === "DIRECT") {
      if (!newTitle || !newDirectMovieId) {
        toast("Completa el título y selecciona una película", "error");
        return;
      }

      try {
        setCreatingSaturday(true);
        const res = await fetch("/api/saturday/direct", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: newTitle,
            movieId: newDirectMovieId,
            notes: newNotes,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          toast(data.error || "Error al programar película directa", "error");
          return;
        }

        toast("¡Película programada para el sábado y usuarios notificados!", "success");
        setNewTitle("");
        setNewDirectMovieId(null);
        setNewNotes("");
        router.refresh();
      } catch {
        toast("Error de conexión al programar película directa", "error");
      } finally {
        setCreatingSaturday(false);
      }
      return;
    }

    if (!newTitle) {
      toast("Por favor completa el título del evento", "error");
      return;
    }

    try {
      setCreatingSaturday(true);
      const res = await fetch("/api/saturday", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          notes: newNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Error al crear sábado", "error");
        return;
      }

      toast("¡Sábado de Películas creado y usuarios notificados!", "success");
      setNewTitle("");
      setNewNotes("");
      router.refresh();
    } catch {
      toast("Error de conexión al crear sábado", "error");
    } finally {
      setCreatingSaturday(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Admin Title */}
      <div className="border-b border-white/[0.07] pb-6">
        <h1 className="text-3xl font-black tracking-[-0.025em] text-white sm:text-4xl">
          Administración de Psikos
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
          Gestión de catálogo, moderación de opiniones, organización de sábados y usuarios.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 overflow-x-auto border-b border-white/[0.07]">
        {(
          [
            ["MOVIES", `Películas (${movies.length})`],
            ["SATURDAYS", `Sábados (${saturdays.length})`],
            ["REVIEWS", `Moderación (${reviews.length})`],
            ["USERS", `Usuarios (${users.length})`],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`whitespace-nowrap border-b-2 pb-3 pt-1 text-[11px] font-bold uppercase tracking-[0.14em] transition-colors ${
              activeTab === tab
                ? "border-indigo-400 text-white"
                : "border-transparent text-psiko-muted hover:text-slate-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 2: MOVIES MANAGEMENT */}
      {activeTab === "MOVIES" && (
        <div className="overflow-hidden rounded-3xl border border-white/[0.07]">
          <div className="flex items-center justify-between border-b border-white/[0.06] p-4 sm:p-6">
            <h3 className="text-base font-bold text-white">Catálogo de Películas ({movies.length})</h3>
            <Link
              href="/admin/movies/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-amber-50 px-4 text-[10.5px] font-bold uppercase tracking-[0.12em] text-psiko-darker transition-colors hover:bg-white"
            >
              <Plus className="w-3.5 h-3.5" /> Agregar película
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="border-b border-white/[0.06] bg-white/[0.02] font-semibold uppercase tracking-wider text-psiko-muted">
                <tr>
                  <th className="p-4">Película</th>
                  <th className="p-4">Director</th>
                  <th className="p-4">Año</th>
                  <th className="p-4">Calificación</th>
                  <th className="p-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {pagedMovies.map((m) => (
                  <tr key={m.id} className="transition-colors hover:bg-white/[0.03]">
                    <td className="p-4 flex items-center gap-3">
                      <Image
                        src={m.poster}
                        alt=""
                        width={40}
                        height={56}
                        sizes="40px"
                        className="w-10 h-14 object-cover rounded-lg shrink-0 ring-1 ring-white/10"
                      />
                      <div>
                        <Link
                          href={`/movies/${m.id}`}
                          className="font-bold text-white hover:text-indigo-300"
                        >
                          {m.title}
                        </Link>
                        <p className="text-[10px] text-psiko-muted">{m.genres.map((g) => g.name).join(", ")}</p>
                      </div>
                    </td>
                    <td className="p-4">{m.director}</td>
                    <td className="p-4 text-slate-400">{m.year}</td>
                    <td className="p-4 font-bold text-amber-300/90">
                      {m.averageRating > 0 ? m.averageRating.toFixed(1) : "—"}{" "}
                      <span className="font-medium text-psiko-muted">({m.ratingCount})</span>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <Link
                        href={`/admin/movies/${m.id}/edit`}
                        className="inline-block rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.05] hover:text-indigo-300"
                        title="Editar película"
                      >
                        <Edit className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => handleDeleteMovie(m.id, m.title)}
                        className="inline-block rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400"
                        title="Eliminar película"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {moviesTotalPages > 1 && (
            <nav
              aria-label="Paginación del catálogo"
              className="flex flex-wrap items-center justify-center gap-1.5 border-t border-white/[0.06] p-4"
            >
              {Array.from({ length: moviesTotalPages }, (_, i) => i + 1).map(
                (n) => (
                  <button
                    key={n}
                    onClick={() => setMoviesPage(n)}
                    aria-current={currentMoviesPage === n ? "page" : undefined}
                    className={`h-8 min-w-8 rounded-lg border px-2 text-[11px] font-bold tabular-nums transition-colors ${
                      currentMoviesPage === n
                        ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-200"
                        : "border-white/[0.08] text-psiko-muted hover:border-white/20 hover:text-white"
                    }`}
                  >
                    {n}
                  </button>
                )
              )}
            </nav>
          )}
        </div>
      )}

      {/* TAB 3: SATURDAY EVENTS MANAGEMENT */}
      {activeTab === "SATURDAYS" && (
        <div className="space-y-8">
          {/* Create new Saturday Event */}
          <form
            onSubmit={handleCreateSaturday}
            className="space-y-5 rounded-3xl border border-white/[0.07] p-6"
          >
            <div className="space-y-1">
              <h3 className="flex items-center gap-2 text-base font-bold text-white">
                <Calendar className="h-4 w-4 text-indigo-400" />
                {createMode === "DIRECT"
                  ? "Programar Película Directa para el Sábado"
                  : "Crear Nueva Convocatoria de Sábado"}
              </h3>
              <p className="text-xs leading-relaxed text-psiko-muted">
                {createMode === "DIRECT"
                  ? "Elige una película del catálogo y quedará confirmada sin abrir votación. La fecha se guardará automáticamente como el día de hoy."
                  : "Abre una votación para que los miembros propongan candidatas y voten. No hay límite de tiempo: permanece abierta hasta que la cierres, y ese día se guardará como la fecha del sábado."}
              </p>
            </div>

            {/* Mode selector */}
            <div className="inline-flex flex-wrap gap-1 rounded-xl border border-white/[0.08] p-1">
              <button
                type="button"
                onClick={() => setCreateMode("VOTING")}
                className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                  createMode === "VOTING"
                    ? "bg-white/[0.1] text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Vote className="w-3.5 h-3.5" /> Con votación
              </button>
              <button
                type="button"
                onClick={() => setCreateMode("DIRECT")}
                className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                  createMode === "DIRECT"
                    ? "bg-white/[0.1] text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Film className="w-3.5 h-3.5" /> Película directa (sin votación)
              </button>
            </div>

            {createMode === "DIRECT" &&
              saturdays.some((s) => s.status === "VOTING" || s.status === "SCHEDULED") && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <p>
                    Hay una convocatoria activa. Si quieres reemplazarla por una película directa,
                    usa el botón <strong>&quot;Elegir película directamente&quot;</strong> en ese evento
                    o elimínalo primero.
                  </p>
                </div>
              )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Título del Evento</label>
              <input
                type="text"
                placeholder="ej. Sábado de Películas #43"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
                className="w-full rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-xs text-white focus:border-indigo-400/50 focus:outline-none"
              />
            </div>

            {createMode === "DIRECT" && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300">
                  Película que se verá el sábado <span className="text-rose-400">*</span>
                </label>
                <MoviePicker
                  movies={movies}
                  selectedMovieId={newDirectMovieId}
                  onSelect={setNewDirectMovieId}
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Notas / Mensaje para el grupo</label>
              <input
                type="text"
                placeholder="ej. Esta semana toca maratón de ciencia ficción clásica..."
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                className="w-full rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-xs text-white focus:border-indigo-400/50 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={creatingSaturday || (createMode === "DIRECT" && !newDirectMovieId)}
              className="rounded-[10px] bg-amber-50 px-5 py-2.5 text-xs font-bold text-psiko-darker shadow-lg shadow-black/30 transition-colors hover:bg-white disabled:opacity-50"
            >
              {creatingSaturday
                ? "Creando..."
                : createMode === "DIRECT"
                ? "Programar Película Directa y Notificar"
                : "Crear Convocatoria y Notificar"}
            </button>
          </form>

          {/* List of Saturday events */}
          <div className="space-y-4 rounded-3xl border border-white/[0.07] p-6">
            <h3 className="text-base font-bold text-white">
              Eventos de Sábado Registrados ({saturdays.length})
            </h3>

            {saturdays.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">
                No hay sábados registrados todavía.
              </p>
            ) : (
              <div className="space-y-3">
                {saturdays.map((s) => {
                  const isDirectSelection =
                    (s.status === "FINISHED" || s.status === "ENDED") &&
                    s.candidates.length === 0 &&
                    !!s.winnerMovieId;
                  const isPickerOpen = directEventId === s.id;

                  return (
                    <div
                      key={s.id}
                      className="space-y-4 border-b border-white/[0.05] pb-5 last:border-0 last:pb-0"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-white text-sm">{s.title}</span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                s.status === "VOTING"
                                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                  : s.status === "FINISHED"
                                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                  : s.status === "ENDED"
                                  ? "bg-slate-500/20 text-slate-300 border border-slate-500/30"
                                  : "bg-sky-500/20 text-sky-300 border border-sky-500/30"
                              }`}
                            >
                              {s.status === "VOTING"
                                ? "VOTACIÓN"
                                : s.status === "FINISHED"
                                ? "PELÍCULA CONFIRMADA"
                                : s.status === "ENDED"
                                ? "TERMINADO"
                                : "PROGRAMADO"}
                            </span>
                            {isDirectSelection && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                                Película directa
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            {s.status === "FINISHED"
                              ? `Fecha: ${formatDate(s.date)}`
                              : s.status === "ENDED"
                              ? `Fecha de cierre: ${formatDate(s.date)}`
                              : "La fecha se guardará al cerrar el sábado"}{" "}
                            · Candidatas: {s.candidates.length} · Votos: {s.totalVotes}
                          </p>
                          {s.winnerMovie && (
                            <p className="mt-1 text-xs font-semibold text-slate-300">
                              <span className="text-psiko-muted">
                                {isDirectSelection ? "Película:" : "Ganador:"}
                              </span>{" "}
                              {s.winnerMovie.title}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {s.status === "VOTING" && (
                            <button
                              onClick={() => handleFinishSaturday(s.id)}
                              className="flex items-center gap-1.5 rounded-[10px] bg-amber-50 px-4 py-2 text-xs font-bold text-psiko-darker transition-colors hover:bg-white"
                            >
                              Cerrar Votación y Confirmar Ganador
                            </button>
                          )}

                          {(s.status === "VOTING" || s.status === "SCHEDULED") && (
                            <button
                              onClick={() => toggleDirectPicker(s.id)}
                              className={`flex items-center gap-1.5 rounded-[10px] border px-4 py-2 text-xs font-bold transition-colors ${
                                isPickerOpen
                                  ? "border-indigo-400/40 bg-indigo-500/10 text-indigo-200"
                                  : "border-white/[0.1] text-slate-200 hover:border-white/25 hover:text-white"
                              }`}
                            >
                              <Film className="w-3.5 h-3.5" />
                              {isPickerOpen ? "Cancelar selección" : "Elegir película directamente"}
                            </button>
                          )}

                          {s.status === "FINISHED" && (
                            <button
                              onClick={() => handleEndSaturday(s.id, s.title)}
                              className="flex items-center gap-1.5 rounded-[10px] border border-white/[0.1] px-4 py-2 text-xs font-bold text-slate-100 transition-colors hover:border-white/25 hover:bg-white/[0.03]"
                              title="Dejar de mostrar la película en el inicio y conservarla en el historial"
                            >
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                              Terminar sábado
                            </button>
                          )}

                          <button
                            onClick={() => handleDeleteSaturday(s.id, s.title)}
                            className="rounded-xl border border-white/[0.08] p-2 text-psiko-muted transition-colors hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-400"
                            title="Eliminar sábado"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {isPickerOpen && (
                        <div className="space-y-3 border-t border-white/[0.06] pt-4">
                          <p className="text-xs text-slate-300">
                            Selecciona la película que se verá este sábado. Se guardará como película
                            confirmada sin esperar el resultado de la votación.
                          </p>
                          <MoviePicker
                            movies={movies}
                            selectedMovieId={directMovieId}
                            onSelect={setDirectMovieId}
                          />
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setDirectEventId(null);
                                setDirectMovieId(null);
                              }}
                              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              disabled={!directMovieId}
                              onClick={() =>
                                directMovieId && handleFinishSaturday(s.id, directMovieId)
                              }
                              className="rounded-[10px] bg-amber-50 px-5 py-2.5 text-xs font-bold text-psiko-darker shadow-lg shadow-black/30 transition-colors hover:bg-white disabled:opacity-50"
                            >
                              Asignar película y confirmar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: REVIEWS MODERATION */}
      {activeTab === "REVIEWS" && (
        <div className="space-y-4 rounded-3xl border border-white/[0.07] p-6">
          <h3 className="text-base font-bold text-white">Moderación de Opiniones ({reviews.length})</h3>
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="flex items-start justify-between gap-4 border-b border-white/[0.05] pb-4 last:border-0 last:pb-0"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-white">{rev.user.name}</span>
                    <span className="text-psiko-muted">@{rev.user.username}</span>
                    <span className="text-psiko-muted">sobre</span>
                    <span className="font-semibold text-indigo-400">{rev.movieTitle}</span>
                    {rev.hasSpoiler && (
                      <span className="text-[10px] bg-rose-500/20 text-rose-300 px-1.5 py-0.2 rounded font-bold">
                        Spoiler
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{rev.content}</p>
                </div>

                <button
                  onClick={() => handleDeleteReview(rev.id)}
                  className="shrink-0 rounded-lg p-2 text-psiko-muted transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                  title="Eliminar comentario"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: USERS MANAGEMENT */}
      {activeTab === "USERS" && (
        <div className="overflow-hidden rounded-3xl border border-white/[0.07]">
          <div className="border-b border-white/[0.06] p-4 sm:p-6">
            <h3 className="text-base font-bold text-white">Usuarios del Club ({users.length})</h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="border-b border-white/[0.06] bg-white/[0.02] font-semibold uppercase tracking-wider text-psiko-muted">
                <tr>
                  <th className="p-4">Usuario</th>
                  <th className="p-4">Rol</th>
                  <th className="p-4">Estado</th>
                  <th className="p-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {users.map((u) => (
                  <tr key={u.id} className="transition-colors hover:bg-white/[0.03]">
                    <td className="p-4 flex items-center gap-3">
                      <UserAvatar
                        src={u.avatar}
                        name={u.name}
                        size="sm"
                        className="shrink-0 border border-white/10"
                      />
                      <div>
                        <span className="font-bold text-white">{u.name}</span>
                        <p className="text-[10px] text-psiko-muted">@{u.username}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      {u.role === "ADMIN" ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                          <Shield className="w-3 h-3 text-indigo-400" />
                          Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
                          Usuario
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      {u.isBlocked ? (
                        <span className="text-rose-400 font-bold">Bloqueado</span>
                      ) : (
                        <span className="text-emerald-400 font-bold">Activo</span>
                      )}
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => handleToggleRole(u.id, u.role)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors border ${
                          u.role === "ADMIN"
                            ? "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700"
                            : "bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border-indigo-500/30"
                        }`}
                        title={u.role === "ADMIN" ? "Cambiar a Usuario normal" : "Ascender a Administrador"}
                      >
                        {u.role === "ADMIN" ? "Quitar Admin" : "Hacer Admin"}
                      </button>
                      <button
                        onClick={() => handleToggleBlock(u.id, u.isBlocked)}
                        className={`p-1.5 rounded-lg inline-block ${
                          u.isBlocked
                            ? "text-emerald-400 hover:bg-emerald-500/10"
                            : "text-rose-400 hover:bg-rose-500/10"
                        }`}
                        title={u.isBlocked ? "Desbloquear" : "Bloquear"}
                      >
                        {u.isBlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
