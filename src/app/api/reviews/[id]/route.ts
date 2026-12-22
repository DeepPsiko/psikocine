import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { reviewSchema } from "@/lib/validations";

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const review = await prisma.review.findUnique({
      where: { id: params.id },
      select: { userId: true, movieId: true },
    });

    if (!review) {
      return NextResponse.json({ error: "Opinión no encontrada" }, { status: 404 });
    }

    if (review.userId !== user.id) {
      return NextResponse.json({ error: "No puedes editar esta opinión" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const [updated, userRating] = await Promise.all([
      prisma.review.update({
        where: { id: params.id },
        data: {
          content: parsed.data.content,
          hasSpoiler: parsed.data.hasSpoiler,
        },
        select: {
          id: true,
          content: true,
          hasSpoiler: true,
          isHidden: true,
          userId: true,
          movieId: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              avatar: true,
              role: true,
            },
          },
          _count: { select: { likes: true } },
          likes: {
            where: { userId: user.id },
            select: { id: true },
          },
          replies: {
            select: {
              id: true,
              content: true,
              userId: true,
              reviewId: true,
              createdAt: true,
              user: { select: { id: true, name: true, username: true, avatar: true } },
            },
          },
        },
      }),
      prisma.rating.findUnique({
        where: {
          userId_movieId: {
            userId: user.id,
            movieId: review.movieId,
          },
        },
        select: { value: true },
      }),
    ]);

    revalidateTag("reviews");

    return NextResponse.json({
      success: true,
      review: {
        id: updated.id,
        content: updated.content,
        hasSpoiler: updated.hasSpoiler,
        isHidden: updated.isHidden,
        userId: updated.userId,
        movieId: updated.movieId,
        createdAt: updated.createdAt.toISOString(),
        user: updated.user,
        userRating: userRating?.value || null,
        likesCount: updated._count.likes,
        hasLiked: updated.likes.length > 0,
        replies: updated.replies.map((r) => ({
          id: r.id,
          content: r.content,
          userId: r.userId,
          reviewId: r.reviewId,
          createdAt: r.createdAt.toISOString(),
          user: r.user,
        })),
      },
    });
  } catch (error) {
    console.error("Update review error:", error);
    return NextResponse.json({ error: "Error al actualizar opinión" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const review = await prisma.review.findUnique({
      where: { id: params.id },
      select: { userId: true },
    });

    if (!review) {
      return NextResponse.json({ error: "Opinión no encontrada" }, { status: 404 });
    }

    if (review.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "No tienes permiso para eliminar esta opinión" }, { status: 403 });
    }

    await prisma.review.delete({
      where: { id: params.id },
    });

    revalidateTag("reviews");
    revalidateTag("home-users");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete review error:", error);
    return NextResponse.json({ error: "Error al eliminar opinión" }, { status: 500 });
  }
}
