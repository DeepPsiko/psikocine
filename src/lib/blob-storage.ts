import { createHash } from "node:crypto";
import { put } from "@vercel/blob";

const DATA_URI_PATTERN = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/;

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export function isDataUri(value: string | null | undefined): boolean {
  return typeof value === "string" && value.startsWith("data:");
}

/**
 * Persists a base64 data URI in Vercel Blob and returns its public URL.
 * Existing URLs (or empty values) are returned untouched so callers can pass
 * form values that were not replaced.
 */
export async function storeImageAsset(
  value: string | null | undefined,
  pathPrefix: string
): Promise<string | null> {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!trimmed.startsWith("data:")) return trimmed;

  const match = DATA_URI_PATTERN.exec(trimmed);
  if (!match) {
    throw new Error("Formato de imagen inválido");
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("Almacenamiento de imágenes no configurado");
  }

  const mime = (match[1] || "application/octet-stream").toLowerCase();
  const isBase64 = Boolean(match[2]);
  const payload = match[3];
  const bytes = isBase64
    ? Buffer.from(payload, "base64")
    : Buffer.from(decodeURIComponent(payload), "utf-8");

  if (bytes.length === 0) {
    throw new Error("La imagen está vacía");
  }

  const ext = EXTENSION_BY_MIME[mime] || "bin";
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  const pathname = `${pathPrefix.replace(/\/+$/, "")}-${hash}.${ext}`;

  const blob = await put(pathname, bytes, {
    access: "public",
    contentType: mime,
    addRandomSuffix: false,
    allowOverwrite: true,
  });

  return blob.url;
}
