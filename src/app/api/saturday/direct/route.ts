import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { directSaturdayEventSchema } from "@/lib/validations";

export async function POST(req: Request) {
  try {
    const adminUser = await getSessionUser();
    if (!adminUser) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    if (adminUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Solo administradores pueden programar una película directamente" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = directSaturdayEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Datos incompletos" },
        { status: 400 }
      );
    }

    const { title, date, movieId, notes } = parsed.data;

    const eventDate = new Date(date);
    if (isNaN(eventDate.getTime())) {
      return NextResponse.json({ error: "Fecha inválida" }, { status: 400 });
    }

    const movie = await prisma.movie.findUnique({ where: { id: movieId } });
    if (!movie) {
      return NextResponse.json({ error: "Película no encontrada" }, { status: 404 });
    }

    // Direct event: already finished with the chosen movie, no voting needed
    const event = await prisma.saturdayEvent.create({
      data: {
        title,
        date: eventDate,
        votingDeadline: eventDate,
        status: "FINISHED",
        winnerMovieId: movie.id,
        notes: notes || "",
      },
      include: {
        winnerMovie: true,
      },
    });

    const users = await prisma.user.findMany({ select: { id: true } });
    if (users.length > 0) {
      await prisma.notification.createMany({
        data: users.map((u) => ({
          userId: u.id,
          title: "🎬 Película confirmada para el sábado",
          message: `Se eligió directamente "${movie.title}" para "${title}". ¡Prepara las palomitas! 🍿`,
          type: "WINNER",
          link: "/saturday",
        })),
      });
    }

    return NextResponse.json({ success: true, event }, { status: 201 });
  } catch (error) {
    console.error("Create direct saturday event error:", error);
    return NextResponse.json(
      { error: "Error al programar película directa para el sábado" },
      { status: 500 }
    );
  }
}
