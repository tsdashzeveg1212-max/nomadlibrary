import { Link } from "react-router-dom";
import { BookOpen, Layers3, Bookmark, ShoppingBag } from "lucide-react";
import { assetUrl } from "../api";
import { lowestPriceOf } from "../price";
import { isSingleBook } from "../bookType";

export default function BookCard({
  book,
  saved = false,
  onToggleSave,
  onQuickBuy,
}) {
  const price = lowestPriceOf(book);
  const volumeLabel = isSingleBook(book)
    ? "Бие даасан ном"
    : `${book.volumeCount ?? 0} боть`;
  const priceLabel =
    price > 0
      ? book.volumeCount > 1
        ? `${price.toLocaleString()} ₮-өөс`
        : `${price.toLocaleString()} ₮`
      : "Үнэгүй";
  return (
    <Link to={`/books/${book._id}`} className="book-card">
      <div className="book-cover-wrap">
        {book.image ? (
          <img
            className="book-cover"
            src={assetUrl(book.image)}
            alt={book.title}
          />
        ) : (
          <div className="book-cover placeholder-cover">
            <BookOpen size={38} />
            <span>
              NOMAD
              <br />
              LIBRARY
            </span>
          </div>
        )}
        <span className="cover-category">{book.category || "Ерөнхий"}</span>
        {onToggleSave && (
          <button
            type="button"
            className={saved ? "save-toggle active" : "save-toggle"}
            title={saved ? "Хадгалснаас хасах" : "Дараа уншихаар хадгалах"}
            aria-label={saved ? "Хадгалснаас хасах" : "Дараа уншихаар хадгалах"}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleSave(book._id);
            }}
          >
            <Bookmark size={15} fill={saved ? "currentColor" : "none"} />
          </button>
        )}
        <span className={price > 0 ? "cover-price" : "cover-price free"}>
          {priceLabel}
        </span>
      </div>
      <div className="book-card-info">
        <h3>{book.title}</h3>
        <p>{book.author}</p>
        <div className="book-meta">
          <span>
            <Layers3 size={14} />
            {volumeLabel}
          </span>
          <span>
            Дэлгэрэнгүй <span aria-hidden>↗</span>
          </span>
        </div>
        {onQuickBuy && (
          <button
            type="button"
            className="quick-buy"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onQuickBuy(book);
            }}
          >
            <ShoppingBag size={13} /> Худалдан авах
          </button>
        )}
      </div>
    </Link>
  );
}
