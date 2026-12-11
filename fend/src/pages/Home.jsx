import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Sparkles,
  Search,
  BookmarkCheck,
  Clock3,
} from "lucide-react";
import { useEffect, useState } from "react";
import api, { assetUrl, getError } from "../api";
import BookCard from "../components/BookCard";
import Loader from "../components/Loader";
import { useAuth } from "../context/AuthContext";

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [resume, setResume] = useState(null);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get("/books?limit=8")
      .then((r) => setBooks(r.data.data || []))
      .catch((e) => setError(getError(e)))
      .finally(() => setLoading(false));
  }, []);

  // "Үргэлжлүүлэн унших" болон долоо хоногийн үзүүлэлт
  useEffect(() => {
    if (!user) {
      setResume(null);
      setStats(null);
      return;
    }

    api
      .get("/reading/my-progress")
      .then((r) => {
        const next =
          (r.data.data || []).find(
            (item) => !item.isCompleted && item.volume,
          ) || null;
        setResume(next);
      })
      .catch(() => {});
    api
      .get("/reading/stats")
      .then((r) => setStats(r.data.data))
      .catch(() => {});
  }, [user]);

  const resumeTotal = resume?.totalPages || resume?.volume?.totalPages || 0;
  const resumePercent = resumeTotal
    ? Math.min(100, Math.round((resume.currentPage / resumeTotal) * 100))
    : 0;
  const resumeCover = resume?.volume?.image || resume?.book?.image;

  const submitSearch = (event) => {
    event.preventDefault();
    navigate(`/library?search=${encodeURIComponent(search.trim())}`);
  };

  return (
    <div>
      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow">
            <Sparkles size={15} /> ТАНЫ УНШИХ ОРЧИН
          </div>
          <h1>
            Номын ертөнцөд
            <br />
            <em>тавтай морил.</em>
          </h1>
          <p>
            Дуртай номоо олж, хүссэн газраасаа уншаарай. Мэдлэг бол хамгийн
            сайхан аялал.
          </p>
          <div className="hero-buttons">
            <Link to="/library" className="button button-dark">
              Ном үзэх <ArrowRight size={17} />
            </Link>
            {!user && (
              <Link to="/register" className="button button-outline">
                Бүртгүүлэх
              </Link>
            )}
          </div>
          <form className="home-search" onSubmit={submitSearch}>
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Номын нэр эсвэл зохиолчоор хайх..."
              aria-label="Номын нэр эсвэл зохиолчоор хайх"
            />
            <button type="submit" className="button button-dark">
              Хайх <ArrowRight size={16} />
            </button>
          </form>
          <div className="hero-note">
            <span className="avatar-stack">
              <i>Н</i>
              <i>Э</i>
              <i>Б</i>
            </span>
            <span>Уншигчдын нэгдэлд нэгдээрэй</span>
          </div>
        </div>
        <div className="hero-art">
          <div className="hero-sun" />
          <div className="floating-book book-one">
            <div className="book-spine" />
            <span>
              THE ART OF
              <br />
              READING
            </span>
            <small>VOL. 01</small>
          </div>
          <div className="floating-book book-two">
            <div className="book-spine" />
            <span>
              Ном оо
              <br />
              НЭЭ
            </span>
            <small>ӨДӨР БҮР</small>
          </div>
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="art-caption">
            <BookOpen size={16} /> Нэг хуудас. Шинэ боломж.
          </div>
        </div>
      </section>
      <section className="feature-strip">
        <div>
          <BookOpen />
          <span>
            <b>Цахим номын сан</b>
            <small>Номоо нэг дороос</small>
          </span>
        </div>
        <div>
          <BookmarkCheck />
          <span>
            <b>Уншсан түүх</b>
            <small>Явцаа хадгалаарай</small>
          </span>
        </div>
        <div>
          <Search />
          <span>
            <b>Хялбар хайлт</b>
            <small>Хүссэн номоо олоорой</small>
          </span>
        </div>
      </section>
      {user && (resume || stats) ? (
        <section className="section container continue-section">
          <div className="continue-band">
            {resume ? (
              <div className="continue-card">
                <div className="continue-cover">
                  {resumeCover ? (
                    <img src={assetUrl(resumeCover)} alt="" />
                  ) : (
                    <BookOpen />
                  )}
                </div>
                <div className="continue-info">
                  <div className="eyebrow">
                    <Clock3 size={14} /> ҮРГЭЛЖЛҮҮЛЭН УНШИХ
                  </div>
                  <b>{resume.book?.title || resume.volume?.title}</b>
                  <small>
                    {resume.volume?.title} · {resume.currentPage}/{resumeTotal}{" "}
                    хуудас
                  </small>
                  <div className="progress-track">
                    <span style={{ width: `${resumePercent}%` }} />
                  </div>
                  <Link
                    className="button button-dark button-small"
                    to={`/read/${resume.volume._id}`}
                  >
                    Үргэлжлүүлэх <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            ) : null}
            {stats ? (
              <div className="week-stats">
                <div className="eyebrow">
                  <Clock3 size={14} /> ЭНЭ ДОЛОО ХОНОГ
                </div>
                <div className="week-stats-row">
                  <div>
                    <b>{stats.week.minutes}</b>
                    <small>минут</small>
                  </div>
                  <div>
                    <b>{stats.week.pages}</b>
                    <small>хуудас</small>
                  </div>
                  <div>
                    <b>{stats.streak}</b>
                    <small>өдөр дараалан</small>
                  </div>
                </div>
                <div
                  className="week-bars"
                  title="Өдөр тус бүрийн уншсан хуудас"
                >
                  {stats.days.map((day) => {
                    const max = Math.max(
                      1,
                      ...stats.days.map((row) => row.pages),
                    );
                    return (
                      <i
                        key={day.day}
                        style={{ height: `${8 + (day.pages / max) * 32}px` }}
                        title={`${day.day}: ${day.pages} хуудас`}
                      />
                    );
                  })}
                </div>
                <Link className="text-link" to="/my-reading">
                  Дэлгэрэнгүй <ArrowRight size={14} />
                </Link>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
      <section className="section container">
        <div className="section-heading">
          <div>
            <div className="eyebrow">СОНГОЛТТОЙ ТАНИЛЦ</div>
            <h2>Шинээр нэмэгдсэн ном</h2>
            <p>Таны дараагийн дуртай ном энд байж магадгүй.</p>
          </div>
          <Link className="text-link" to="/library">
            Бүх ном харах <ArrowRight size={16} />
          </Link>
        </div>
        {loading ? (
          <Loader />
        ) : error ? (
          <div className="notice error">{error}</div>
        ) : books.length ? (
          <div className="book-grid">
            {books.slice(0, 4).map((b) => (
              <BookCard key={b._id} book={b} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <BookOpen size={30} />
            <h3>Одоогоор ном алга</h3>
            <p>Удахгүй шинэ ном нэмэгдэх болно.</p>
          </div>
        )}
      </section>
      <section className="quote-band">
        <span className="quote-mark">“</span>
        <p>Ном бол хүний бодлыг тэлж, ертөнцийг өөр өнцгөөс харах цонх юм.</p>
        <span className="quote-credit">— NOMAD LIBRARY</span>
      </section>
    </div>
  );
}
