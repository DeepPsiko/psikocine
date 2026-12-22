import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getMoviesList } from "@/lib/movie-list";
import { NO_STORE_HEADERS } from "@/lib/cache";
import { storeImageAsset } from "@/lib/blob-storage";
import { movieSchema } from "@/lib/validations";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") || "";
    const genre = searchParams.get("genre") || "";
    const yearFrom = searchParams.get("yearFrom")
      ? parseInt(searchParams.get("yearFrom")!)
      : undefined;
    const yearTo = searchParams.get("yearTo")
      ? parseInt(searchParams.get("yearTo")!)
      : undefined;
    const minRating = searchParams.get("minRating")
      ? parseFloat(searchParams.get("minRating")!)
      : undefined;
    const sort = searchParams.get("sort") || "newly_added";

    const movies = await getMoviesList({
      q,
      genre,
      yearFrom,
      yearTo,
      minRating,
      sort,
    });

    return NextResponse.json({ movies }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error("Get movies error:", error);
    return NextResponse.json(
      { error: "Error al obtener películas" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Inicia sesión para agregar una película." }, { status: 401 });
    }

    const body = await req.json();
    const parsed = movieSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Datos incompletos" },
        { status: 400 }
      );
    }

    const { genres, ...movieData } = parsed.data;
    const assetBase = randomUUID();

    // Persist uploaded images in Blob storage and keep only their URLs in DB.
    const [poster, backdrop] = await Promise.all([
      storeImageAsset(movieData.poster, `movies/${assetBase}/poster`),
      storeImageAsset(movieData.backdrop ?? null, `movies/${assetBase}/backdrop`),
    ]);
    if (!poster) {
      return NextResponse.json(
        { error: "El póster es obligatorio" },
        { status: 400 }
      );
    }

    // Connect or create genres
    const genreConnections = [];
    for (const gName of genres) {
      let genreRecord = await prisma.genre.findFirst({
        where: { name: { equals: gName } },
      });
      if (!genreRecord) {
        const slug = gName.toLowerCase().replace(/[^a-z0-9]/g, "-");
        genreRecord = await prisma.genre.create({
          data: { name: gName, slug },
        });
      }
      genreConnections.push({ genre: { connect: { id: genreRecord.id } } });
    }

    const movie = await prisma.movie.create({
      data: {
        ...movieData,
        poster,
        backdrop,
        genres: {
          create: genreConnections,
        },
      },
      include: {
        genres: { include: { genre: true } },
      },
    });

    revalidateTag("movie-catalog");

    return NextResponse.json({ success: true, movie }, { status: 201 });
  } catch (error) {
    console.error("Create movie error:", error);
    return NextResponse.json({ error: "Error al agregar película" }, { status: 500 });
  }
}
