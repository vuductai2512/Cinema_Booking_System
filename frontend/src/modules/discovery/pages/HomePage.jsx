import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import { cinemas, movies, getDays, getShowtimes } from '../data/demo-cinema.js';
import styles from './HomePage.module.css';

const money = (value) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
const nowMovies = movies.filter((movie) => movie.status === 'now');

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
    <div
      className={`${styles.poster} ${styles[movie.tone]} ${compact ? styles.compactPoster : ''}`}
    >
      <img src={movie.image} alt="" loading="lazy" />
      <div className={styles.posterTop}>
        <span>CINEMA ORIGINAL SELECTION</span>
        <b>{movie.age}</b>
      </div>
      <div className={styles.posterTitle}>
        <span>{movie.englishTitle}</span>
        <strong>{movie.title}</strong>
        <i>{movie.tagline}</i>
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
          {movie.status === 'soon' ? (
            <div className={styles.comingSoon}>
              <Icon name="calendar" />
              <h3>Hẹn bạn ở một suất chiếu mới.</h3>
              <p>Phim chưa mở bán vé. Hãy quay lại để cập nhật lịch chiếu.</p>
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
              <h3 className={styles.timeHeading}>Suất chiếu tại {cinema.name}</h3>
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
            Lịch và phim minh họa. Chưa phát sinh đặt vé hoặc thanh toán.
          </p>
        </div>
      </div>
    </Modal>
  );
}

export default function HomePage() {
  const [cinemaId, setCinemaId] = useState(cinemas[0].id);
  const [movieId, setMovieId] = useState(nowMovies[0].id);
  const [day, setDay] = useState(getDays()[0].value);
  const [activeTab, setActiveTab] = useState('now');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [info, setInfo] = useState(null);
  const [heroIndex, setHeroIndex] = useState(0);
  const searchRef = useRef(null);
  const days = getDays();
  const location = useLocation();
  const heroMovie = nowMovies[heroIndex];
  const shownMovies = movies.filter(
    (movie) =>
      movie.status === activeTab &&
      movie.title.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')),
  );

  useEffect(() => {
    document.title = 'CINEMA — Một chạm, ngàn cảm xúc';
  }, []);
  useEffect(() => {
    if (location.pathname === '/movies') document.getElementById('phim')?.scrollIntoView();
  }, [location.pathname]);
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
      <div className={styles.topWorld}>
        <header className={styles.siteHeader}>
          <Link to="/" className={styles.logo} aria-label="CINEMA Trang chủ">
            <span>
              <Icon name="film" size={25} />
            </span>
            CINEMA<span className={styles.logoDot}>®</span>
          </Link>
          <nav
            aria-label="Điều hướng chính"
            className={`${styles.navigation} ${menuOpen ? styles.navigationOpen : ''}`}
          >
            <a
              className={styles.activeNav}
              href="#"
              onClick={(event) => {
                event.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
                setMenuOpen(false);
              }}
            >
              Trang chủ
            </a>
            <a
              href="#phim"
              onClick={(event) => {
                event.preventDefault();
                scrollTo('phim');
              }}
            >
              Phim
            </a>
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

        <section className={styles.hero} aria-label="Khám phá CINEMA">
          <div className={styles.stars} aria-hidden="true" />
          <div className={styles.lightCurtain} aria-hidden="true" />
          <div className={styles.heroOrbit} aria-hidden="true" />
          <div className={styles.heroContent}>
            <span className={styles.heroBadge}>
              <span />
              MỘT CHẠM, NGÀN CẢM XÚC
              <Icon name="sparkle" size={13} />
            </span>
            <h1>
              Màn ảnh lớn.
              <br />
              <em>Cảm xúc</em> không giới hạn.
            </h1>
            <p>
              Rời khỏi những điều quen thuộc.
              <br />
              Bước vào thế giới của những câu chuyện đáng nhớ.
            </p>
            <button type="button" className={styles.orbButton} onClick={() => openMovie(heroMovie)}>
              <Icon name="ticket" size={23} />
              <span>
                Đặt vé
                <br />
                hôm nay
              </span>
            </button>
            <div className={styles.heroMovie}>
              <span>ĐANG NỔI BẬT</span>
              <button type="button" onClick={() => openMovie(heroMovie)}>
                {heroMovie.title}
                <Icon name="play" size={12} />
              </button>
            </div>
          </div>
          <div className={`${styles.heroFact} ${styles.heroFactLeft}`}>
            <strong>
              02<span> cơ sở</span>
            </strong>
            <p>Cùng bạn, gần hơn.</p>
            <div />
            <b>05 phút</b>
            <p>Giữ ghế bạn yêu thích.</p>
          </div>
          <div className={`${styles.heroFact} ${styles.heroFactRight}`}>
            <strong>
              04<span> phòng chiếu</span>
            </strong>
            <p>Mỗi góc nhìn, một cảm xúc.</p>
            <div />
            <b>Thường & VIP</b>
            <p>Chọn trải nghiệm của bạn.</p>
          </div>
          <button
            type="button"
            className={`${styles.heroArrow} ${styles.heroArrowLeft}`}
            aria-label="Phim nổi bật trước"
            onClick={() => setHeroIndex((heroIndex - 1 + nowMovies.length) % nowMovies.length)}
          >
            <Icon name="left" size={19} />
          </button>
          <button
            type="button"
            className={`${styles.heroArrow} ${styles.heroArrowRight}`}
            aria-label="Phim nổi bật tiếp theo"
            onClick={() => setHeroIndex((heroIndex + 1) % nowMovies.length)}
          >
            <Icon name="right" size={19} />
          </button>
          <div className={styles.heroDots}>
            {nowMovies.map((movie, index) => (
              <button
                type="button"
                key={movie.id}
                className={index === heroIndex ? styles.currentDot : ''}
                aria-label={`Xem phim nổi bật ${movie.title}`}
                aria-pressed={index === heroIndex}
                onClick={() => setHeroIndex(index)}
              />
            ))}
          </div>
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
      </div>

      <main className={styles.content}>
        <section className={styles.moviesSection} id="phim">
          <div className={styles.sectionTop}>
            <div>
              <span className={styles.eyebrow}>CÂU CHUYỆN NÀO DÀNH CHO BẠN?</span>
              <h2>
                Hẹn nhau <em>trước màn ảnh.</em>
              </h2>
            </div>
            <div className={styles.movieTabs} role="group" aria-label="Trạng thái phim">
              <button
                type="button"
                aria-pressed={activeTab === 'now'}
                onClick={() => setActiveTab('now')}
              >
                Đang chiếu
              </button>
              <button
                type="button"
                aria-pressed={activeTab === 'soon'}
                onClick={() => setActiveTab('soon')}
              >
                Sắp chiếu
              </button>
            </div>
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
          <div className={styles.movieGrid}>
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
                  setActiveTab('now');
                }}
              >
                Xem tất cả phim
              </button>
            </div>
          )}
          <p className={styles.collectionNote}>
            <span />
            Những câu chuyện khác nhau. Cùng một tình yêu điện ảnh.
          </p>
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
              <span className={styles.screenCaption}>CINEMA · THE BIG SCREEN EXPERIENCE</span>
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
                  <h3>CINEMA {cinema.name}</h3>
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
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerTop}>
          <Link to="/" className={styles.logo}>
            <span>
              <Icon name="film" size={24} />
            </span>
            CINEMA<span className={styles.logoDot}>®</span>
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
                  title: 'Về CINEMA',
                  text: 'CINEMA là giao diện minh họa cho website quản lý chuỗi rạp và đặt vé xem phim. Phim, cơ sở và lịch chiếu đang sử dụng dữ liệu mẫu. Các chức năng tài khoản, giữ ghế và thanh toán sẽ được kết nối trong các module tương ứng.',
                })
              }
            >
              Về CINEMA
            </button>
          </nav>
        </div>
        <div className={styles.footerBottom}>
          <span>© {new Date().getFullYear()} CINEMA. Made for the love of cinema.</span>
          <span>Bản giao diện minh họa · Dữ liệu mẫu</span>
        </div>
      </footer>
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
