import { NavLink, Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  BookOpen,
  Bookmark,
  UserRound,
  LogOut,
  LayoutDashboard,
  Library,
  Menu,
  ChevronDown,
  ShoppingBag,
  ShoppingCart,
  Moon,
  Snowflake,
  Sun,
} from "lucide-react";
import NotificationBell from "./NotificationBell";
import Snowfall from "./Snowfall";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { assetUrl } from "../api";
import { useCart } from "../cart";
import { useTheme } from "../context/ThemeContext";

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || "")
    .join("") || "N";

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { notify } = useToast();
  const cart = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [snowEnabled, setSnowEnabled] = useState(
    () => localStorage.getItem("snowfall_enabled") !== "false",
  );
  const accountRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.avatar]);

  useEffect(() => {
    if (!accountOpen) return;

    const onPointerDown = (event) => {
      if (!accountRef.current?.contains(event.target)) setAccountOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setAccountOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [accountOpen]);

  useEffect(() => {
    if (!menuOpen) return;

    const closeOnOutside = (event) => {
      if (!event.target.closest(".mobile-menu, .main-nav")) {
        setMenuOpen(false);
      }
    };
    const closeOnScroll = () => setMenuOpen(false);
    const closeOnResize = () => {
      if (window.innerWidth > 650) setMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("mousedown", closeOnOutside);
    window.addEventListener("scroll", closeOnScroll, { passive: true });
    window.addEventListener("resize", closeOnResize);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      window.removeEventListener("scroll", closeOnScroll);
      window.removeEventListener("resize", closeOnResize);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  const closeMenus = () => {
    setAccountOpen(false);
    setMenuOpen(false);
  };

  const signOut = () => {
    logout();
    notify.info("Амжилттай гарлаа. Дараа уулзацгаая!");
    navigate("/");
    closeMenus();
  };

  const toggleSnowfall = () => {
    const next = !snowEnabled;
    localStorage.setItem("snowfall_enabled", String(next));
    setSnowEnabled(next);
  };

  return (
    <div className="app-shell">
      <Snowfall enabled={snowEnabled} />

      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <BookOpen size={21} />
            </span>
            <span>
              nomad<span className="brand-light">library</span>
            </span>
          </Link>
          <button
            className="mobile-menu"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Цэс"
          >
            <Menu />
          </button>
          <nav className={menuOpen ? "main-nav open" : "main-nav"}>
            <NavLink to="/" end onClick={closeMenus}>
              Нүүр
            </NavLink>
            <NavLink to="/library" onClick={closeMenus}>
              Номын сан
            </NavLink>
            {user && (
              <NavLink to="/my-reading" onClick={closeMenus}>
                Миний уншлага
              </NavLink>
            )}
            {user && (
              <NavLink to="/my-books" onClick={closeMenus}>
                Миний худалдан авсан ном
              </NavLink>
            )}
            {user && (
              <NavLink to="/saved" onClick={closeMenus}>
                Хадгалсан ном
              </NavLink>
            )}
            {user?.role === "admin" && (
              <NavLink to="/admin" onClick={closeMenus}>
                Удирдлага
              </NavLink>
            )}
          </nav>
          <div className="header-actions">
            <button
              type="button"
              className={
                snowEnabled
                  ? "icon-button snow-toggle active"
                  : "icon-button snow-toggle"
              }
              onClick={toggleSnowfall}
              title={snowEnabled ? "Цасыг унтраах" : "Цасыг асаах"}
              aria-label={snowEnabled ? "Цасыг унтраах" : "Цасыг асаах"}
              aria-pressed={snowEnabled}
            >
              <Snowflake size={19} />
            </button>
            <button
              type="button"
              className="icon-button theme-toggle"
              onClick={toggleTheme}
              title={theme === "dark" ? "Цайвар горим" : "Харанхуй горим"}
              aria-label={theme === "dark" ? "Цайвар горим" : "Харанхуй горим"}
              aria-pressed={theme === "dark"}
            >
              {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <Link to="/cart" className="header-cart" title="Миний сагс">
              <ShoppingCart size={19} />
              {cart.length ? <b>{cart.length}</b> : null}
            </Link>
            {user ? (
              <>
                <NotificationBell />
                <div className="account" ref={accountRef}>
                  <button
                    type="button"
                    className={
                      accountOpen ? "account-button open" : "account-button"
                    }
                    onClick={() => setAccountOpen((open) => !open)}
                    aria-haspopup="menu"
                    aria-expanded={accountOpen}
                    aria-label={`Аккаунтын цэс: ${user.name}`}
                  >
                    <span className="avatar">
                      {user.avatar && !avatarFailed ? (
                        <img
                          src={assetUrl(user.avatar)}
                          alt=""
                          onError={() => setAvatarFailed(true)}
                        />
                      ) : (
                        initials(user.name).slice(0, 1)
                      )}
                    </span>
                    <ChevronDown size={15} className="account-caret" />
                  </button>
                  {accountOpen && (
                    <div className="account-menu" role="menu">
                      <div className="account-menu-head">
                        <b>{user.name}</b>
                        <small>{user.email}</small>
                      </div>
                      <Link to="/profile" role="menuitem" onClick={closeMenus}>
                        <UserRound size={16} />
                        Профайл
                      </Link>
                      <Link
                        to="/my-reading"
                        role="menuitem"
                        onClick={closeMenus}
                      >
                        <BookOpen size={16} />
                        Миний уншлага
                      </Link>
                      <Link to="/my-books" role="menuitem" onClick={closeMenus}>
                        <ShoppingBag size={16} />
                        Миний ном
                      </Link>
                      <Link to="/saved" role="menuitem" onClick={closeMenus}>
                        <Bookmark size={16} />
                        Хадгалсан ном
                      </Link>
                      <Link
                        to="/notifications"
                        role="menuitem"
                        onClick={closeMenus}
                      >
                        <Bell size={16} />
                        Мэдэгдэл
                      </Link>
                      {user.role === "admin" && (
                        <Link to="/admin" role="menuitem" onClick={closeMenus}>
                          <LayoutDashboard size={16} />
                          Удирдлага
                        </Link>
                      )}
                      {user.role === "admin" && (
                        <Link
                          to="/admin/catalog"
                          role="menuitem"
                          onClick={closeMenus}
                        >
                          <Library size={16} />
                          Номын удирдлага
                        </Link>
                      )}
                      <button
                        type="button"
                        role="menuitem"
                        className="account-signout"
                        onClick={signOut}
                      >
                        <LogOut size={16} />
                        Гарах
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <Link className="button button-dark button-small" to="/login">
                Нэвтрэх
              </Link>
            )}
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="footer">
        <div className="footer-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <BookOpen size={18} />
            </span>
            <span>
              nomad<span className="brand-light">library</span>
            </span>
          </Link>
          <span>Унших бүртээ шинэ ертөнц нээнэ.</span>
          <span>© 2026 Nomad Library</span>
        </div>
      </footer>
    </div>
  );
}
