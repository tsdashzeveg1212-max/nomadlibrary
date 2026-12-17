import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ArrowDownUp,
  Tag,
} from "lucide-react";
import api, { getError } from "../api";
import BookCard from "../components/BookCard";
import Loader from "../components/Loader";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useSavedBooks } from "../saved";
import FilterMenu from "../components/FilterMenu";

const PAGE_SIZE = 50;

const SORTS = [
  { value: "newest", label: "Шинээр нэмэгдсэн" },
  { value: "popular", label: "Хамгийн их уншигдсан" },
  { value: "price-asc", label: "Үнэ: багаас их" },
  { value: "price-desc", label: "Үнэ: ихээс бага" },
  { value: "title", label: "Нэрээр (А-Я)" },
];

const PRICES = [
  { value: "all", label: "Бүх ном" },
  { value: "free", label: "Үнэгүй" },
  { value: "paid", label: "Төлбөртэй" },
];

function BookShelf({ category, books, isSaved, onToggleSave }) {
  const trackRef = useRef(null);
  const [canScroll, setCanScroll] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const updateScrollState = () => {
      const maxScroll = track.scrollWidth - track.clientWidth;
      setCanScroll(maxScroll > 1);
      setAtStart(track.scrollLeft <= 1);
      setAtEnd(track.scrollLeft >= maxScroll - 1);
    };

    updateScrollState();
    const observer = new ResizeObserver(updateScrollState);
    observer.observe(track);
    return () => observer.disconnect();
  }, [books.length]);

  const scroll = (direction) => {
    trackRef.current?.scrollBy({
      left: direction * trackRef.current.clientWidth * 0.8,
      behavior: "smooth",
    });
  };

  return (
    <section className="book-shelf" aria-label={`${category} номын ангилал`}>
      <div className="book-shelf-heading">
        <h2>{category}</h2>
        {canScroll && (
          <div className="carousel-controls">
            <button
              type="button"
              className="carousel-arrow"
              onClick={() => scroll(-1)}
              disabled={atStart}
              aria-label={`${category} номыг зүүн тийш гүйлгэх`}
              title="Өмнөх номууд"
            >
              <ChevronLeft size={19} />
            </button>
            <button
              type="button"
              className="carousel-arrow"
              onClick={() => scroll(1)}
              disabled={atEnd}
              aria-label={`${category} номыг баруун тийш гүйлгэх`}
              title="Дараагийн номууд"
            >
              <ChevronRight size={19} />
            </button>
          </div>
        )}
      </div>
      <div
        className="book-carousel"
        ref={trackRef}
        onScroll={() => {
          const track = trackRef.current;
          if (!track) return;
          const maxScroll = track.scrollWidth - track.clientWidth;
          setAtStart(track.scrollLeft <= 1);
          setAtEnd(track.scrollLeft >= maxScroll - 1);
        }}
      >
        {books.map((book) => (
          <BookCard
            key={book._id}
            book={book}
            saved={isSaved(book._id)}
            onToggleSave={onToggleSave}
          />
        ))}
      </div>
    </section>
  );
}

export default function Library() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { notify } = useToast();
  const { isSaved, toggle } = useSavedBooks();

  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState(
    () => new URLSearchParams(location.search).get("search") || "",
  );
  const [term, setTerm] = useState("");
  const initialParams = new URLSearchParams(location.search);
  const [sort, setSort] = useState(initialParams.get("sort") || "newest");
  const [price, setPrice] = useState(initialParams.get("price") || "all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState(initialParams.get("category") || "");
  const [categoryList, setCategoryList] = useState([]);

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

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setSearch(params.get("search") || "");
    setPrice(params.get("price") || "all");
    setSort(params.get("sort") || "newest");
    setCategory(params.get("category") || "");
  }, [location.search]);

  // Хайлтыг бичих бүрт биш, 400мс зогссоны дараа илгээнэ
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Шүүлтүүр өөрчлөгдөхөд эхний хуудас руу буцаана
  useEffect(() => {
    setPage(1);
  }, [term, sort, price, category]);

  useEffect(() => {
    let alive = true;
    setLoading(true);

    api
      .get("/books", {
        params: {
          search: term || undefined,
          category: category || undefined,
          sort,
          price,
          page,
          limit: PAGE_SIZE,
        },
      })
      .then((r) => {
        if (!alive) return;
        const rows = r.data.data || [];
        setBooks(rows);
        setTotal(r.data.pagination?.total ?? rows.length);
        setTotalPages(Math.max(1, r.data.pagination?.totalPages || 1));
        setError("");
      })
      .catch((e) => {
        if (alive) setError(getError(e));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [term, sort, price, category, page]);

  const booksByCategory = books.reduce((groups, book) => {
    const categoryName = book.category?.trim() || "Ерөнхий";
    if (!groups.has(categoryName)) groups.set(categoryName, []);
    groups.get(categoryName).push(book);
    return groups;
  }, new Map());
  const categoryOrder = [];
  for (const book of books) {
    const categoryName = book.category?.trim() || "Ерөнхий";
    if (!categoryOrder.includes(categoryName)) categoryOrder.push(categoryName);
  }

  const updateFilterParams = (key, value, fallback) => {
    const params = new URLSearchParams(location.search);
    if (value === fallback) params.delete(key);
    else params.set(key, value);
    navigate({ search: params.toString() ? `?${params.toString()}` : "" });
  };

  const onToggleSave = async (bookId) => {
    try {
      const saved = await toggle(bookId);
      if (saved)
        notify.success(
          "Номыг дараа уншихаар хадгаллаа. Хадгалсан ном хэсгээс үзэж болно.",
        );
      else notify.info("Ном хадгалснаас хасагдлаа.");
    } catch (e) {
      notify.error(getError(e));
    }
  };

  const pageNumbers = [];
  for (let index = 1; index <= totalPages; index += 1) {
    if (index === 1 || index === totalPages || Math.abs(index - page) <= 1) {
      pageNumbers.push(index);
    } else if (pageNumbers[pageNumbers.length - 1] !== "…") {
      pageNumbers.push("…");
    }
  }

  return (
    <section className="container page-section library-page">
      <div className="library-toolbar">
        <label className="search-box">
          <Search size={19} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Номын нэр эсвэл зохиогчоор хайх..."
          />
          {search && <button onClick={() => setSearch("")}>Арилгах</button>}
        </label>
        <FilterMenu
          icon={<Tag size={17} />}
          value={category}
          options={[
            { value: "", label: "Бүх ангилал" },
            ...categoryList.map((name) => ({ value: name, label: name })),
          ]}
          onChange={(value) => {
            setCategory(value);
            updateFilterParams("category", value, "");
          }}
          label="Ангиллын шүүлтүүр"
        />
        <FilterMenu
          icon={<Tag size={17} />}
          value={price}
          options={PRICES}
          onChange={(value) => {
            setPrice(value);
            updateFilterParams("price", value, "all");
          }}
          label="Үнийн шүүлтүүр"
        />
        <FilterMenu
          icon={<ArrowDownUp size={17} />}
          value={sort}
          options={SORTS}
          onChange={(value) => {
            setSort(value);
            updateFilterParams("sort", value, "newest");
          }}
          label="Эрэмбийн шүүлтүүр"
        />
      </div>

      <div className="results-line">
        <span>
          {loading ? "Хайж байна..." : `${total} ном олдлоо`}
          {!loading && totalPages > 1 ? ` · ${page}/${totalPages} хуудас` : ""}
        </span>
      </div>

      {loading ? (
        <Loader />
      ) : error ? (
        <div className="notice error">{error}</div>
      ) : books.length ? (
        <>
          <div className="book-shelves">
            {categoryOrder.map((categoryName) => (
              <BookShelf
                key={categoryName}
                category={categoryName}
                books={booksByCategory.get(categoryName)}
                isSaved={isSaved}
                onToggleSave={user ? onToggleSave : undefined}
              />
            ))}
          </div>
          {totalPages > 1 && (
            <nav className="pagination" aria-label="Хуудаслалт">
              <button
                type="button"
                className="page-button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <ChevronLeft size={16} />
              </button>
              {pageNumbers.map((item, index) =>
                item === "…" ? (
                  <span className="page-gap" key={`gap-${index}`}>
                    …
                  </span>
                ) : (
                  <button
                    type="button"
                    key={item}
                    className={`page-button${item === page ? " active" : ""}`}
                    onClick={() => setPage(item)}
                  >
                    {item}
                  </button>
                ),
              )}
              <button
                type="button"
                className="page-button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                <ChevronRight size={16} />
              </button>
            </nav>
          )}
        </>
      ) : (
        <div className="empty-state">
          <BookOpen size={32} />
          <h3>Ном олдсонгүй</h3>
          <p>Хайлтын үг эсвэл шүүлтүүрээ өөрчлөөд дахин оролдоно уу.</p>
        </div>
      )}
    </section>
  );
}
