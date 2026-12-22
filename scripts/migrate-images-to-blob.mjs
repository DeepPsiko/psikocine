import { PrismaClient } from "@prisma/client";
import { put } from "@vercel/blob";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const prisma = new PrismaClient();
const DATA_URI_PATTERN = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/;
const DRY_RUN = process.argv.includes("--dry-run");
const BACKUP_PATH = process.argv.find((arg) => arg.startsWith("--backup="))?.slice(9);
const CONCURRENCY = 4;

function parseDataUri(value) {
  const match = DATA_URI_PATTERN.exec(value);
  if (!match) return null;
  const mime = match[1] || "application/octet-stream";
  const isBase64 = Boolean(match[2]);
  const payload = match[3];
  const bytes = isBase64
    ? Buffer.from(payload, "base64")
    : Buffer.from(decodeURIComponent(payload), "utf-8");
  return { bytes, mime };
}

function extensionForMime(mime) {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/gif") return "gif";
  if (mime === "image/avif") return "avif";
  return "bin";
}

async function uploadDataUri(dataUri, pathname) {
  const parsed = parseDataUri(dataUri);
  if (!parsed) throw new Error(`Invalid data URI for ${pathname}`);
  const ext = extensionForMime(parsed.mime);
  const finalPath = pathname.replace(/\.[a-z0-9]+$/i, "") + "." + ext;
  const blob = await put(finalPath, parsed.bytes, {
    access: "public",
    contentType: parsed.mime,
    addRandomSuffix: false,
    allowOverwrite: true,
    token: process.env.BLOB_READ_WRITE_TOKEN,
  });
  return { url: blob.url, bytes: parsed.bytes.length };
}

async function runPool(tasks, worker) {
  const results = [];
  let index = 0;
  async function next() {
    while (index < tasks.length) {
      const current = index++;
      results[current] = await worker(tasks[current], current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, tasks.length) }, next));
  return results;
}

async function main() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("BLOB_READ_WRITE_TOKEN is required");
  }

  const [movies, users] = await Promise.all([
    prisma.movie.findMany({
      select: { id: true, title: true, poster: true, backdrop: true },
    }),
    prisma.user.findMany({
      select: { id: true, username: true, avatar: true },
    }),
  ]);

  const movieJobs = [];
  for (const movie of movies) {
    if (movie.poster?.startsWith("data:")) {
      movieJobs.push({
        kind: "poster",
        id: movie.id,
        label: movie.title,
        field: "poster",
        value: movie.poster,
        pathname: `movies/${movie.id}/poster.jpg`,
      });
    }
    if (movie.backdrop?.startsWith("data:")) {
      movieJobs.push({
        kind: "backdrop",
        id: movie.id,
        label: movie.title,
        field: "backdrop",
        value: movie.backdrop,
        pathname: `movies/${movie.id}/backdrop.jpg`,
      });
    }
  }
  const avatarJobs = users
    .filter((user) => user.avatar?.startsWith("data:"))
    .map((user) => ({
      kind: "avatar",
      id: user.id,
      label: user.username,
      field: "avatar",
      value: user.avatar,
      pathname: `avatars/${user.id}.jpg`,
    }));

  const jobs = [...movieJobs, ...avatarJobs];
  const totalBytes = jobs.reduce(
    (sum, job) => sum + Buffer.byteLength(job.value),
    0
  );

  console.log(
    `Found ${jobs.length} data URI images (${(totalBytes / 1024 / 1024).toFixed(2)} MiB)`
  );

  if (BACKUP_PATH) {
    const backup = {
      createdAt: new Date().toISOString(),
      movies: movieJobs.map((job) => ({
        id: job.id,
        field: job.field,
        value: job.value,
      })),
      users: avatarJobs.map((job) => ({
        id: job.id,
        field: job.field,
        value: job.value,
      })),
    };
    await mkdir(path.dirname(BACKUP_PATH), { recursive: true });
    await writeFile(BACKUP_PATH, JSON.stringify(backup));
    console.log(`Backup written to ${BACKUP_PATH}`);
  }

  if (DRY_RUN) {
    console.log(
      jobs.slice(0, 10).map((j) => `${j.kind} ${j.label} ${j.pathname}`)
    );
    return;
  }

  let uploadedBytes = 0;
  const results = await runPool(jobs, async (job) => {
    const result = await uploadDataUri(job.value, job.pathname);
    uploadedBytes += result.bytes;

    if (job.kind === "avatar") {
      await prisma.user.update({
        where: { id: job.id },
        data: { avatar: result.url },
      });
    } else {
      await prisma.movie.update({
        where: { id: job.id },
        data: { [job.field]: result.url },
      });
    }

    return { ...job, url: result.url, uploadedBytes: result.bytes };
  });

  console.log(
    `Migrated ${results.length} images (${(
      uploadedBytes /
      1024 /
      1024
    ).toFixed(2)} MiB) to Vercel Blob`
  );
  for (const result of results.slice(0, 5)) {
    console.log(`  ${result.kind} ${result.label}: ${result.url}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
