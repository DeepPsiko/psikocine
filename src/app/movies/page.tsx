import React from "react";
import { getMoviesList } from "@/lib/movie-list";
import MoviesClient from "./MoviesClient";

export const dynamic = "force-dynamic";

export default async function MoviesPage() {
  const movies = await getMoviesList();
  return <MoviesClient initialMovies={movies} />;
}
