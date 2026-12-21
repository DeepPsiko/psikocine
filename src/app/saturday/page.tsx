import React from "react";
import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth";
import { getCurrentSaturdayEvent } from "@/lib/saturday";
import SaturdayClient from "./SaturdayClient";

export const metadata: Metadata = {
  title: "Sábado de Películas — Psikos",
  description:
    "Votación comunitaria y cartelera para el próximo Sábado de Películas del grupo Psikos.",
};

export const revalidate = 0;

export default async function SaturdayPage() {
  const currentUser = await getSessionUser();
  const event = await getCurrentSaturdayEvent(currentUser?.id ?? null);

  return <SaturdayClient initialEvent={event} currentUser={currentUser} />;
}
