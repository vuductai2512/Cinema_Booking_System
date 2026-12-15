import { Router } from 'express';
import { idField, respond } from '../../shared/staff-http.js';
import { endStaffDemo, requireStaff, staffSession, startStaffDemo } from '../../shared/staff-session.js';
import { cinemaOptions, getMovies, getRooms, getRoomSeats, replaceRoomSeats, saveMovie, saveRoom } from './catalog.js';
import { getShowtimes, saveShowtime } from './showtimes.js';

const router = Router();

router.get('/staff/session', respond(staffSession));
router.post('/staff/session', respond(startStaffDemo));
router.delete('/staff/session', respond(endStaffDemo));
router.get('/staff/cinema/options', requireStaff, respond(cinemaOptions));
router.get('/staff/movies', requireStaff, respond(getMovies));
router.post('/staff/movies', requireStaff, respond(req => saveMovie(req.body), 201));
router.patch('/staff/movies/:id', requireStaff, respond(req => saveMovie(req.body, idField(req.params.id, 'Phim'))));
router.get('/staff/rooms', requireStaff, respond(getRooms));
router.post('/staff/rooms', requireStaff, respond(req => saveRoom(req.body), 201));
router.patch('/staff/rooms/:id', requireStaff, respond(req => saveRoom(req.body, idField(req.params.id, 'Phòng'))));
router.get('/staff/rooms/:id/seats', requireStaff, respond(req => getRoomSeats(idField(req.params.id, 'Phòng'))));
router.put('/staff/rooms/:id/seats', requireStaff, respond(req => replaceRoomSeats(idField(req.params.id, 'Phòng'), req.body?.seats)));
router.get('/staff/showtimes', requireStaff, respond(req => getShowtimes(req.query)));
router.post('/staff/showtimes', requireStaff, respond(req => saveShowtime(req.body, req.staff.id), 201));
router.patch('/staff/showtimes/:id', requireStaff, respond(req => saveShowtime(req.body, req.staff.id, idField(req.params.id, 'Suất chiếu'))));

export default router;
