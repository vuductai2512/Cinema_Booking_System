import { cinemaAddress, isPublicMovie } from '../../../shared/cinemaDisplay.js';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../../shared/api/client.js';
import { cinemas as demoCinemas, getDays, getShowtimes, movies } from './demo-cinema.js';

const currentMovies = new Map(movies.map((movie) => [movie.id, movie]));
const showtimeFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function useCinemas() {
  const [items, setItems] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/cinemas', { signal: controller.signal }).then(
      ({ data }) => {
        if (!controller.signal.aborted && Array.isArray(data) && data.length > 0) {
          setItems(
            data.map((row) => {
              const fallback = demoCinemas.find((c) => c.id === row.code);
              return {
                ...fallback,
                databaseId: String(row.id),
                id: row.code,
                code: row.code,
                name: row.name,
                address: cinemaAddress(row.address),
                location: fallback?.location ?? cinemaAddress(row.address),
                phone: row.phone ?? fallback?.phone ?? '',
              };
            }),
          );
        }
      },
      () => {},
    );
    return () => controller.abort();
  }, []);
  return { cinemas: items ?? demoCinemas, live: items !== null };
}

export function useGenres() {
  const [genres, setGenres] = useState([]);
  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/genres', { signal: controller.signal }).then(
      ({ data }) => {
        if (!controller.signal.aborted && Array.isArray(data)) setGenres(data);
      },
      () => {},
    );
    return () => controller.abort();
  }, []);
  return genres;
}

async function fetchCatalogue(query, signal) {
  const fetchPage = (page) => apiRequest(`/movies?${query}&page=${page}`, { signal });
  const { data = [], meta } = await fetchPage(1);
  const rows = [...data];
  for (let page = 2; rows.length < meta?.total; page += 1) {
    const result = await fetchPage(page);
    if (!result.data?.length) break;
    rows.push(...result.data);
  }
  return rows;
}

export function useMovieCatalogue(filters = {}) {
  const { search = '', genreId = '', cinemaId = '', date = '' } = filters;
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (genreId) params.set('genreId', genreId);
  if (cinemaId) params.set('cinemaId', cinemaId);
  if (date) params.set('date', date);
  params.set('pageSize', '100');
  const queryString = params.toString();

  const [state, setState] = useState({ data: null, loading: true });

  useEffect(() => {
    const controller = new AbortController();
    setState((prev) => ({ ...prev, loading: true }));
    fetchCatalogue(queryString, controller.signal).then(
      (data) => {
        const today = getDays()[0].value;
        if (!controller.signal.aborted) {
          const mapped = (data ?? []).filter((row) => isPublicMovie(row.title)).map((row) => {
            const fixture = currentMovies.get(row.code);
            return {
              ...fixture,
              databaseId: String(row.id),
              id: row.code,
              title: row.title,
              genreId: String(row.genreId),
              genre: row.genres || row.genreName,
              duration: row.durationMinutes,
              age: row.ageRating ?? '—',
              releaseDate: row.releaseDate,
              director: row.directors ?? 'Chưa cập nhật',
              cast: row.castNames ?? 'Chưa cập nhật',
              image: row.posterUrl,
              banner: row.bannerUrl,
              description: row.description,
              hasFutureShowtimes: Boolean(Number(row.hasFutureShowtimes)),
              status:
                row.releaseDate > today || (fixture?.status === 'soon' && !Number(row.hasFutureShowtimes))
                  ? 'soon'
                  : 'now',
              trailerUrl: row.trailerUrl,
              sourceUrl: row.sourceUrl,
            };
          });
          setState({ data: mapped, loading: false });
        }
      },
      () => {
        if (!controller.signal.aborted) {
          setState((prev) => ({ ...prev, loading: false }));
        }
      },
    );
    return () => controller.abort();
  }, [queryString]);

  return {
    catalogue: state.data ?? movies,
    live: state.data !== null,
    loading: state.loading,
  };
}

export function useCinemaShowtimes(movie, cinemaId, day) {
  const id = movie.databaseId ?? movie.id;
  const path =
    '/movies/' +
    encodeURIComponent(id) +
    '/showtimes?' +
    new URLSearchParams({ cinemaId, date: day });
  const [result, setResult] = useState(null);
  const [request, setRequest] = useState(null);

  useEffect(() => {
    if (movie.status === 'soon' && !movie.hasFutureShowtimes) return undefined;
    const controller = new AbortController();
    const refresh = () =>
      apiRequest(path, { signal: controller.signal }).then(
        ({ data }) => {
          if (!controller.signal.aborted) setResult({ path, data });
        },
        (error) => {
          if (!controller.signal.aborted) {
            setResult({
              path,
              error: movie.databaseId ? error.message : null,
              offline: !movie.databaseId,
            });
          }
        },
      );

    refresh();
    const timer = window.setInterval(refresh, 30000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [path, movie.databaseId, movie.status, movie.hasFutureShowtimes, request]);

  const current = result?.path === path ? result : null;
  const times = current?.offline
    ? getShowtimes(movie.id, cinemaId, day).map((t) => ({
        ...t,
        availableSeats: 40,
        totalSeats: 40,
        soldOut: false,
      }))
    : (current?.data ?? []).map((show) => ({
        id: String(show.id),
        time: showtimeFormat.format(new Date(show.startTime)),
        endTimeLabel: show.endTime ? showtimeFormat.format(new Date(show.endTime)) : null,
        room: show.roomCode,
        roomName: show.roomName ?? show.roomCode,
        cinemaName: show.cinemaName,
        cinemaAddress: cinemaAddress(show.cinemaAddress),
        cinema: show.cinema,
        roomInfo: show.room,
        price: show.standardPrice,
        vipPrice: show.vipPrice,
        totalSeats: show.totalSeats,
        availableSeats: show.availableSeats,
        soldOut: Boolean(show.soldOut),
        startTime: show.startTime,
        endTime: show.endTime,
        expired: Date.parse(show.startTime) <= Date.now(),
      }));

  return {
    times,
    loading: !current,
    error: current?.error,
    demo: Boolean(current?.offline),
    retry: () => setRequest({}),
  };
}
