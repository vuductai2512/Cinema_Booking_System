import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import { cinemas, movies, getDays, getShowtimes } from '../data/demo-cinema.js';
import styles from './HomePage.module.css';

const money = (value) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
const nowMovies = movies.filter((movie) => movie.status === 'now');
const featuredMovieIds = ['bat-ca-ba-tay', 'me-min', 'wildwood'];
const featuredMovies = nowMovies.filter((movie) => featuredMovieIds.includes(movie.id));

const promotions = [
  {
    id: 'duo-combo',
    label: 'Combo bắp nước',
    title: 'Combo bắp nước cho hai',
    detail: '1 bắp rang lớn và 2 nước ngọt cỡ vừa.',
    terms: 'Giá tham khảo 99.000 ₫ mỗi combo. Dữ liệu minh họa.',
    image: '/images/tacine-combo-duo.png',
    accent: '99.000 ₫',
  },
  {
    id: 'weekday-offer',
    label: 'Ưu đãi giữa tuần',
    title: 'Thứ Tư đi xem phim',
    detail: 'Vé ghế thường đồng giá 69.000 ₫ cho suất chiếu thứ Tư.',
    terms: 'Mức giá minh họa. Không cộng dồn với ưu đãi khác.',
    accent: '69.000 ₫',
  },
];

const movieCampaigns = nowMovies.filter((movie) => movie.banner).map((movie) => ({
  id: movie.id,
  label: movie.title,
  image: movie.banner,
  movie,
}));
const campaigns = [movieCampaigns[0], ...promotions, ...movieCampaigns.slice(1)];

function HomeCampaigns({ onMovie, onPromotion, suspended }) {
  const [active, setActive] = useState(0);
  const [reducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const campaign = campaigns[active];

  const changeCampaign = (step) => {
    setActive((current) => (current + step + campaigns.length) % campaigns.length);
  };

  useEffect(() => {
    if (reducedMotion || hovered || focused || suspended) return undefined;
    const timer = window.setTimeout(() => {
      setActive((current) => (current + 1) % campaigns.length);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [active, focused, hovered, reducedMotion, suspended]);

  return (
    <section
      className={styles.campaignSection}
      aria-label="Phim nổi bật, combo và ưu đãi"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className={styles.campaignBanner}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
      >
        <article
          className={campaign.movie ? `${styles.campaignSlide} ${styles.campaignFilmSlide}` : styles.campaignSlide}
          data-campaign={campaign.id}
          key={campaign.id}
          aria-label={campaign.label}
        >
          {campaign.movie ? (
            <>
              <img
                className={styles.campaignFilmImage}
                src={campaign.image}
                alt={campaign.movie.title}
                fetchPriority={active === 0 ? 'high' : 'auto'}
              />
              <div className={styles.campaignFilmActions}>
                <h2>{campaign.movie.title}</h2>
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => onMovie(campaign.movie)}
                >
                  <Icon name="ticket" size={18} />
                  Xem lịch chiếu demo
                </button>
              </div>
            </>
          ) : (
            <>
              {campaign.image ? (
                <img className={styles.campaignImage} src={campaign.image} alt="" />
              ) : (
                <div className={styles.campaignArtwork} aria-hidden="true">
                  <div>
                    <Icon name="ticket" size={54} />
                    <strong>{campaign.accent}</strong>
                  </div>
                </div>
              )}
              <div className={styles.campaignCopy}>
                <span className={styles.eyebrow}>{campaign.label}</span>
                <h2>{campaign.title}</h2>
                <p>{campaign.detail}</p>
                {campaign.image && campaign.accent && (
                  <strong className={styles.campaignPrice}>{campaign.accent}</strong>
                )}
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => onPromotion(campaign)}
                >
                  <Icon name="sparkle" size={18} />
                  Xem chi tiết
                </button>
              </div>
            </>
          )}
        </article>
      </div>
      <button
        type="button"
        className={styles.campaignArrow}
        data-direction="previous"
        aria-label="Banner trước"
        onClick={() => changeCampaign(-1)}
      >
        <Icon name="left" size={22} />
      </button>
      <button
        type="button"
        className={styles.campaignArrow}
        data-direction="next"
        aria-label="Banner tiếp theo"
        onClick={() => changeCampaign(1)}
      >
        <Icon name="right" size={22} />
      </button>
    </section>
  );
}



function CinemaSelect({ label, value, onChange, children, icon }) {
  return (
    <label className={styles.selectField}>
      <span>
        <Icon name={icon} size={16} />
        {label}
      </span>
      <div>
        <select value={value} onChange={(event) => onChange(event.target.value)}>
          {children}
        </select>
        <Icon name="chevron" size={16} />
      </div>
    </label>
  );
}

function Poster({ movie, compact = false }) {
  return (
    <div className={compact ? `${styles.poster} ${styles.compactPoster}` : styles.poster}>
      <img src={movie.image} alt="" loading="lazy" />
      <div className={styles.posterTop}>
        <b aria-label={`Phân loại ${movie.age}`}>{movie.age}</b>
      </div>
    </div>
  );
}

function MovieDialog({ movie, cinemaId, day, onCinemaChange, onDayChange, onClose }) {
  const [selected, setSelected] = useState('');
  const [, refreshTime] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => refreshTime((value) => value + 1), 30000);
    return () => window.clearInterval(timer);
  }, []);
  const navigate = useNavigate();
  const days = getDays();
  const times = getShowtimes(movie.id, cinemaId, day);
  const selectedTime = times.find((time) => time.id === selected && !time.expired);
  const cinema = cinemas.find((item) => item.id === cinemaId);
  return (
    <Modal title={`Lịch chiếu ${movie.title}`} onClose={onClose}>
      <div className={styles.movieDialog}>
        <div className={styles.dialogPoster}>
          <Poster movie={movie} compact />
        </div>
        <div className={styles.dialogContent}>
          <span className={styles.eyebrow}>
            {movie.status === 'soon' ? 'SẮP KHỞI CHIẾU' : 'PHIM ĐANG CHIẾU'}
          </span>
          <h2>{movie.title}</h2>
          <p className={styles.movieMeta}>
            {movie.age}
            <span>•</span>
            {movie.genre}
            <span>•</span>
            {movie.duration} phút
          </p>
          <p className={styles.synopsis}>{movie.description}</p>
          <dl className={styles.filmDetails}>
            <div>
              <dt>Khởi chiếu</dt>
              <dd>
                <time dateTime={movie.releaseDate}>{movie.releaseDate.split('-').reverse().join('/')}</time>
              </dd>
            </div>
            <div>
              <dt>Đạo diễn</dt>
              <dd>{movie.director}</dd>
            </div>
            <div>
              <dt>Diễn viên</dt>
              <dd>{movie.cast}</dd>
            </div>
          </dl>
          <div className={styles.filmLinks}>
            <a href={movie.trailerUrl} target="_blank" rel="noreferrer">Xem trailer</a>
            <a href={movie.sourceUrl} target="_blank" rel="noreferrer">Nguồn thông tin phim</a>
          </div>
          {movie.status === 'soon' ? (
            <div className={styles.comingSoon}>
              <Icon name="calendar" />
              <h3>Phim sắp khởi chiếu</h3>
              <p>TaCine chưa có suất chiếu demo cho phim này.</p>
            </div>
          ) : (
            <>
              <CinemaSelect
                label="Cơ sở"
                icon="location"
                value={cinemaId}
                onChange={(value) => {
                  onCinemaChange(value);
                  setSelected('');
                }}
              >
                {cinemas.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.name} · {item.location}
                  </option>
                ))}
              </CinemaSelect>
              <div className={styles.dateTabs} aria-label="Chọn ngày chiếu">
                {days.map((item) => (
                  <button
                    type="button"
                    aria-pressed={day === item.value}
                    key={item.value}
                    onClick={() => {
                      onDayChange(item.value);
                      setSelected('');
                    }}
                  >
                    <span>{item.label}</span>
                    <b>{item.short}</b>
                  </button>
                ))}
              </div>
              <h3 className={styles.timeHeading}>Suất chiếu demo tại {cinema.name}</h3>
              <div className={styles.showtimes}>
                {times.map((time) => (
                  <button
                    type="button"
                    key={time.id}
                    disabled={time.expired}
                    aria-pressed={selected === time.id}
                    onClick={() => setSelected(time.id)}
                  >
                    <b>{time.time}</b>
                    <span>{time.expired ? 'Đã bắt đầu' : `2D · ${time.room}`}</span>
                  </button>
                ))}
              </div>
              {times.every((time) => time.expired) && (
                <p role="status" className={styles.noTimes}>
                  Hôm nay đã hết suất. Bạn chọn ngày mai nhé.
                </p>
              )}
              <div className={styles.dialogCheckout}>
                <div>
                  <span>{selectedTime ? `Ghế thường · ${selectedTime.room}` : 'Giá vé từ'}</span>
                  <strong>{money(selectedTime?.price || times[0].price)}</strong>
                </div>
                <button
                  type="button"
                  className={styles.primaryButton}
                  disabled={!selectedTime}
                  onClick={() => {
                    if (
                      !getShowtimes(movie.id, cinemaId, day).some(
                        (time) => time.id === selected && !time.expired,
                      )
                    ) {
                      setSelected('');
                      return;
                    }
                    onClose();
                    navigate(`/booking?showtimeId=${encodeURIComponent(selectedTime.id)}`);
                  }}
                >
                  <Icon name="ticket" size={18} />
                  Chọn ghế
                </button>
              </div>
            </>
          )}
          <p className={styles.demoNote}>
            Lịch chiếu và giá vé của TaCine là dữ liệu mô phỏng.
          </p>
        </div>
      </div>
    </Modal>
  );
}

const cinemaPreferenceKey = 'cinema.branch';

function readCinemaPreference() {
  try {
    return window.sessionStorage.getItem(cinemaPreferenceKey);
  } catch {
    return null;
  }
}

function rememberCinemaPreference(value) {
  try {
    window.sessionStorage.setItem(cinemaPreferenceKey, value);
  } catch {
    // The chooser still works when browser storage is unavailable.
  }
}

export default function HomePage() {
  const [preference, setPreference] = useState(readCinemaPreference);
  const [cinemaPickerOpen, setCinemaPickerOpen] = useState(false);
  const cinema = cinemas.find((item) => item.id === preference) ?? cinemas[0];
  const cinemaId = cinema.id;
  const setCinemaId = (id) => {
    setPreference(id);
    rememberCinemaPreference(id);
    setCinemaPickerOpen(false);
  };
  const [movieId, setMovieId] = useState(nowMovies[0].id);
  const [day, setDay] = useState(getDays()[0].value);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [info, setInfo] = useState(null);
  const searchRef = useRef(null);
  const days = getDays();
  const location = useLocation();
  const navigate = useNavigate();
  const isCatalogue = location.pathname === '/movies';
  const activeTab = new URLSearchParams(location.search).get('status') === 'soon' ? 'soon' : 'now';
  const showFeatured = !isCatalogue && !searchOpen;
  const query = search.trim().toLocaleLowerCase('vi');
  const shownMovies = showFeatured
    ? featuredMovies
    : movies.filter(
        (movie) =>
          movie.status === activeTab && movie.title.toLocaleLowerCase('vi').includes(query),
      );

  const closeMovieSearch = () => {
    setSearch('');
    setSearchOpen(false);
    setMenuOpen(false);
  };

  useEffect(() => {
    document.title = 'TaCine — Một chạm, ngàn cảm xúc';
  }, []);
  useEffect(() => {
    if (isCatalogue) document.getElementById('phim')?.scrollIntoView();
  }, [isCatalogue, location.key]);
  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);
  const scrollTo = (id) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const openMovie = (movie) => {
    setSelectedMovie(movie);
    setMenuOpen(false);
  };

  return (
    <div className={styles.page}>
      <div className={styles.ambientBackground} aria-hidden="true" />
      <div className={styles.topWorld}>
        <header className={styles.siteHeader}>
          <Link to="/" className={styles.logo} aria-label="TaCine Trang chủ">
            <span>
              <Icon name="film" size={25} />
            </span>
            TaCine
          </Link>
          <nav
            aria-label="Điều hướng chính"
            className={`${styles.navigation} ${menuOpen ? styles.navigationOpen : ''}`}
          >
            <Link
              to="/"
              className={isCatalogue ? undefined : styles.activeNav}
              aria-current={isCatalogue ? undefined : 'page'}
              onClick={() => {
                closeMovieSearch();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              Trang chủ
            </Link>
            <Link
              to="/movies"
              aria-current={isCatalogue && activeTab === 'now' ? 'page' : undefined}
              onClick={closeMovieSearch}
            >
              Phim đang chiếu
            </Link>
            <Link
              to="/movies?status=soon"
              aria-current={isCatalogue && activeTab === 'soon' ? 'page' : undefined}
              onClick={closeMovieSearch}
            >
              Phim sắp chiếu
            </Link>
            <a
              href="#dat-ve"
              onClick={(event) => {
                event.preventDefault();
                scrollTo('dat-ve');
              }}
            >
              Lịch chiếu
            </a>
            <a
              href="#he-thong-rap"
              onClick={(event) => {
                event.preventDefault();
                scrollTo('he-thong-rap');
              }}
            >
              Hệ thống rạp
            </a>
          </nav>
          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.branchButton}
              aria-label={`Đổi cơ sở, hiện tại là ${cinema.name}`}
              aria-haspopup="dialog"
              onClick={() => setCinemaPickerOpen(true)}
            >
              <Icon name="location" size={17} />
              <span>{cinema.name}</span>
            </button>
            <button
              type="button"
              className={styles.iconButton}
              aria-label="Tìm kiếm phim"
              aria-expanded={searchOpen}
              onClick={() => {
                setSearchOpen(!searchOpen);
                scrollTo('phim');
              }}
            >
              <Icon name="search" />
            </button>
            <Link className={styles.loginButton} to="/login">
              Đăng nhập
            </Link>
            <button type="button" className={styles.headerBook} onClick={() => scrollTo('dat-ve')}>
              Đặt vé ngay
            </button>
            <button
              type="button"
              className={`${styles.iconButton} ${styles.menuButton}`}
              aria-label="Mở menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <Icon name={menuOpen ? 'close' : 'menu'} />
            </button>
          </div>
        </header>
      </div>

      <main className={styles.homeMain}>
        {!isCatalogue && (
          <HomeCampaigns
            onMovie={openMovie}
            onPromotion={(offer) => setInfo({ title: offer.title, text: offer.detail + ' ' + offer.terms })}
            suspended={Boolean(cinemaPickerOpen || selectedMovie || info)}
          />
        )}
        <div className={styles.content}>
          <section className={showFeatured ? `${styles.moviesSection} ${styles.featuredMovies}` : styles.moviesSection} id="phim">
            <div className={styles.sectionTop}>
              <div>
                <h1 className={styles.movieHeading}>
                  Phim <em>{showFeatured ? 'nổi bật' : activeTab === 'now' ? 'đang chiếu' : 'sắp chiếu'}</em>
                </h1>
              </div>
              {!showFeatured && (
                <div className={styles.movieTabs} role="group" aria-label="Trạng thái phim">
                  <button
                    type="button"
                    aria-pressed={activeTab === 'now'}
                    onClick={() => navigate('/movies')}
                  >
                    Phim đang chiếu
                  </button>
                  <button
                    type="button"
                    aria-pressed={activeTab === 'soon'}
                    onClick={() => navigate('/movies?status=soon')}
                  >
                    Phim sắp chiếu
                  </button>
                </div>
              )}
            </div>
            {searchOpen && (
              <div className={styles.searchBox}>
                <Icon name="search" />
                <input
                  ref={searchRef}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Tên bộ phim bạn đang tìm…"
                  aria-label="Tên phim"
                />
                <button
                  type="button"
                  className={styles.iconButton}
                  aria-label="Đóng tìm kiếm"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearch('');
                  }}
                >
                  <Icon name="close" size={18} />
                </button>
              </div>
            )}
            <div className={showFeatured ? `${styles.movieGrid} ${styles.featuredGrid}` : styles.movieGrid}>
              {shownMovies.map((movie) => (
                <article className={styles.movieCard} key={movie.id}>
                  <button
                    type="button"
                    className={styles.posterButton}
                    onClick={() => openMovie(movie)}
                    aria-label={`Xem chi tiết ${movie.title}`}
                  >
                    <Poster movie={movie} />
                    <span className={styles.posterHover}>
                      <Icon name="play" size={24} />
                      Khám phá bộ phim
                    </span>
                  </button>
                  <div className={styles.movieCardBody}>
                    <h3>
                      <button type="button" onClick={() => openMovie(movie)}>
                        {movie.title}
                      </button>
                    </h3>
                    <p>
                      {movie.genre}
                      <span>•</span>
                      {movie.duration} phút
                    </p>
                    <button
                      type="button"
                      className={styles.cardBook}
                      onClick={() => openMovie(movie)}
                    >
                      <Icon name={movie.status === 'soon' ? 'calendar' : 'ticket'} size={17} />
                      {movie.status === 'soon' ? 'Xem thông tin' : 'Đặt vé'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {shownMovies.length === 0 && (
              <div className={styles.emptyState}>
                <Icon name="search" size={30} />
                <h3>Chưa tìm thấy bộ phim này.</h3>
                <p>Thử một tên khác hoặc xem toàn bộ danh sách nhé.</p>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => {
                    setSearch('');
                    navigate('/movies');
                  }}
                >
                  Xem tất cả phim
                </button>
              </div>
            )}
            {showFeatured && (
              <div className={styles.featuredActions}>
                <Link className={styles.secondaryButton} to="/movies">
                  Xem tất cả phim đang chiếu
                </Link>
              </div>
            )}
            <p className={styles.collectionNote}>
              <span />
              Danh sách phim cập nhật ngày 10/12/2026. Suất chiếu TaCine là lịch mô phỏng.
            </p>
          </section>

          <section className={styles.bookingSection} id="dat-ve" aria-label="Đặt vé nhanh">
            <form
              className={styles.bookingBar}
              onSubmit={(event) => {
                event.preventDefault();
                openMovie(movies.find((movie) => movie.id === movieId));
              }}
            >
              <div className={styles.bookingIntro}>
                <Icon name="ticket" size={23} />
                <div>
                  <strong>
                    Một cuộc hẹn
                    <br />
                    với điện ảnh.
                  </strong>
                  <span>Chọn suất chiếu của bạn</span>
                </div>
              </div>
              <CinemaSelect label="Cơ sở" icon="location" value={cinemaId} onChange={setCinemaId}>
                {cinemas.map((cinema) => (
                  <option key={cinema.id} value={cinema.id}>
                    {cinema.name}
                  </option>
                ))}
              </CinemaSelect>
              <CinemaSelect label="Bộ phim" icon="film" value={movieId} onChange={setMovieId}>
                {nowMovies.map((movie) => (
                  <option key={movie.id} value={movie.id}>
                    {movie.title}
                  </option>
                ))}
              </CinemaSelect>
              <CinemaSelect label="Ngày chiếu" icon="calendar" value={day} onChange={setDay}>
                {days.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}, {item.short}
                  </option>
                ))}
              </CinemaSelect>
              <button type="submit" className={styles.quickBook}>
                <Icon name="search" size={18} />
                Tìm suất chiếu
              </button>
            </form>
          </section>

          <section className={styles.experience} id="trai-nghiem">
            <div className={styles.experienceVisual}>
              <img
                src="/images/space.jpg"
                alt="Ánh sáng Trái Đất nhìn từ không gian"
                loading="lazy"
              />
              <div className={styles.screenFrame}>
                <span>RỜI KHỎI THẾ GIỚI QUEN THUỘC</span>
                <strong>
                  Để cảm xúc
                  <br />
                  <em>dẫn lối.</em>
                </strong>
                <span className={styles.screenCaption}>TaCine · THE BIG SCREEN EXPERIENCE</span>
              </div>
              <div className={styles.experienceBadge}>
                <Icon name="sparkle" size={18} />
                Một chỗ ngồi.
                <br />
                Vô vàn thế giới.
              </div>
            </div>
            <div className={styles.experienceCopy}>
              <span className={styles.eyebrow}>ĐIỆN ẢNH LÀ MỘT TRẢI NGHIỆM</span>
              <h2>
                Không chỉ
                <br />
                là một <em>bộ phim.</em>
              </h2>
              <p>
                Là khoảnh khắc đèn tắt. Là khi cả khán phòng cùng nín thở. Là câu chuyện bạn vẫn mang
                theo, ngay cả khi bộ phim đã kết thúc.
              </p>
              <div className={styles.experienceFeatures}>
                <div>
                  <Icon name="sound" />
                  <span>Đắm chìm trong từng âm thanh</span>
                </div>
                <div>
                  <Icon name="seat" />
                  <span>Chọn ghế thường hoặc VIP</span>
                </div>
                <div>
                  <Icon name="ticket" />
                  <span>Đặt vé gọn gàng, lưu giữ cuộc hẹn</span>
                </div>
              </div>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => scrollTo('dat-ve')}
              >
                Tìm suất chiếu của bạn
              </button>
            </div>
          </section>

          <section className={styles.cinemasSection} id="he-thong-rap">
            <div className={styles.sectionTop}>
              <div>
                <span className={styles.eyebrow}>ĐIỂM HẸN ĐIỆN ẢNH</span>
                <h2>
                  Gần bạn hơn, <em>cảm xúc trọn hơn.</em>
                </h2>
              </div>
              <p>
                Chọn một nơi quen.
                <br />
                Khám phá một câu chuyện mới.
              </p>
            </div>
            <div className={styles.cinemaGrid}>
              {cinemas.map((cinema, index) => (
                <article
                  className={`${styles.cinemaCard} ${index ? styles.cinemaCardCoral : ''}`}
                  key={cinema.id}
                >
                  <div className={styles.cinemaArt} aria-hidden="true">
                    <div className={styles.cinemaScreen} />
                    <div className={styles.cinemaSeats}>
                      {Array.from({ length: 12 }, (_, i) => (
                        <i key={i} />
                      ))}
                    </div>
                  </div>
                  <div className={styles.cinemaDetails}>
                    <span>
                      <Icon name="location" size={15} />
                      {cinema.location}
                    </span>
                    <h3>TaCine {cinema.name}</h3>
                    <p>
                      {cinema.tag} · {cinema.rooms} phòng chiếu
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCinemaId(cinema.id);
                        scrollTo('dat-ve');
                      }}
                    >
                      <Icon name="calendar" size={16} />
                      Xem lịch tại đây
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className={styles.lastCall}>
            <Icon name="sparkle" size={24} />
            <span>HÔM NAY, BẠN MUỐN ĐI ĐÂU?</span>
            <h2>
              Đến một <em>thế giới khác.</em>
            </h2>
            <button type="button" className={styles.primaryButton} onClick={() => scrollTo('dat-ve')}>
              <Icon name="ticket" size={18} />
              Hẹn một suất phim
            </button>
          </section>
        </div>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerTop}>
          <Link to="/" className={styles.logo}>
            <span>
              <Icon name="film" size={24} />
            </span>
            TaCine
          </Link>
          <p>Một chạm, ngàn cảm xúc.</p>
          <nav aria-label="Thông tin">
            <button type="button" onClick={() => scrollTo('he-thong-rap')}>
              Hệ thống rạp
            </button>
            <button
              type="button"
              onClick={() =>
                setInfo({
                  title: 'Cùng bạn đến rạp',
                  text: 'Chọn cơ sở, bộ phim và ngày bạn muốn xem để khám phá lịch chiếu. Khi chọn được suất phù hợp, bạn có thể tiếp tục sang bước chọn ghế.',
                })
              }
            >
              Hướng dẫn đặt vé
            </button>
            <button
              type="button"
              onClick={() =>
                setInfo({
                  title: 'Về TaCine',
                  text: 'TaCine là giao diện minh họa cho website quản lý chuỗi rạp và đặt vé xem phim. Thông tin phim và poster được đối chiếu từ các rạp. Cơ sở, suất chiếu và giá vé TaCine dùng dữ liệu mô phỏng. Các chức năng tài khoản, giữ ghế và thanh toán sẽ được kết nối trong các module tương ứng.',
                })
              }
            >
              Về TaCine
            </button>
          </nav>
        </div>
        <div className={styles.footerBottom}>
          <span>© {new Date().getFullYear()} TaCine. Made for the love of cinema.</span>
          <span>Bản demo · Suất chiếu mô phỏng</span>
        </div>
      </footer>
      {cinemaPickerOpen && (
        <Modal title="Chọn cơ sở rạp" onClose={() => setCinemaPickerOpen(false)} className={styles.branchModal}>
          <h2>Chọn cơ sở rạp</h2>
          <p>Chọn địa điểm bạn muốn đến để xem lịch chiếu phù hợp.</p>
          <div className={styles.branchOptions}>
            {cinemas.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-label={`Chọn TaCine ${item.name}`}
                onClick={() => setCinemaId(item.id)}
              >
                <Icon name="location" />
                <span>
                  <strong>TaCine {item.name}</strong>
                  <small>{item.address}</small>
                </span>
                {preference === item.id && <Icon name="check" />}
              </button>
            ))}
          </div>
          <p className={styles.branchNote}>Địa điểm minh họa</p>
        </Modal>
      )}
      {selectedMovie && (
        <MovieDialog
          key={selectedMovie.id}
          movie={selectedMovie}
          cinemaId={cinemaId}
          day={day}
          onCinemaChange={setCinemaId}
          onDayChange={setDay}
          onClose={() => setSelectedMovie(null)}
        />
      )}
      {info && (
        <Modal title={info.title} onClose={() => setInfo(null)} className={styles.infoModal}>
          <Icon name="film" size={32} />
          <h2>{info.title}</h2>
          <p>{info.text}</p>
          <button type="button" className={styles.secondaryButton} onClick={() => setInfo(null)}>
            Đã hiểu
          </button>
        </Modal>
      )}
    </div>
  );
}
