import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../modules/auth/hooks/AuthContext.jsx';
import UserMenu from '../../modules/auth/components/UserMenu.jsx';
import Icon from '../../modules/discovery/components/Icon.jsx';
import Modal from '../../modules/discovery/components/Modal.jsx';
import { useCinemas } from '../../modules/discovery/data/mysql-discovery.js';
import styles from '../../modules/discovery/pages/HomePage.module.css';

const NavigationContext = createContext(null);
export function useSiteNavigation() {
  return useContext(NavigationContext);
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

export default function SiteHeader({ children }) {
  const headerRef = useRef(null);
  const { user, openAuthModal } = useAuth();
  const { cinemas } = useCinemas();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isHome = location.pathname === '/';
  const isCatalogue = location.pathname === '/movies';
  const isDetail = location.pathname.startsWith('/movies/');
  const activeTab = searchParams.get('status') === 'soon' ? 'soon' : 'now';
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState(() => searchParams.get('search') ?? '');
  const [preference, setPreference] = useState(readCinemaPreference);
  const [cinemaPickerOpen, setCinemaPickerOpen] = useState(() => isHome || isCatalogue || isDetail);
  const closeCinemaPicker = () => {
    setCinemaPickerOpen(false);
  };
  const cinema = cinemas.find((item) => item.id === preference) ?? cinemas[0];
  const cinemaId = cinema.id;
  const setCinemaId = (id) => {
    setPreference(id);
    rememberCinemaPreference(id);
    closeCinemaPicker();
  };

  const closeMovieSearch = () => {
    setSearch('');
    setSearchOpen(false);
    setMenuOpen(false);
  };

  useEffect(() => {
    setMenuOpen(false);
    if (!isHome && !isCatalogue) {
      setSearchOpen(false);
      setSearch('');
    }
  }, [location.pathname, isHome, isCatalogue]);

  function scrollTo(id) {
    setMenuOpen(false);
    const target = (isHome || isCatalogue) && document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else navigate('/#' + id);
  }

  return (
    <NavigationContext.Provider
      value={{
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
      }}
    >
      <div ref={headerRef} className={[styles.page, styles.topWorld].join(' ')}>
        <header className={styles.siteHeader}>
          <Link
            to="/"
            className={styles.logo}
            aria-label="TaCine Trang chủ"
            onClick={() => {
              setMenuOpen(false);
              closeMovieSearch();
              window.scrollTo({
                top: 0,
                behavior: 'smooth',
              });
            }}
          >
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
              className={isHome ? styles.activeNav : undefined}
              aria-current={isHome ? 'page' : undefined}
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
            {!user && !isHome && !isCatalogue && !isDetail && (
              <button
                type="button"
                className={styles.loginButton}
                onClick={() => {
                  setMenuOpen(false);
                  openAuthModal('register');
                }}
              >
                Đăng ký ngay
              </button>
            )}
          </nav>
          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.branchButton}
              aria-label={`Đổi cơ sở, hiện tại là ${cinema.name}`}
              aria-haspopup="dialog"
              onClick={() => {
                setMenuOpen(false);
                setCinemaPickerOpen(true);
              }}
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
                setSearchOpen(isCatalogue || !searchOpen);
                scrollTo('phim');
              }}
            >
              <Icon name="search" />
            </button>
            {user ? (
              <UserMenu key={location.pathname} />
            ) : (
              <button
                type="button"
                className={styles.loginButton}
                onClick={() => openAuthModal('login')}
              >
                Đăng nhập
              </button>
            )}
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
        {cinemaPickerOpen && (
          <Modal title="Chọn cơ sở rạp" onClose={closeCinemaPicker} className={styles.branchModal}>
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
          </Modal>
        )}
      </div>

      {children}
    </NavigationContext.Provider>
  );
}
