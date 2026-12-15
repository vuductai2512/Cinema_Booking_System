const weekday = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Ho_Chi_Minh',
  weekday: 'short',
});

// Price by screening date, independently of when the booking is made.
export function ticketPrice(startTime, seatType, basePrice) {
  if (seatType === 'STANDARD' && weekday.format(new Date(startTime)) === 'Wed') {
    return 69000;
  }
  return Number(basePrice);
}
