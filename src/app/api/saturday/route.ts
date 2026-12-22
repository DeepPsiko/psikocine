import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getCurrentSaturdayEvent } from "@/lib/saturday";
import { NO_STORE_HEADERS } from "@/lib/cache";
import { saturdayEventSchema } from "@/lib/validations";

export async function GET() {
  try {
    const currentUser = await getSessionUser();
    const event = await getCurrentSaturdayEvent(currentUser?.id ?? null);

    return NextResponse.json({ event }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error("Get saturday event error:", error);
    return NextResponse.json({ error: "Error al obtener evento de sábado" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Inicia sesión para crear eventos" }, { status: 401 });
    }
    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Solo administradores pueden crear convocatorias de sábado" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = saturdayEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Datos incompletos" },
        { status: 400 }
      );
    }

    const { title, notes } = parsed.data;
    const now = new Date();

    const event = await prisma.saturdayEvent.create({
      data: {
        title,
        // Provisional: overwritten with the closing date when the admin finishes the voting
        date: now,
        votingDeadline: now,
        status: "VOTING",
        notes: notes || "",
      },
    });

    // Notify users that voting started
    const users = await prisma.user.findMany({ select: { id: true } });
    if (users.length > 0) {
      await prisma.notification.createMany({
        data: users.map((u) => ({
          userId: u.id,
          title: "¡Votación del sábado abierta!",
          message: `Ya comenzó la votación para "${title}". ¡Propón tu candidata o vota ahora!`,
          type: "VOTE",
          link: "/saturday",
        })),
      });
    }

    revalidateTag("saturday-events");

    return NextResponse.json({ success: true, event }, { status: 201 });
  } catch (error) {
    console.error("Create saturday event error:", error);
    return NextResponse.json({ error: "Error al crear evento" }, { status: 500 });
  }
}
