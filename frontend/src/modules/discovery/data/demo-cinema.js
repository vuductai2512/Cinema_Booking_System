// Frontend-only fixtures. Replace through the M2 API adapter when the backend is ready.
export const cinemas = [
  {
    id: 'trung-tam',
    name: 'Trung Tâm',
    address: 'Khu vực trung tâm, Hoàn Kiếm, Hà Nội',
    location: 'Hà Nội',
    rooms: 2,
    tag: 'Giữa nhịp sống thành phố',
  },
  {
    id: 'riverside',
    name: 'Riverside',
    address: 'Khu vực ven sông, Long Biên, Hà Nội',
    location: 'Hà Nội',
    rooms: 2,
    tag: 'Một điểm hẹn bên dòng sông',
  },
];

export const movies = [
  {
    id: 'bat-ca-ba-tay',
    title: 'Bắt Cá Ba Tay',
    genre: 'Hài · Tình cảm',
    duration: 119,
    age: 'T16',
    releaseDate: '2026-12-04',
    director: 'Như Trang',
    cast: 'Thúy Ngân, Steven Nguyễn, Ngô Kiến Huy, Otis',
    image: '/images/bat-ca-ba-tay-poster.jpg',
    banner: '/images/bat-ca-ba-tay-banner.jpg',
    status: 'now',
    description: 'Khi ba người yêu cũ cùng ngỏ lời quay lại, Yên cho cả ba cơ hội và phải xoay xở để những cuộc hẹn chồng chéo không bị lộ.',
    trailerUrl: 'https://www.youtube.com/watch?v=R5t_0rwVWKs',
    sourceUrl: 'https://touchcinema.com/phim/bat-ca-ba-tay',
  },
  {
    id: 'me-min',
    title: 'Mẹ Mìn: Giao Kèo Với Quỷ',
    genre: 'Bí ẩn · Tâm lý',
    duration: 113,
    age: 'T18',
    releaseDate: '2026-12-02',
    director: 'Jack Carry On',
    cast: 'Minh Hằng, Nhật Kim Anh, Rima Thanh Vy, Khương Lê',
    image: '/images/me-min-poster.jpg',
    banner: '/images/me-min-banner.jpg',
    status: 'now',
    description: 'Một nhân vật bí ẩn có thể biến mong ước thành hiện thực. Những người tìm đến bà dần nhận ra cái giá của từng lời giao kèo.',
    trailerUrl: 'https://www.youtube.com/watch?v=XBKp2AWzqNY',
    sourceUrl: 'https://touchcinema.com/phim/me-min',
  },
  {
    id: 'wildwood',
    title: 'Wildwood: Lời Tiên Tri Của Khu Rừng',
    genre: 'Hoạt hình · Phiêu lưu',
    duration: 130,
    age: 'T13',
    releaseDate: '2026-12-04',
    director: 'Travis Knight',
    cast: 'Peyton Elizabeth Lee, Jacob Tremblay, Carey Mulligan, Mahershala Ali',
    image: '/images/wildwood-poster.jpg',
    banner: '/images/wildwood-banner.jpg',
    status: 'now',
    description: 'Prue McKeel và người bạn Curtis bước vào khu rừng kỳ ảo Wildwood để tìm em trai cô sau khi cậu bị một đàn quạ bắt đi.',
    trailerUrl: 'https://www.youtube.com/watch?v=lWmsmtTJdls',
    sourceUrl: 'https://touchcinema.com/phim/wildwood-loi-tien-tri-cua-khu-rung',
  },
  {
    id: 'con-mat-thu-ba',
    title: 'Con Mắt Thứ Ba',
    genre: 'Kinh dị',
    duration: 125,
    age: 'T18',
    releaseDate: '2026-12-04',
    director: 'Hàm Trần',
    cast: 'Quang Tuấn, Đoàn Minh Anh, Trần Nghĩa, Ngọc Phước',
    image: '/images/con-mat-thu-ba-poster.jpg',
    banner: '/images/con-mat-thu-ba-banner.jpg',
    status: 'now',
    description: 'Một người dẫn podcast tâm linh phát hiện các câu chuyện mình kể có liên hệ với một kẻ sát nhân mang dấu ấn con mắt thứ ba.',
    trailerUrl: 'https://www.youtube.com/watch?v=ygQ2JIRJ0EU',
    sourceUrl: 'https://www.bhdstar.vn/phim/soi-chi-do',
  },
  {
    id: 'phi-vu-bong-tuyet-vang',
    title: 'Phi Vụ Bông Tuyết Vàng',
    genre: 'Hài · Hành động',
    duration: 85,
    age: 'T16',
    releaseDate: '2026-12-11',
    director: 'Dương Khắc Linh, Phạm Hồ Sơn',
    cast: 'Steven Nguyễn, Vân Trang, Peter Phạm, NSND Kim Xuân',
    image: '/images/phi-vu-bong-tuyet-vang-poster.jpg',
    status: 'soon',
    description: 'Một cuộc đấu giá báu vật trên du thuyền đêm Giáng sinh biến thành cuộc giành giật đường thoát khi nhóm cướp chiếm tàu.',
    trailerUrl: 'https://www.youtube.com/watch?v=NmTPCfCEOBg',
    sourceUrl: 'https://www.galaxycine.vn/dat-ve/phi-vu-bong-tuyet-vang/',
  },
  {
    id: 'don-hang-ma-am',
    title: 'Đơn Hàng Ma Ám',
    genre: 'Kinh dị',
    duration: 99,
    age: 'T18',
    releaseDate: '2026-12-11',
    director: 'Dinna Jasanti',
    cast: 'Fatih Unru, Yasamin Jasem, Gabriella Ekaputri',
    image: '/images/don-hang-ma-am-poster.jpg',
    status: 'soon',
    description: 'Một nhóm sinh viên mở những kiện hàng bí ẩn và nhận ra mỗi món đồ đều kéo họ đến gần một lời nguyền chết chóc.',
    trailerUrl: 'https://www.youtube.com/watch?v=7ewLUjo4ZMk',
    sourceUrl: 'https://touchcinema.com/phim/don-hang-ma-am',
  },
  {
    id: 'trai-giam-hanh-phuc',
    title: 'Trại Giam Hạnh Phúc',
    genre: 'Tâm lý · Gia đình · Hài',
    duration: 127,
    age: 'T16',
    releaseDate: '2026-11-20',
    director: 'Trung Lùn',
    cast: 'Tuấn Trần, Ma Ran Đô, Lương Thế Thành, Sally Hồng Anh',
    status: 'now',
    description: 'Sau khi vào tù vì cứu em gái, thầy giáo Phúc tìm cách thích nghi và dần làm thay đổi mối quan hệ giữa các phạm nhân với người quản giáo.',
    sourceUrl: 'https://touchcinema.com/phim/trai-giam-hanh-phuc',
    image: '/images/trai-giam-hanh-phuc-poster.jpg',
    banner: '/images/trai-giam-hanh-phuc-banner.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=gXfaBKCL9z4',
  },
  {
    id: 'tuy-dao-doc-hanh',
    title: 'Túy Đao Độc Hành',
    genre: 'Hành động',
    duration: 92,
    age: 'T18',
    releaseDate: '2026-12-04',
    director: 'Lý Bính Uyên',
    cast: 'Lý Bính Uyên, Tôn Di Nhiên',
    status: 'now',
    description: 'Một đao khách đến thị trấn giữa sa mạc để trả ơn cũ. Khi bọn cướp đe dọa người dân, anh phải quyết định có rút đao một lần nữa hay không.',
    sourceUrl: 'https://www.cinestar.com.vn/movie/78a2efcd-39e0-47e2-99aa-4c8282054c9c/',
    image: '/images/tuy-dao-doc-hanh-poster.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=CLNJ2HRDDi0',
  },
  {
    id: 'khoi-nguyen-giang-sinh',
    title: 'Khởi Nguyên Giáng Sinh',
    genre: 'Hồi hộp',
    duration: 115,
    age: 'T16',
    releaseDate: '2026-12-11',
    director: 'Alejandro Monteverde',
    cast: 'Deva Cassel, Sam Worthington, Gael García Bernal, Ben Mendelsohn',
    status: 'soon',
    description: 'Khi vua Hê-rô-đê ra lệnh truy sát trẻ sơ sinh tại Bê-lem, Ma-ri-a và Giu-se tìm đường trốn chạy để bảo vệ hài nhi Giê-su.',
    sourceUrl: 'https://touchcinema.com/phim/khoi-nguyen-giang-sinh',
    image: '/images/khoi-nguyen-giang-sinh-poster.jpg',
    banner: '/images/khoi-nguyen-giang-sinh-banner.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=r6T8UmD3Yrs',
  },
  {
    id: 'pororo-giai-cuu-lau-dai-banh-keo',
    title: 'Pororo: Giải Cứu Lâu Đài Bánh Kẹo',
    genre: 'Hoạt hình',
    duration: 67,
    age: 'P',
    releaseDate: '2026-12-11',
    director: 'Chun Yoo Rim',
    cast: 'Sun Lee, So-yeong Hong, Su Jung Ham',
    status: 'soon',
    description: 'Pororo và nhóm bạn lên đường giải lời nguyền cho Ông già Noel sau khi phù thủy Bunny biến ông thành búp bê.',
    sourceUrl: 'https://touchcinema.com/phim/pororo-giai-cuu-lau-dai-banh-keo',
    image: '/images/pororo-giai-cuu-lau-dai-banh-keo-poster.jpg',
    banner: '/images/pororo-giai-cuu-lau-dai-banh-keo-banner.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=q_BVzkiv7Wg',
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
  const standard = cinemaIndex === 0 ? 95000 : 85000;
  const wednesday = new Date(day + 'T00:00:00Z').getUTCDay() === 3;
  const movieIndex = movies.findIndex((movie) => movie.id === movieId);
  const times =
    cinemaIndex === 0
      ? ['10:00', '14:30', '17:15', '19:45', '22:00']
      : ['09:30', '13:15', '16:30', '20:00', '22:30'];
  return times.map((time, index) => ({
    id: `demo-${movieId}-${cinemaId}-${day}-${time.replace(':', '')}`,
    time,
    room: (movieIndex + index) % 2 === 0 ? 'P1' : 'P2',
    price: wednesday ? 69000 : standard,
    vipPrice: standard + 15000,
    expired: Date.parse(`${day}T${time}:00+07:00`) <= Date.now(),
  }));
}
