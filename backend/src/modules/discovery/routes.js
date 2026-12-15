import { Router } from 'express';
import {
  handleGetCinema,
  handleGetMovie,
  handleGetShowtimeAvailability,
  handleListCinemas,
  handleListGenres,
  handleListMovieShowtimes,
  handleListMovies,
} from './controllers/discoveryController.js';

const router = Router();

// M2: Khám phá phim, cơ sở và lịch chiếu công khai — TV1.
router.get('/genres', handleListGenres);
router.get('/cinemas', handleListCinemas);
router.get('/cinemas/:id', handleGetCinema);
router.get('/movies', handleListMovies);
router.get('/movies/:id', handleGetMovie);
router.get('/movies/:id/showtimes', handleListMovieShowtimes);
router.get('/discovery/showtimes/:id', handleGetShowtimeAvailability);

export default router;
