import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Sparkles,
  Search,
  BookmarkCheck,
  Clock3,
  Tag,
  ArrowDownUp,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import api, { assetUrl, getError } from "../api";
import BookCard from "../components/BookCard";
import Loader from "../components/Loader";
import { useAuth } from "../context/AuthContext";
import { lowestPriceOf } from "../price";
import FilterMenu from "../components/FilterMenu";

const HOME_PRICES = [
  { value: "all", label: "Бүх ном" },
  { value: "free", label: "Үнэгүй" },
  { value: "paid", label: "Төлбөртэй" },
];

const HOME_SORTS = [
  { value: "newest", label: "Шинээр нэмэгдсэн" },
  { value: "popular", label: "Хамгийн их уншигдсан" },
  { value: "price-asc", label: "Үнэ: багаас их" },
  { value: "price-desc", label: "Үнэ: ихээс бага" },
  { value: "title", label: "Нэрээр (А-Я)" },
];

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState("");
  const [price, setPrice] = useState("all");
  const [sort, setSort] = useState("newest");
  const [category, setCategory] = useState("");
  const [categoryList, setCategoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [resume, setResume] = useState(null);
  const [stats, setStats] = useState(null);
  const newBooksRef = useRef(null);
  const [carouselPaused, setCarouselPaused] = useState(false);

  useEffect(() => {
    api
      .get("/books?limit=50")
      .then((r) => setBooks(r.data.data || []))
      .catch((e) => setError(getError(e)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api
      .get("/categories")
      .then((r) =>
        setCategoryList(
          (r.data.data || []).map((item) => item.name).filter(Boolean),
        ),
      )
      .catch(() => setCategoryList([]));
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
  const searchValue = search.trim().toLocaleLowerCase("mn");
  let filteredBooks = searchValue
    ? books.filter((book) =>
        [book.title, book.author]
          .filter(Boolean)
          .some((value) => value.toLocaleLowerCase("mn").includes(searchValue)),
      )
    : [...books];

  if (category) {
    filteredBooks = filteredBooks.filter(
      (book) => (book.category?.trim() || "Ерөнхий") === category,
    );
  }

  filteredBooks = filteredBooks.filter((book) => {
    const bookPrice = lowestPriceOf(book);
    if (price === "free") return bookPrice === 0;
    if (price === "paid") return bookPrice > 0;
    return true;
  });

  filteredBooks = [...filteredBooks].sort((first, second) => {
    if (sort === "price-asc")
      return lowestPriceOf(first) - lowestPriceOf(second);
    if (sort === "price-desc")
      return lowestPriceOf(second) - lowestPriceOf(first);
    if (sort === "title")
      return (first.title || "").localeCompare(second.title || "", "mn");
    return 0;
  });

  const libraryParams = new URLSearchParams();
  if (search.trim()) libraryParams.set("search", search.trim());
  if (price !== "all") libraryParams.set("price", price);
  if (sort !== "newest") libraryParams.set("sort", sort);
  if (category) libraryParams.set("category", category);
  const libraryHref = `/library${libraryParams.size ? `?${libraryParams.toString()}` : ""}`;

  useEffect(() => {
    if (carouselPaused || !filteredBooks.length) return;

    const track = newBooksRef.current;
    if (!track) return;

    const timer = window.setInterval(() => {
      const maxScroll = track.scrollWidth - track.clientWidth;
      if (maxScroll <= 1) return;

      if (track.scrollLeft >= maxScroll - 4) {
        track.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        const card = track.querySelector(".book-card");
        const gap = 25;
        const step = card ? card.getBoundingClientRect().width + gap : 220;
        track.scrollBy({ left: step, behavior: "smooth" });
      }
    }, 3000);

    return () => window.clearInterval(timer);
  }, [carouselPaused, filteredBooks.length]);

  const submitSearch = (event) => {
    event.preventDefault();
    navigate(libraryHref);
  };

  return (
    <div>
      <section className="section container new-books-section">
        <form className="home-search-toolbar" onSubmit={submitSearch}>
          <label className="home-search home-search-top">
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Номын нэр эсвэл зохиолчоор хайх..."
              aria-label="Номын нэр эсвэл зохиолчоор хайх"
            />
            {search && (
              <button
                type="button"
                className="home-search-clear"
                onClick={() => setSearch("")}
                aria-label="Хайлтыг цэвэрлэх"
              >
                Арилгах
              </button>
            )}
          </label>
          <FilterMenu
            icon={<Tag size={17} />}
            value={category}
            options={[
              { value: "", label: "Бүх ангилал" },
              ...categoryList.map((name) => ({ value: name, label: name })),
            ]}
            onChange={setCategory}
            label="Ангиллын шүүлтүүр"
          />
          <FilterMenu
            icon={<Tag size={17} />}
            value={price}
            options={HOME_PRICES}
            onChange={setPrice}
            label="Үнийн шүүлтүүр"
          />
          <FilterMenu
            icon={<ArrowDownUp size={17} />}
            value={sort}
            options={HOME_SORTS}
            onChange={setSort}
            label="Эрэмбийн шүүлтүүр"
          />
        </form>
        <div className="section-heading">
          <div>
            <div className="eyebrow">СОНГОЛТТОЙ ТАНИЛЦ</div>
            <h2>Шинээр нэмэгдсэн ном</h2>
            <p>Таны дараагийн дуртай ном энд байж магадгүй.</p>
          </div>
          <Link className="text-link" to={libraryHref}>
            Бүх ном харах <ArrowRight size={16} />
          </Link>
        </div>
        {loading ? (
          <Loader />
        ) : error ? (
          <div className="notice error">{error}</div>
        ) : filteredBooks.length ? (
          <div
            className="book-carousel home-book-carousel"
            ref={newBooksRef}
            onMouseEnter={() => setCarouselPaused(true)}
            onMouseLeave={() => setCarouselPaused(false)}
            onTouchStart={() => setCarouselPaused(true)}
            onTouchEnd={() => setCarouselPaused(false)}
          >
            {filteredBooks.slice(0, 8).map((b) => (
              <BookCard key={b._id} book={b} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <BookOpen size={30} />
            <h3>
              {searchValue
                ? "Хайлтад тохирох ном олдсонгүй"
                : "Одоогоор ном алга"}
            </h3>
            <p>
              {searchValue
                ? "Өөр нэр эсвэл зохиолчоор хайж үзнэ үү."
                : "Удахгүй шинэ ном нэмэгдэх болно."}
            </p>
          </div>
        )}
      </section>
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
      <section className="quote-band">
        <span className="quote-mark">“</span>
        <p>Ном бол хүний бодлыг тэлж, ертөнцийг өөр өнцгөөс харах цонх юм.</p>
        <span className="quote-credit">— NOMAD LIBRARY</span>
      </section>
    </div>
  );
}
