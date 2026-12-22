import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import UserAvatar from "@/components/UserAvatar";

export const metadata: Metadata = {
  title: "Comunidad de Psikos — Miembros",
  description: "Descubre los perfiles y gustos cinéfilos de todos los miembros del grupo Psikos.",
};

export const revalidate = 60;

export default async function UsersPage() {
  const [users, ratingStats, watchedStats] = await Promise.all([
    prisma.user.findMany({
      where: { isBlocked: false },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        username: true,
        avatar: true,
        bio: true,
        _count: { select: { reviews: true } },
      },
    }),
    prisma.rating.groupBy({
      by: ["userId"],
      _count: { _all: true },
      _sum: { value: true },
    }),
    prisma.watchlist.groupBy({
      by: ["userId"],
      where: { isWatched: true },
      _count: { _all: true },
    }),
  ]);

  const ratingStatsByUser = new Map(ratingStats.map((s) => [s.userId, s]));
  const watchedByUser = new Map(
    watchedStats.map((s) => [s.userId, s._count._all])
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="border-b border-white/[0.07] pb-6">
        <h1 className="text-3xl font-black tracking-[-0.025em] text-white sm:text-4xl">
          Comunidad de Psikos
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
          {users.length}{" "}
          {users.length === 1 ? "miembro activo" : "miembros activos"}{" "}
          compartiendo películas cada sábado.
        </p>
      </header>

      {/* Users Grid */}
      <div className="grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        {users.map((user) => {
          const stats = ratingStatsByUser.get(user.id);
          const ratingCount = stats?._count._all ?? 0;
          const totalRating = stats?._sum.value ?? 0;
          const avgRating = ratingCount > 0 ? (totalRating / ratingCount).toFixed(1) : "—";
          const watchedCount = watchedByUser.get(user.id) ?? 0;

          return (
            <Link
              key={user.id}
              href={`/users/${user.username}`}
              className="group flex flex-col justify-between border-b border-white/[0.06] py-5 transition-colors hover:border-white/[0.14]"
            >
              <div>
                <div className="flex items-center gap-4">
                  <UserAvatar
                    src={user.avatar}
                    name={user.name}
                    size="lg"
                    className="ring-1 ring-white/10 transition-all group-hover:ring-indigo-400/50"
                  />
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-white transition-colors group-hover:text-indigo-200">
                      {user.name}
                    </h3>
                    <p className="text-xs text-psiko-muted">@{user.username}</p>
                  </div>
                </div>

                {user.bio && (
                  <p className="mt-4 line-clamp-2 text-xs leading-relaxed text-slate-400">
                    {user.bio}
                  </p>
                )}
              </div>

              {/* Stats */}
              <div className="mt-5 grid grid-cols-4 gap-2 border-t border-white/[0.05] pt-4 text-xs">
                <div>
                  <p className="font-black tabular-nums text-white">{ratingCount}</p>
                  <p className="mt-0.5 text-[10px] text-psiko-muted">Votos</p>
                </div>
                <div>
                  <p className="font-black tabular-nums text-white">{watchedCount}</p>
                  <p className="mt-0.5 text-[10px] text-psiko-muted">Vistas</p>
                </div>
                <div>
                  <p className="font-black tabular-nums text-white">{user._count.reviews}</p>
                  <p className="mt-0.5 text-[10px] text-psiko-muted">Reseñas</p>
                </div>
                <div>
                  <p className="font-black tabular-nums text-slate-200">{avgRating}</p>
                  <p className="mt-0.5 text-[10px] text-psiko-muted">Promedio</p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
