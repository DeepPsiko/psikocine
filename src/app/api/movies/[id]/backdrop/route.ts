import { serveMovieImage } from "@/lib/movie-image";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  return serveMovieImage(req, params.id, "backdrop");
}
