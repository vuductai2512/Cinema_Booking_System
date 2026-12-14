import { useEffect, useState } from 'react';
import { apiRequest } from '../../../shared/api/client.js';
import { getDays, getShowtimes, movies } from './demo-cinema.js';

const currentMovies = new Map(movies.map(movie => [movie.id, movie]));
const showtimeFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function useMovieCatalogue() {
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/movies', { signal: controller.signal }).then(
      ({ data }) => {
        const today = getDays()[0].value;
        if (!controller.signal.aborted) setResult(data.map(row => {
          const fixture = currentMovies.get(row.code);
          return {
            ...fixture, databaseId: row.id, id: row.code, title: row.title,
            genre: row.genres || row.genreName, duration: row.durationMinutes, age: row.ageRating ?? '—',
            releaseDate: row.releaseDate, director: row.directors ?? 'Chưa cập nhật',
            cast: row.castNames ?? 'Chưa cập nhật', image: row.posterUrl,
            banner: row.bannerUrl, description: row.description,
            hasFutureShowtimes: Boolean(Number(row.hasFutureShowtimes)),
            status: row.releaseDate > today || (fixture?.status === 'soon' && !Number(row.hasFutureShowtimes)) ? 'soon' : 'now', trailerUrl: row.trailerUrl, sourceUrl: row.sourceUrl,
          };
        }));
      },
      () => {},
    );
    return () => controller.abort();
  }, []);
  return { catalogue: result ?? movies, live: result !== null };
}

export function useCinemaShowtimes(movie, cinemaId, day) {
  const id = movie.databaseId ?? movie.id;
  const path = '/movies/' + encodeURIComponent(id) + '/showtimes?' + new URLSearchParams({ cinemaId, date: day });
  const [result, setResult] = useState(null);
  const [request, setRequest] = useState(null);
  useEffect(() => {
    if (movie.status === 'soon' && !movie.hasFutureShowtimes) return;
    const controller = new AbortController();
    const refresh = () => apiRequest(path, { signal: controller.signal }).then(
      ({ data }) => { if (!controller.signal.aborted) setResult({ path, data }); },
      error => {
        if (!controller.signal.aborted) setResult({
          path, error: movie.databaseId ? error.message : null, offline: !movie.databaseId,
        });
      },
    );
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [path, movie.databaseId, movie.status, movie.hasFutureShowtimes, request]);
  const current = result?.path === path ? result : null;
  const times = current?.offline ? getShowtimes(movie.id, cinemaId, day) :
    (current?.data ?? []).map(show => ({
      id: show.id, time: showtimeFormat.format(new Date(show.startTime)), room: show.roomCode,
      price: show.standardPrice, startTime: show.startTime, expired: Date.parse(show.startTime) <= Date.now(),
    }));
  return { times, loading: !current, error: current?.error, demo: Boolean(current?.offline), retry: () => setRequest({}) };
}
