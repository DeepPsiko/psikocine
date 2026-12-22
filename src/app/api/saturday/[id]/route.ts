import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const adminUser = await getSessionUser();
    if (!adminUser) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    if (adminUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Solo administradores pueden eliminar sábados" },
        { status: 403 }
      );
    }

    const event = await prisma.saturdayEvent.findUnique({
      where: { id: params.id },
      select: { id: true },
    });

    if (!event) {
      return NextResponse.json({ error: "Evento de sábado no encontrado" }, { status: 404 });
    }

    // Candidates and votes are removed automatically via onDelete: Cascade
    await prisma.saturdayEvent.delete({
      where: { id: params.id },
    });

    revalidateTag("saturday-events");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete saturday event error:", error);
    return NextResponse.json({ error: "Error al eliminar el sábado" }, { status: 500 });
  }
}
