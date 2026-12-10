CREATE DATABASE IF NOT EXISTS cinema_local CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE cinema_local;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  phone VARCHAR(25),
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('CUSTOMER', 'STAFF') NOT NULL DEFAULT 'CUSTOMER',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS genres (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS movies (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  genre_id BIGINT UNSIGNED NOT NULL,
  duration_minutes SMALLINT UNSIGNED NOT NULL CHECK (duration_minutes > 0),
  release_date DATE NOT NULL,
  description TEXT NOT NULL,
  poster_url VARCHAR(500),
  FOREIGN KEY (genre_id) REFERENCES genres(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cinemas (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  address VARCHAR(255) NOT NULL,
  phone VARCHAR(25)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rooms (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cinema_id BIGINT UNSIGNED NOT NULL,
  code VARCHAR(30) NOT NULL,
  name VARCHAR(120) NOT NULL,
  UNIQUE KEY uq_room_code (cinema_id, code),
  FOREIGN KEY (cinema_id) REFERENCES cinemas(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS seats (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_id BIGINT UNSIGNED NOT NULL,
  seat_code VARCHAR(12) NOT NULL,
  row_label VARCHAR(6) NOT NULL,
  seat_number SMALLINT UNSIGNED NOT NULL CHECK (seat_number > 0),
  seat_type ENUM('STANDARD', 'VIP') NOT NULL,
  position_row SMALLINT UNSIGNED NOT NULL,
  position_column SMALLINT UNSIGNED NOT NULL,
  UNIQUE KEY uq_seat_code (room_id, seat_code),
  UNIQUE KEY uq_seat_position (room_id, position_row, position_column),
  UNIQUE KEY uq_seat_room (id, room_id),
  FOREIGN KEY (room_id) REFERENCES rooms(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS showtimes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  movie_id BIGINT UNSIGNED NOT NULL,
  room_id BIGINT UNSIGNED NOT NULL,
  start_time DATETIME NOT NULL,
  end_time DATETIME NOT NULL,
  standard_price INT UNSIGNED NOT NULL CHECK (standard_price > 0),
  vip_price INT UNSIGNED NOT NULL CHECK (vip_price > 0),
  created_by BIGINT UNSIGNED,
  CHECK (end_time > start_time),
  UNIQUE KEY uq_showtime_start (room_id, start_time),
  UNIQUE KEY uq_showtime_room (id, room_id),
  KEY ix_showtime_movie (movie_id, start_time),
  FOREIGN KEY (movie_id) REFERENCES movies(id),
  FOREIGN KEY (room_id) REFERENCES rooms(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(48) NOT NULL UNIQUE,
  user_id BIGINT UNSIGNED NOT NULL,
  showtime_id BIGINT UNSIGNED NOT NULL,
  status ENUM('PENDING_PAYMENT', 'CONFIRMED', 'EXPIRED', 'CANCELLED') NOT NULL,
  total_amount INT UNSIGNED NOT NULL CHECK (total_amount > 0),
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  confirmed_at DATETIME,
  request_key VARBINARY(128) NOT NULL,
  pending_slot TINYINT GENERATED ALWAYS AS (CASE WHEN status = 'PENDING_PAYMENT' THEN 1 END) STORED,
  UNIQUE KEY uq_booking_request (user_id, request_key),
  UNIQUE KEY uq_booking_pending (user_id, showtime_id, pending_slot),
  UNIQUE KEY uq_booking_showtime (id, showtime_id),
  KEY ix_booking_expiry (status, expires_at),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (showtime_id) REFERENCES showtimes(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS showtime_seats (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  showtime_id BIGINT UNSIGNED NOT NULL,
  room_id BIGINT UNSIGNED NOT NULL,
  seat_id BIGINT UNSIGNED NOT NULL,
  seat_code_snapshot VARCHAR(12) NOT NULL,
  seat_type_snapshot ENUM('STANDARD', 'VIP') NOT NULL,
  unit_price INT UNSIGNED NOT NULL CHECK (unit_price > 0),
  status ENUM('AVAILABLE', 'HELD', 'BOOKED') NOT NULL DEFAULT 'AVAILABLE',
  booking_id BIGINT UNSIGNED,
  hold_expires_at DATETIME,
  CHECK (
    (status = 'AVAILABLE' AND booking_id IS NULL AND hold_expires_at IS NULL)
    OR (status = 'HELD' AND booking_id IS NOT NULL AND hold_expires_at IS NOT NULL)
    OR (status = 'BOOKED' AND booking_id IS NOT NULL AND hold_expires_at IS NULL)
  ),
  UNIQUE KEY uq_showtime_seat (showtime_id, seat_id),
  UNIQUE KEY uq_showtime_seat_scope (id, showtime_id),
  FOREIGN KEY (showtime_id, room_id) REFERENCES showtimes(id, room_id),
  FOREIGN KEY (seat_id, room_id) REFERENCES seats(id, room_id),
  FOREIGN KEY (booking_id, showtime_id) REFERENCES bookings(id, showtime_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL,
  showtime_id BIGINT UNSIGNED NOT NULL,
  showtime_seat_id BIGINT UNSIGNED NOT NULL,
  seat_code_snapshot VARCHAR(12) NOT NULL,
  seat_type_snapshot ENUM('STANDARD', 'VIP') NOT NULL,
  unit_price INT UNSIGNED NOT NULL CHECK (unit_price > 0),
  UNIQUE KEY uq_booking_item (booking_id, showtime_seat_id),
  FOREIGN KEY (booking_id, showtime_id) REFERENCES bookings(id, showtime_id),
  FOREIGN KEY (showtime_seat_id, showtime_id) REFERENCES showtime_seats(id, showtime_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL,
  request_key VARBINARY(128) NOT NULL,
  amount INT UNSIGNED NOT NULL CHECK (amount > 0),
  status ENUM('SUCCESS', 'FAILED') NOT NULL,
  simulated_result ENUM('SUCCESS', 'FAILED') NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  success_slot TINYINT GENERATED ALWAYS AS (CASE WHEN status = 'SUCCESS' THEN 1 END) STORED,
  UNIQUE KEY uq_payment_request (booking_id, request_key),
  UNIQUE KEY uq_payment_success (booking_id, success_slot),
  FOREIGN KEY (booking_id) REFERENCES bookings(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tickets (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL UNIQUE,
  ticket_code VARCHAR(48) NOT NULL UNIQUE,
  issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  checked_in_at DATETIME,
  checked_in_by BIGINT UNSIGNED,
  cinema_name_snapshot VARCHAR(120) NOT NULL,
  cinema_address_snapshot VARCHAR(255) NOT NULL,
  room_code_snapshot VARCHAR(30) NOT NULL,
  CHECK ((checked_in_at IS NULL) = (checked_in_by IS NULL)),
  FOREIGN KEY (booking_id) REFERENCES bookings(id),
  FOREIGN KEY (checked_in_by) REFERENCES users(id)
) ENGINE=InnoDB;
