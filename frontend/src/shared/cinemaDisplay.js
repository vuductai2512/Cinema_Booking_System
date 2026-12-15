export function cinemaAddress(value) {
  return value?.replace(/\s*\(minh h(?:ọa|oạ)\)\s*$/iu, '');
}

export function isPublicMovie(title) {
  return title?.trim().normalize('NFC').toLowerCase() !== 'phim kiểm thử tv2';
}
