import { Prisma } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { SaturdayEventItem } from "@/types";

const GENRE_SELECT = {
  select: { genre: { select: { id: true, name: true, slug: true } } },
} as const;

const RATINGS_VALUES_SELECT = { select: { value: true } } as const;

export const SATURDAY_EVENT_SELECT = Prisma.validator<Prisma.SaturdayEventSelect>()({
  id: true,
  title: true,
  date: true,
  votingDeadline: true,
  status: true,
  winnerMovieId: true,
  notes: true,
  winnerMovie: {
    select: {
      id: true,
      title: true,
      originalTitle: true,
      year: true,
      description: true,
      poster: true,
      backdrop: true,
      duration: true,
      director: true,
      cast: true,
      country: true,
      trailerUrl: true,
      createdAt: true,
      genres: GENRE_SELECT,
      ratings: RATINGS_VALUES_SELECT,
    },
  },
  candidates: {
    select: {
      id: true,
      saturdayId: true,
      movieId: true,
      proposedById: true,
      movie: {
        select: {
          id: true,
          title: true,
          year: true,
          poster: true,
          backdrop: true,
          director: true,
          duration: true,
          genres: GENRE_SELECT,
          ratings: RATINGS_VALUES_SELECT,
        },
      },
      proposedBy: {
        select: { id: true, name: true, username: true, avatar: true },
      },
      _count: { select: { votes: true } },
    },
  },
  _count: { select: { votes: true } },
});

export type RawSaturdayEvent = Prisma.SaturdayEventGetPayload<{
  select: typeof SATURDAY_EVENT_SELECT;
}>;

function averageRating(ratings: { value: number }[]) {
  if (ratings.length === 0) return 0;
  const total = ratings.reduce((acc, curr) => acc + curr.value, 0);
  return Number((total / ratings.length).toFixed(1));
}

export function formatSaturdayEvent(
  raw: RawSaturdayEvent,
  userVotedCandidateId: string | null = null
): SaturdayEventItem {
  const totalVotes = raw._count.votes;

  const sortedCandidates = [...raw.candidates].sort(
    (a, b) => b._count.votes - a._count.votes
  );

  return {
    id: raw.id,
    title: raw.title,
    date: raw.date.toISOString(),
    votingDeadline: raw.votingDeadline.toISOString(),
    status: raw.status as SaturdayEventItem["status"],
    winnerMovieId: raw.winnerMovieId,
    winnerMovie: raw.winnerMovie
      ? {
          id: raw.winnerMovie.id,
          title: raw.winnerMovie.title,
          originalTitle: raw.winnerMovie.originalTitle,
          year: raw.winnerMovie.year,
          description: raw.winnerMovie.description,
          poster: raw.winnerMovie.poster,
          backdrop: raw.winnerMovie.backdrop,
          duration: raw.winnerMovie.duration,
          director: raw.winnerMovie.director,
          cast: raw.winnerMovie.cast,
          country: raw.winnerMovie.country,
          trailerUrl: raw.winnerMovie.trailerUrl,
          createdAt: raw.winnerMovie.createdAt.toISOString(),
          genres: raw.winnerMovie.genres.map((g) => ({
            id: g.genre.id,
            name: g.genre.name,
            slug: g.genre.slug,
          })),
          averageRating: averageRating(raw.winnerMovie.ratings),
          ratingCount: raw.winnerMovie.ratings.length,
        }
      : null,
    notes: raw.notes,
    totalVotes,
    userVotedCandidateId,
    candidates: sortedCandidates.map((c, index) => {
      const votesCount = c._count.votes;
      const percentage = totalVotes > 0 ? Math.round((votesCount / totalVotes) * 100) : 0;

      return {
        id: c.id,
        saturdayId: c.saturdayId,
        movieId: c.movieId,
        proposedById: c.proposedById,
        movie: {
          id: c.movie.id,
          title: c.movie.title,
          year: c.movie.year,
          poster: c.movie.poster,
          backdrop: c.movie.backdrop,
          director: c.movie.director,
          duration: c.movie.duration,
          genres: c.movie.genres.map((g) => ({
            genre: { id: g.genre.id, name: g.genre.name, slug: g.genre.slug },
          })),
          averageRating: averageRating(c.movie.ratings),
        },
        proposedBy: c.proposedBy,
        votesCount,
        percentage,
        rank: index + 1,
      };
    }),
  };
}

/**
 * Finds the active/scheduled Saturday event, or the latest FINISHED one.
 * Both queries run in parallel to avoid sequential round-trips when there is
 * no active event (the common case).
 */
async function loadCurrentSaturdayEvent(): Promise<RawSaturdayEvent | null> {
  const [active, latest] = await Promise.all([
    prisma.saturdayEvent.findFirst({
      where: { status: { in: ["VOTING", "SCHEDULED"] } },
      orderBy: { date: "asc" },
      select: SATURDAY_EVENT_SELECT,
    }),
    prisma.saturdayEvent.findFirst({
      orderBy: { date: "desc" },
      select: SATURDAY_EVENT_SELECT,
    }),
  ]);

  if (active) return active;
  if (latest && latest.status === "FINISHED") return latest;
  return null;
}

// Public event data (no per-user vote) is shared and revalidated on demand.
const getCachedCurrentSaturdayEvent = unstable_cache(
  async () => {
    const raw = await loadCurrentSaturdayEvent();
    return raw ? formatSaturdayEvent(raw, null) : null;
  },
  ["current-saturday-event"],
  {
    revalidate: 60,
    tags: ["saturday-events"],
  }
);

export async function getCurrentSaturdayEvent(
  currentUserId: string | null
): Promise<SaturdayEventItem | null> {
  const event = await getCachedCurrentSaturdayEvent();
  if (!event) return null;
  if (!currentUserId) return event;

  const vote = await prisma.saturdayVote.findUnique({
    where: {
      saturdayId_userId: {
        saturdayId: event.id,
        userId: currentUserId,
      },
    },
    select: { candidateId: true },
  });

  return {
    ...event,
    userVotedCandidateId: vote?.candidateId ?? null,
  };
}
