USE cinema_local;
SET NAMES utf8mb4;

ALTER TABLE movies
  ADD COLUMN age_rating VARCHAR(8) NULL,
  ADD COLUMN directors VARCHAR(255) NULL,
  ADD COLUMN cast_names TEXT NULL,
  ADD COLUMN banner_url VARCHAR(500) NULL,
  ADD COLUMN trailer_url VARCHAR(500) NULL,
  ADD COLUMN source_url VARCHAR(500) NULL;

CREATE TABLE movie_genres (
  movie_id BIGINT UNSIGNED NOT NULL,
  genre_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (movie_id, genre_id),
  KEY ix_movie_genres_genre (genre_id, movie_id),
  FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
  FOREIGN KEY (genre_id) REFERENCES genres(id)
) ENGINE=InnoDB;

INSERT INTO movie_genres (movie_id, genre_id)
SELECT id, genre_id FROM movies;
