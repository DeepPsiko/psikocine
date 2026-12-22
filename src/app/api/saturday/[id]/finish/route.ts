import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Solo administradores pueden cerrar o asignar películas del sábado" },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    let selectedWinnerId = body.winnerMovieId;

    const event = await prisma.saturdayEvent.findUnique({
      where: { id: params.id },
      select: {
        notes: true,
        candidates: {
          select: {
            movieId: true,
            _count: { select: { votes: true } },
          },
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
    }

    if (selectedWinnerId) {
      const winnerMovie = await prisma.movie.findUnique({
        where: { id: selectedWinnerId },
        select: { id: true },
      });
      if (!winnerMovie) {
        return NextResponse.json({ error: "Película no encontrada" }, { status: 404 });
      }
    }

    // If no winnerMovieId was manually provided, calculate candidate with most votes
    if (!selectedWinnerId && event.candidates.length > 0) {
      const sorted = [...event.candidates].sort(
        (a, b) => b._count.votes - a._count.votes
      );
      selectedWinnerId = sorted[0].movieId;
    }

    // The day the Saturday is closed is saved as its date
    const closedAt = new Date();
    const updated = await prisma.saturdayEvent.update({
      where: { id: params.id },
      data: {
        status: "FINISHED",
        winnerMovieId: selectedWinnerId || null,
        date: closedAt,
        votingDeadline: closedAt,
        notes: body.notes !== undefined ? body.notes : event.notes,
      },
      include: {
        winnerMovie: true,
      },
    });

    // Notify all users about the winner
    if (updated.winnerMovie) {
      const winnerTitle = updated.winnerMovie.title;
      const users = await prisma.user.findMany({ select: { id: true } });
      if (users.length > 0) {
        await prisma.notification.createMany({
          data: users.map((u) => ({
            userId: u.id,
            title: "🏆 ¡Tenemos película para el sábado!",
            message: `Se confirmó la película para el sábado: "${winnerTitle}". ¡Prepara las palomitas! 🍿`,
            type: "WINNER",
            link: "/saturday",
          })),
        });
      }
    }

    revalidateTag("saturday-events");

    return NextResponse.json({ success: true, event: updated });
  } catch (error) {
    console.error("Finish saturday error:", error);
    return NextResponse.json({ error: "Error al cerrar votación" }, { status: 500 });
  }
}
