import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/hooks/AuthContext.jsx';
import { useSiteNavigation } from '../../../shared/components/SiteHeader.jsx';
import Icon from '../components/Icon.jsx';
import TrailerButton from '../components/TrailerModal.jsx';
import Modal from '../components/Modal.jsx';
import { movies, getDays } from '../data/demo-cinema.js';
import { useCinemaShowtimes, useGenres, useMovieCatalogue } from '../data/mysql-discovery.js';
import styles from './HomePage.module.css';

const money = (value) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
const nowMovies = movies.filter((movie) => movie.status === 'now');
const featuredMovieIds = ['bat-ca-ba-tay', 'me-min', 'wildwood'];

const promotions = [
  {
    id: 'duo-combo',
    label: 'Combo bắp nước',
    title: 'Combo bắp nước TaCine',
    detail: 'Thưởng thức bắp rang và nước ngọt với 3 lựa chọn hấp dẫn.',
    terms: 'Solo: 59.000 ₫ • Duo: 99.000 ₫ • Group: 169.000 ₫',
    image: '/images/tacine-combo.png',
    accent: 'Từ 59.000 ₫',
  },
  {
    id: 'weekday-offer',
    label: 'Ưu đãi giữa tuần',
    title: 'Thứ Tư đi xem phim',
    detail: 'Vé ghế thường đồng giá 69.000 ₫ cho suất chiếu thứ Tư.',
    terms: 'Không cộng dồn với ưu đãi khác.',
    image: '/images/tacine-wednesday.png',
    accent: '69.000 ₫',
  },
];

const movieCampaigns = nowMovies
  .filter((movie) => movie.banner)
  .map((movie) => ({
    id: movie.id,
    label: movie.title,
    image: movie.banner,
    movie,
  }));
const campaigns = [movieCampaigns[0], ...promotions, ...movieCampaigns.slice(1)];

function HomeCampaigns({ onMovie, headerRef, suspended }) {
  const sectionRef = useRef(null);
  useLayoutEffect(() => {
    const header = headerRef.current;
    const section = sectionRef.current;
    const measure = () => {
      section.style.setProperty('--header-height', header.offsetHeight + 'px');
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, [headerRef]);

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
      ref={sectionRef}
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
        <article className={styles.campaignSlide} key={campaign.id} aria-label={campaign.label}>
          <div className={styles.heroMedia}>
            {campaign.image ? (
              <>
                {!campaign.movie && (
                  <img className={styles.heroBackdrop} src={campaign.image} alt="" />
                )}
                <img
                  className={campaign.movie ? styles.heroFilm : styles.heroAd}
                  src={campaign.image}
                  alt={campaign.movie?.title ?? campaign.terms}
                  fetchPriority={active === 0 ? 'high' : 'auto'}
                />
              </>
            ) : (
              <div className={styles.heroOffer}>
                <span>{campaign.label}</span>
                <strong>{campaign.accent}</strong>
                <p>{campaign.detail}</p>
              </div>
            )}
          </div>
          <div className={styles.heroActions}>
            <h2>{campaign.movie?.title ?? campaign.title}</h2>
            {campaign.movie ? (
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => onMovie(campaign.movie)}
              >
                <Icon name="ticket" size={18} />
                Xem lịch chiếu
              </button>
            ) : (
              <Link className={styles.primaryButton} to="/movies">
                <Icon name="ticket" size={18} />
                Đặt ngay
              </Link>
            )}
          </div>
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
      {movie.image && <img src={movie.image} alt="" loading="lazy" />}
      <div className={styles.posterTop}>
        <b aria-label={`Phân loại ${movie.age}`}>{movie.age}</b>
      </div>
    </div>
  );
}

function MovieDetailPage({ movie, cinemas, cinemaId, day, onCinemaChange, onDayChange }) {
  const [selected, setSelected] = useState('');
  const [bookingNotice, setBookingNotice] = useState('');
  const { user, openAuthModal } = useAuth();
  const navigate = useNavigate();
  const days = getDays();
  const { times, loading, error, demo, retry } = useCinemaShowtimes(movie, cinemaId, day);
  const selectedTime = times.find((time) => time.id === selected && !time.expired && !time.soldOut);
  const cinema = cinemas.find((item) => item.id === cinemaId) ?? cinemas[0];
  return (
    <section className={styles.movieDetailPage}>
      <div className={styles.breadcrumb}>
        <Link to="/">Trang chủ</Link>
        <span>›</span>
        <Link to={movie.status === 'soon' ? '/movies?status=soon' : '/movies'}>
          {movie.status === 'soon' ? 'Phim sắp chiếu' : 'Phim đang chiếu'}
        </Link>
        <span>›</span>
        <strong>{movie.title}</strong>
      </div>
      <div className={styles.movieDialog}>
        <div className={styles.dialogPoster}>
          <Poster movie={movie} />
        </div>
        <div className={styles.dialogContent}>
          <span className={styles.eyebrow}>
            {movie.status === 'soon' ? 'SẮP KHỞI CHIẾU' : 'PHIM ĐANG CHIẾU'}
          </span>
          <h1>{movie.title}</h1>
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
                <time dateTime={movie.releaseDate}>
                  {movie.releaseDate.split('-').reverse().join('/')}
                </time>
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
            <TrailerButton url={movie.trailerUrl} title={movie.title} />
            {movie.sourceUrl && (
              <a href={movie.sourceUrl} target="_blank" rel="noreferrer">
                Nguồn thông tin phim
              </a>
            )}
          </div>
          {movie.status === 'soon' && !movie.hasFutureShowtimes ? (
            <div className={styles.comingSoon}>
              <Icon name="calendar" />
              <h3>Phim sắp khởi chiếu</h3>
              <p>TaCine chưa có lịch chiếu cho phim này.</p>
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
              {movie.databaseId && (
                <label className={styles.moreDates}>
                  Chọn ngày khác
                  <input
                    type="date"
                    min={days[0].value}
                    max="2099-12-31"
                    value={day}
                    onChange={(event) => {
                      if (!event.target.value || !event.target.validity.valid) return;
                      onDayChange(event.target.value);
                      setSelected('');
                    }}
                  />
                </label>
              )}
              <h3 className={styles.timeHeading}>
                Suất chiếu tại {cinema?.name}
                {cinema?.address ? ` — ${cinema.address}` : ''}
              </h3>
              {demo && <p role="status">Lịch chiếu tham khảo. Vui lòng kiểm tra lại khi có kết nối.</p>}
              {bookingNotice && (
                <p role="alert" className={styles.noTimes}>
                  {bookingNotice}
                </p>
              )}
              <div className={styles.showtimes}>
                {times.map((time) => (
                  <button
                    type="button"
                    key={time.id}
                    disabled={time.expired || time.soldOut}
                    aria-pressed={selected === time.id}
                    onClick={() => {
                      setBookingNotice('');
                      setSelected(time.id);
                    }}
                  >
                    <b>
                      {time.time}
                      {time.endTimeLabel ? `–${time.endTimeLabel}` : ''}
                    </b>
                    <span>
                      {time.expired
                        ? 'Đã bắt đầu'
                        : time.soldOut
                          ? 'Hết ghế'
                          : `${time.room}${Number.isFinite(time.availableSeats) ? ` · Còn ${time.availableSeats} ghế` : ''}`}
                    </span>
                  </button>
                ))}
              </div>
              {loading && <p role="status">Đang tải suất chiếu…</p>}
              {error && (
                <p role="alert" className={styles.noTimes}>
                  {error}{' '}
                  <button type="button" className={styles.secondaryButton} onClick={retry}>
                    Thử lại
                  </button>
                </p>
              )}
              {!loading && !error && times.every((time) => time.expired) && (
                <p role="status" className={styles.noTimes}>
                  Không có suất còn mở vào ngày đã chọn.
                </p>
              )}
              <div className={styles.dialogCheckout}>
                <div>
                  <span>
                    {selectedTime
                      ? `${selectedTime.roomName ?? selectedTime.room} · Thường ${money(selectedTime.price)}${selectedTime.vipPrice ? ` · VIP ${money(selectedTime.vipPrice)}` : ''}`
                      : 'Giá vé từ'}
                  </span>
                  <strong>
                    {times.length ? money(selectedTime?.price ?? times[0].price) : '—'}
                  </strong>
                </div>
                <button
                  type="button"
                  className={styles.primaryButton}
                  disabled={!selectedTime}
                  onClick={() => {
                    if (
                      !selectedTime ||
                      (selectedTime.startTime && Date.parse(selectedTime.startTime) <= Date.now())
                    ) {
                      setSelected('');
                      setBookingNotice('Suất chiếu đã bắt đầu. Vui lòng chọn suất khác.');
                      return;
                    }
                    if (selectedTime.soldOut) {
                      setSelected('');
                      setBookingNotice('Suất chiếu này đã hết ghế.');
                      return;
                    }
                    const bookingUrl = `/booking?showtimeId=${encodeURIComponent(selectedTime.id)}`;

                    if (!user) {
                      openAuthModal('login', {
                        redirectTo: bookingUrl,
                        message: 'Vui lòng đăng nhập để tiếp tục chọn ghế.',
                      });
                      return;
                    }
                    navigate(bookingUrl, {
                      state: {
                        cinema: selectedTime.cinema ?? {
                          id: cinema?.databaseId ?? cinema?.id,
                          code: cinema?.code ?? cinema?.id,
                          name: cinema?.name,
                          address: cinema?.address,
                        },
                        room: selectedTime.roomInfo ?? {
                          code: selectedTime.room,
                          name: selectedTime.roomName,
                        },
                        movieTitle: movie.title,
                        startTime: selectedTime.startTime,
                        endTime: selectedTime.endTime,
                      },
                    });
                  }}
                >
                  <Icon name="ticket" size={18} />
                  {user ? 'Chọn ghế' : 'Đăng nhập để chọn ghế'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const {
    headerRef,
    cinemas,
    cinemaId,
    setCinemaId,
    cinemaPickerOpen,
    search,
    setSearch,
    searchOpen,
    setSearchOpen,
    closeMovieSearch,
    scrollTo,
  } = useSiteNavigation();
  const genres = useGenres();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isCatalogue = location.pathname === '/movies';
  const { movieCode } = useParams();
  const isMovieDetail = Boolean(movieCode);
  const activeTab = searchParams.get('status') === 'soon' ? 'soon' : 'now';
  const filterGenreId = isCatalogue ? (searchParams.get('genreId') ?? '') : '';
  const filterCinemaId = isCatalogue ? (searchParams.get('cinemaId') ?? '') : '';
  const filterDate = isCatalogue ? (searchParams.get('date') ?? '') : '';

  const {
    catalogue,
    live,
    loading: moviesLoading,
  } = useMovieCatalogue(
    isCatalogue
      ? {
          search,
          genreId: filterGenreId,
          cinemaId: filterCinemaId,
          date: filterDate,
        }
      : {},
  );
  const bookableMovies = catalogue.filter(
    (movie) => movie.status === 'now' || movie.hasFutureShowtimes,
  );
  const [selectedMovieCode, setMovieId] = useState(nowMovies[0].id);
  const movieId =
    bookableMovies.find((movie) => movie.id === selectedMovieCode)?.id ??
    bookableMovies[0]?.id ??
    '';
  const [day, setDay] = useState(() => searchParams.get('date') || getDays()[0].value);
  const selectedMovie = catalogue.find((movie) => String(movie.id) === movieCode);
  useEffect(() => {
    if (isMovieDetail) {
      window.scrollTo({
        top: 0,
        behavior: 'instant',
      });
    }
  }, [movieCode, isMovieDetail]);
  const [info, setInfo] = useState(null);
  const searchRef = useRef(null);
  const days = getDays();
  const showFeatured = !isCatalogue && !searchOpen;
  const query = search.trim().toLocaleLowerCase('vi');
  const hasServerFilters = Boolean(
    isCatalogue && live && (filterGenreId || filterCinemaId || filterDate),
  );
  const shownMovies = showFeatured
    ? featuredMovieIds.map((id) => bookableMovies.find((movie) => movie.id === id)).filter(Boolean)
    : hasServerFilters
      ? catalogue
      : catalogue.filter(
          (movie) =>
            movie.status === activeTab && movie.title.toLocaleLowerCase('vi').includes(query),
        );

  const updateCatalogueFilter = (patch) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, val] of Object.entries(patch)) {
      if (val) next.set(key, String(val));
      else next.delete(key);
    }
    next.delete('page');
    setSearchParams(next);
  };

  useEffect(() => {
    document.title = 'TaCine — Một chạm, ngàn cảm xúc';
  }, []);
  useEffect(() => {
    if (!isMovieDetail && location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    } else if (isCatalogue) document.getElementById('phim')?.scrollIntoView();
  }, [isCatalogue, isMovieDetail, location.hash, location.key]);
  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen, isMovieDetail]);
  const openMovie = (movie) => {
    const currentFilm = catalogue.find((item) => item.id === movie?.id);

    if (!currentFilm) return;

    const selectedDay =
      currentFilm.hasFutureShowtimes && day < currentFilm.releaseDate
        ? currentFilm.releaseDate
        : day;

    setSearchOpen(false);
    setDay(selectedDay);

    navigate(`/movies/${encodeURIComponent(currentFilm.id)}?date=${selectedDay}`);
  };
  const openPromotion = (offer) => {
    setInfo({ title: offer.title, text: `${offer.detail} ${offer.terms}` });
  };

  return (
    <div className={styles.page}>
      <main className={styles.homeMain}>
        {isMovieDetail ? (
          moviesLoading ? (
            <p className={styles.movieDetailPage} role="status">
              Đang tải thông tin phim...
            </p>
          ) : selectedMovie ? (
            <MovieDetailPage
              key={movieCode}
              movie={selectedMovie}
              cinemas={cinemas}
              cinemaId={cinemaId}
              day={day}
              onCinemaChange={setCinemaId}
              onDayChange={setDay}
            />
          ) : (
            <section className={styles.movieDetailPage}>
              <h1>Không tìm thấy phim</h1>
              <Link to="/movies">Quay lại danh sách phim</Link>
            </section>
          )
        ) : (
          <>
            {!isCatalogue && (
              <HomeCampaigns
                onMovie={openMovie}
                headerRef={headerRef}
                suspended={Boolean(cinemaPickerOpen || info)}
              />
            )}
            <div className={styles.content}>
              <section className={styles.bookingSection} id="dat-ve" aria-label="Đặt vé nhanh">
                <form
                  className={styles.bookingBar}
                  onSubmit={(event) => {
                    event.preventDefault();
                    openMovie(bookableMovies.find((movie) => movie.id === movieId));
                  }}
                >
                  <div className={styles.bookingIntro}>
                    <Icon name="ticket" size={23} />
                    <strong>Đặt vé nhanh</strong>
                  </div>
                  <CinemaSelect
                    label="Cơ sở"
                    icon="location"
                    value={cinemaId}
                    onChange={setCinemaId}
                  >
                    {cinemas.map((cinema) => (
                      <option key={cinema.id} value={cinema.id}>
                        {cinema.name}
                      </option>
                    ))}
                  </CinemaSelect>
                  <CinemaSelect label="Bộ phim" icon="film" value={movieId} onChange={setMovieId}>
                    {bookableMovies.map((movie) => (
                      <option key={movie.id} value={movie.id}>
                        {movie.title}
                      </option>
                    ))}
                  </CinemaSelect>
                  <CinemaSelect label="Ngày chiếu" icon="calendar" value={day} onChange={setDay}>
                    {!days.some((item) => item.value === day) && (
                      <option value={day}>{day.split('-').reverse().join('/')}</option>
                    )}
                    {days.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}, {item.short}
                      </option>
                    ))}
                  </CinemaSelect>
                  <button type="submit" className={styles.quickBook} disabled={!movieId}>
                    <Icon name="search" size={18} />
                    Tìm suất chiếu
                  </button>
                </form>
              </section>

              <section
                className={
                  showFeatured
                    ? `${styles.moviesSection} ${styles.featuredMovies}`
                    : styles.moviesSection
                }
                id="phim"
              >
                <div className={styles.sectionTop}>
                  <div>
                    <h1 className={styles.movieHeading}>
                      Phim{' '}
                      <em>
                        {showFeatured
                          ? 'nổi bật'
                          : activeTab === 'now'
                            ? 'đang chiếu'
                            : 'sắp chiếu'}
                      </em>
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
                {isCatalogue && (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '12px',
                      marginBottom: '20px',
                      padding: '14px 16px',
                      background: '#ffffff',
                      border: '1px solid #dce3ef',
                      borderRadius: '14px',
                      alignItems: 'center',
                    }}
                    aria-label="Bộ lọc phim nâng cao"
                  >
                    <input
                      ref={searchRef}
                      type="search"
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        updateCatalogueFilter({ search: event.target.value.trim() });
                      }}
                      placeholder="Tìm theo tên phim..."
                      aria-label="Tìm theo tên phim"
                      style={{
                        flex: '1 1 200px',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e6',
                      }}
                    />
                    <select
                      aria-label="Lọc theo thể loại"
                      value={filterGenreId}
                      onChange={(event) => updateCatalogueFilter({ genreId: event.target.value })}
                      style={{
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e6',
                      }}
                    >
                      <option value="">Tất cả thể loại</option>
                      {genres.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Lọc theo cơ sở"
                      value={filterCinemaId}
                      onChange={(event) => updateCatalogueFilter({ cinemaId: event.target.value })}
                      style={{
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e6',
                      }}
                    >
                      <option value="">Tất cả cơ sở</option>
                      {cinemas.map((item) => (
                        <option key={item.id} value={item.databaseId ?? item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      aria-label="Lọc theo ngày chiếu"
                      min={days[0].value}
                      value={filterDate}
                      onChange={(event) => updateCatalogueFilter({ date: event.target.value })}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e6',
                      }}
                    />
                    {(search || filterGenreId || filterCinemaId || filterDate) && (
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => {
                          setSearch('');
                          setSearchParams(activeTab === 'soon' ? { status: 'soon' } : {});
                        }}
                      >
                        Xóa bộ lọc
                      </button>
                    )}
                  </div>
                )}
                {searchOpen && !isCatalogue && (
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
                <div
                  className={
                    showFeatured ? `${styles.movieGrid} ${styles.featuredGrid}` : styles.movieGrid
                  }
                >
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
                          {movie.status === 'soon' && !movie.hasFutureShowtimes
                            ? 'Xem thông tin'
                            : 'Đặt vé'}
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
              </section>
            </div>

            {!isCatalogue && (
              <section className={styles.offersSection} id="uu-dai" aria-labelledby="offer-heading">
                <div className={styles.content}>
                  <div className={styles.sectionTop}>
                    <h2 id="offer-heading">Combo và ưu đãi</h2>
                  </div>
                  <div className={styles.offerGrid}>
                    {promotions.map((offer) => (
                      <article className={styles.offerCard} key={offer.id}>
                        {offer.image ? (
                          <img src={offer.image} alt="" loading="lazy" />
                        ) : (
                          <div className={styles.offerTicket} aria-hidden="true">
                            <Icon name="ticket" size={30} />
                            <strong>{offer.accent}</strong>
                          </div>
                        )}
                        <div className={styles.offerDetails}>
                          <h3>{offer.title}</h3>
                          <p>{offer.detail}</p>
                          <button
                            type="button"
                            aria-label={`Xem chi tiết ${offer.title}`}
                            onClick={() => openPromotion(offer)}
                          >
                            Xem chi tiết
                            <Icon name="right" size={16} />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            )}

            <div className={styles.content}>
              <section className={styles.cinemasSection} id="he-thong-rap">
                <div className={styles.sectionTop}>
                  <h2>Hệ thống rạp</h2>
                </div>
                <div className={styles.cinemaGrid}>
                  {cinemas.map((cinema) => (
                    <article className={styles.cinemaCard} key={cinema.id}>
                      <div className={styles.cinemaArt} aria-hidden="true">
                        <Icon name="film" size={40} />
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
            </div>
          </>
        )}
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerTop}>
          <Link
            to="/"
            className={styles.logo}
            aria-label="TaCine Trang chủ"
            onClick={() => {
              closeMovieSearch();
              window.scrollTo({
                top: 0,
                behavior: 'smooth',
              });
            }}
          >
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
                  text: 'Khám phá phim, tra cứu lịch chiếu và đặt vé tại các cụm rạp TaCine. Bạn có thể xem lại vé đã đặt trong mục Vé của tôi.',
                })
              }
            >
              Về TaCine
            </button>
          </nav>
        </div>
        <div className={styles.footerBottom}>
          <span>© {new Date().getFullYear()} TaCine. Made for the love of cinema.</span>
        </div>
      </footer>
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
