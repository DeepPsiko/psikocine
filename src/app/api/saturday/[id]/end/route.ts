import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function POST(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const adminUser = await getSessionUser();
    if (!adminUser) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    if (adminUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Solo administradores pueden terminar un sábado" },
        { status: 403 }
      );
    }

    const event = await prisma.saturdayEvent.findUnique({
      where: { id: params.id },
      select: { id: true, status: true },
    });

    if (!event) {
      return NextResponse.json(
        { error: "Evento de sábado no encontrado" },
        { status: 404 }
      );
    }

    if (event.status === "VOTING" || event.status === "SCHEDULED") {
      return NextResponse.json(
        { error: "Primero debes cerrar la votación o asignar una película" },
        { status: 400 }
      );
    }

    const updated = await prisma.saturdayEvent.update({
      where: { id: params.id },
      data: { status: "ENDED" },
    });

    revalidateTag("saturday-events");

    return NextResponse.json({ success: true, event: updated });
  } catch (error) {
    console.error("End saturday error:", error);
    return NextResponse.json(
      { error: "Error al terminar el sábado" },
      { status: 500 }
    );
  }
}
