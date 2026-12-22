import { prisma } from "@/lib/prisma";

const DATA_URI_PATTERN = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/;
const CACHE_TTL_MS = 5 * 60 * 1000;
const IMAGE_HEADERS = {
  "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=3600",
};

interface CachedImage {
  bytes: Uint8Array;
  mime: string;
  expiresAt: number;
}

interface MovieImageCache {
  images: Map<string, CachedImage>;
  postersPromise: Promise<void> | null;
  postersLoadedAt: number;
}

const globalForMovieImages = globalThis as unknown as {
  __psikosMovieImageCache?: MovieImageCache;
};

const cache: MovieImageCache =
  globalForMovieImages.__psikosMovieImageCache ??
  (globalForMovieImages.__psikosMovieImageCache = {
    images: new Map(),
    postersPromise: null,
    postersLoadedAt: 0,
  });

function parseDataUri(value: string): { bytes: Uint8Array; mime: string } | null {
  const match = DATA_URI_PATTERN.exec(value);
  if (!match) return null;

  const mime = match[1] || "application/octet-stream";
  const isBase64 = Boolean(match[2]);
  const payload = match[3];
  const bytes = isBase64
    ? Buffer.from(payload, "base64")
    : Buffer.from(decodeURIComponent(payload), "utf-8");

  return { bytes: new Uint8Array(bytes), mime };
}

function imageResponse(image: { bytes: Uint8Array; mime: string }) {
  return new Response(image.bytes as unknown as BodyInit, {
    headers: {
      "Content-Type": image.mime,
      ...IMAGE_HEADERS,
    },
  });
}

function getCached(key: string): CachedImage | null {
  const entry = cache.images.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cache.images.delete(key);
    return null;
  }
  return entry;
}

function setCached(key: string, image: { bytes: Uint8Array; mime: string }) {
  cache.images.set(key, {
    ...image,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

function loadAllPosters(): Promise<void> {
  if (Date.now() - cache.postersLoadedAt < CACHE_TTL_MS) {
    return Promise.resolve();
  }

  if (!cache.postersPromise) {
    cache.postersPromise = (async () => {
      const movies = await prisma.movie.findMany({
        where: { poster: { startsWith: "data:" } },
        select: { id: true, poster: true },
      });

      for (const key of Array.from(cache.images.keys())) {
        if (key.startsWith("poster:")) cache.images.delete(key);
      }

      for (const movie of movies) {
        if (!movie.poster) continue;
        const parsed = parseDataUri(movie.poster);
        if (parsed) setCached(`poster:${movie.id}`, parsed);
      }

      cache.postersLoadedAt = Date.now();
    })()
      .catch(() => {
        // Fall back to individual lookups if the batch preload fails.
      })
      .finally(() => {
        cache.postersPromise = null;
      });
  }

  return cache.postersPromise;
}

export function invalidateMovieImageCache(movieId?: string) {
  if (movieId) {
    cache.images.delete(`poster:${movieId}`);
    cache.images.delete(`backdrop:${movieId}`);
    return;
  }
  cache.images.clear();
  cache.postersLoadedAt = 0;
}

export async function serveMovieImage(
  req: Request,
  movieId: string,
  field: "poster" | "backdrop"
) {
  const cacheKey = `${field}:${movieId}`;

  if (field === "poster") {
    const cached = getCached(cacheKey);
    if (cached) return imageResponse(cached);

    await loadAllPosters();

    const preloaded = getCached(cacheKey);
    if (preloaded) return imageResponse(preloaded);
  } else {
    const cached = getCached(cacheKey);
    if (cached) return imageResponse(cached);
  }

  const value =
    field === "poster"
      ? (
          await prisma.movie.findUnique({
            where: { id: movieId },
            select: { poster: true },
          })
        )?.poster
      : (
          await prisma.movie.findUnique({
            where: { id: movieId },
            select: { backdrop: true },
          })
        )?.backdrop;

  if (!value) {
    return new Response(null, { status: 404 });
  }

  if (!value.startsWith("data:")) {
    return new Response(null, {
      status: 307,
      headers: {
        Location: new URL(value, req.url).toString(),
        ...IMAGE_HEADERS,
      },
    });
  }

  const parsed = parseDataUri(value);
  if (!parsed) {
    return new Response(null, { status: 404 });
  }

  setCached(cacheKey, parsed);
  return imageResponse(parsed);
}
