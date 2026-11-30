// Frontend-only fixtures. Replace through the M2 API adapter when the backend is ready.
export const cinemas = [
  {
    id: 'trung-tam',
    name: 'Trung Tâm',
    location: 'Hà Nội',
    rooms: 2,
    tag: 'Giữa nhịp sống thành phố',
  },
  {
    id: 'riverside',
    name: 'Riverside',
    location: 'Hà Nội',
    rooms: 2,
    tag: 'Một điểm hẹn bên dòng sông',
  },
];

export const movies = [
  {
    id: 'hanh-tinh-xa',
    title: 'Hành tinh xa',
    englishTitle: 'BEYOND THE BLUE',
    genre: 'Khoa học viễn tưởng',
    duration: 126,
    age: 'T13',
    image: '/images/space.jpg',
    tone: 'blue',
    status: 'now',
    tagline: 'Đi xa hơn mọi giới hạn.',
    description:
      'Một tín hiệu từ rìa vũ trụ đưa phi hành đoàn trẻ bước vào hành trình tìm kiếm một thế giới chưa từng xuất hiện trên bản đồ.',
  },
  {
    id: 'duoi-tang-may',
    title: 'Dưới tầng mây',
    englishTitle: 'ABOVE THE SILENCE',
    genre: 'Phiêu lưu · Tâm lý',
    duration: 112,
    age: 'T13',
    image: '/images/mountains.jpg',
    tone: 'peach',
    status: 'now',
    tagline: 'Lạc lối để tìm thấy mình.',
    description:
      'Giữa những ngọn núi và các cuộc gặp bất ngờ, một chuyến đi không có kế hoạch trở thành câu chuyện mà họ sẽ nhớ suốt đời.',
  },
  {
    id: 'chuyen-tau-cuoi',
    title: 'Chuyến tàu cuối',
    englishTitle: 'THE LAST NIGHT',
    genre: 'Tình cảm · Chính kịch',
    duration: 108,
    age: 'T16',
    image: '/images/city.jpg',
    tone: 'purple',
    status: 'now',
    tagline: 'Có những lời hẹn không thể bỏ lỡ.',
    description:
      'Hai người xa lạ gặp nhau trong đêm cuối cùng ở thành phố. Trước khi bình minh lên, họ phải lựa chọn giữa rời đi và bắt đầu lại.',
  },
  {
    id: 'phia-sau-man-dem',
    title: 'Phía sau màn đêm',
    englishTitle: 'INTO THE UNKNOWN',
    genre: 'Bí ẩn · Giật gân',
    duration: 118,
    age: 'T18',
    image: '/images/forest.jpg',
    tone: 'green',
    status: 'now',
    tagline: 'Đừng tin vào sự im lặng.',
    description:
      'Một lá thư cũ đưa nhóm bạn trở về khu rừng tuổi thơ, nơi mỗi dấu chân đều hé lộ một bí mật mà họ từng cố lãng quên.',
  },
  {
    id: 'tin-hieu-cuoi',
    title: 'Tín hiệu cuối',
    englishTitle: 'THE FINAL SIGNAL',
    genre: 'Khoa học viễn tưởng',
    duration: 120,
    age: 'T13',
    image: '/images/space.jpg',
    tone: 'purple',
    status: 'soon',
    tagline: 'Một lời hồi đáp từ những vì sao.',
    description:
      'Sau nhiều năm im lặng, trạm quan sát nhận được một tín hiệu mang giọng nói quen thuộc. Một hành trình mới đang chờ bắt đầu.',
  },
  {
    id: 'mua-xanh',
    title: 'Mùa xanh ở lại',
    englishTitle: 'WHERE WE BELONG',
    genre: 'Tâm lý · Gia đình',
    duration: 105,
    age: 'P',
    image: '/images/mountains.jpg',
    tone: 'green',
    status: 'soon',
    tagline: 'Những điều bình dị luôn ở lại.',
    description:
      'Một mùa hè ở miền núi đưa các thành viên trong gia đình đến gần nhau, qua những bữa cơm, những chuyến đi và điều chưa kịp nói.',
  },
];

export function dateKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getDays() {
  return Array.from({ length: 5 }, (_, offset) => {
    const date = new Date(Date.now() + offset * 86400000);
    return {
      value: dateKey(date),
      label:
        offset === 0
          ? 'Hôm nay'
          : offset === 1
            ? 'Ngày mai'
            : new Intl.DateTimeFormat('vi-VN', {
                timeZone: 'Asia/Ho_Chi_Minh',
                weekday: 'short',
              }).format(date),
      short: new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: '2-digit',
        month: '2-digit',
      }).format(date),
    };
  });
}

export function getShowtimes(movieId, cinemaId, day) {
  const cinemaIndex = cinemas.findIndex((cinema) => cinema.id === cinemaId);
  const movieIndex = movies.findIndex((movie) => movie.id === movieId);
  const times =
    cinemaIndex === 0
      ? ['10:00', '14:30', '17:15', '19:45', '22:00']
      : ['09:30', '13:15', '16:30', '20:00', '22:30'];
  return times.map((time, index) => ({
    id: `demo-${movieId}-${cinemaId}-${day}-${time.replace(':', '')}`,
    time,
    room: (movieIndex + index) % 2 === 0 ? 'P1' : 'P2',
    price: cinemaIndex === 0 ? 95000 : 85000,
    expired: Date.parse(`${day}T${time}:00+07:00`) <= Date.now(),
  }));
}
