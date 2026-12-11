import { useEffect, useRef, useState } from "react";
import {
  useParams,
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Layers3,
  UserRound,
  Download,
  ShoppingBag,
  FileText,
  Star,
  MessageSquare,
  Send,
  Trash2,
  Bookmark,
  ShoppingCart,
  Gift,
  ThumbsUp,
  Flag,
  BadgeCheck,
  X,
  Check,
} from "lucide-react";
import api, { assetUrl, getError } from "../api";
import { isSingleBook } from "../bookType";
import { formatPrice, priceOf } from "../price";
import { addToCart, removeFromCart, useCart } from "../cart";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useSavedBooks } from "../saved";
import CheckoutModal from "../components/CheckoutModal";
import Loader from "../components/Loader";

const Stars = ({ value = 0, size = 15 }) => (
  <span className="stars">
    {[1, 2, 3, 4, 5].map((n) => (
      <Star
        key={n}
        size={size}
        className={n <= Math.round(value) ? "star on" : "star"}
        fill={n <= Math.round(value) ? "currentColor" : "none"}
      />
    ))}
  </span>
);

export default function BookDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // "Худалдан авах" товчоос ирсэн гүнзгий холбоос (/books/:id?buy=1)
  const quickBuy = searchParams.get("buy") === "1";
  const { user } = useAuth();
  const { notify, confirm } = useToast();
  const { isSaved, toggle } = useSavedBooks();
  const [book, setBook] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [ownedIds, setOwnedIds] = useState([]);
  const [accessReady, setAccessReady] = useState(false);
  const [checkout, setCheckout] = useState(null);
  const deepLinkRef = useRef(false);
  const [pdfBusy, setPdfBusy] = useState("");
  const [reviews, setReviews] = useState([]);
  const [reviewAverage, setReviewAverage] = useState(0);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewAccess, setReviewAccess] = useState({
    canReview: false,
    loggedIn: false,
  });
  const [gift, setGift] = useState(null);
  const [giftEmail, setGiftEmail] = useState("");
  const [giftMessage, setGiftMessage] = useState("");
  const [giftBusy, setGiftBusy] = useState(false);
  const cart = useCart();
  useEffect(() => {
    api
      .get(`/books/${id}`)
      .then((r) => setBook(r.data.data))
      .catch((e) => setError(getError(e)))
      .finally(() => setLoading(false));
  }, [id]);
  const loadReviews = () =>
    api
      .get(`/reviews/book/${id}`)
      .then((r) => {
        setReviews(r.data.data || []);
        setReviewAverage(r.data.average || 0);
        setReviewAccess(r.data.access || { canReview: false, loggedIn: false });
      })
      .catch(() => setReviews([]));
  useEffect(() => {
    loadReviews();
  }, [id]);
  // Өөрийн сэтгэгдэл байвал формыг түүгээр бөглөнө
  useEffect(() => {
    const mine = user
      ? reviews.find(
          (review) =>
            String(review.user?._id || review.user) ===
            String(user._id || user.id),
        )
      : null;
    setReviewRating(mine?.rating || 0);
    setReviewComment(mine?.comment || "");
  }, [reviews, user]);
  const loadAccess = () =>
    api
      .get(`/purchases/book/${id}`)
      .then((r) => setOwnedIds(r.data.data?.purchasedVolumeIds || []))
      .catch(() => setOwnedIds([]))
      .finally(() => setAccessReady(true));
  useEffect(() => {
    if (!user) {
      setOwnedIds([]);
      setAccessReady(true);
      return;
    }
    setAccessReady(false);
    loadAccess();
  }, [id, user]);
  // Шууд авах: эхлээд дүнгийн задаргаа, промо кодтой төлбөрийн цонхыг нээнэ
  const openVolumeCheckout = (volume) => {
    if (!book || !volume) return;
    const price = priceOf(book, volume);
    setCheckout({
      title: volume.title || book.title,
      items: [
        {
          key: volume._id,
          label: volume.title || book.title,
          note: book.title,
          price,
        },
      ],
      total: price,
      endpoint: `/purchases/volume/${volume._id}`,
      removeIds: [String(volume._id)],
    });
  };
  const openBundleCheckout = () => {
    if (!book) return;

    const remaining = (book.volumes || [])
      .map((volume) => ({ volume, price: priceOf(book, volume) }))
      .filter(
        (item) => item.price > 0 && !ownedIds.includes(String(item.volume._id)),
      );

    if (remaining.length < 2) return;

    const total = remaining.reduce((sum, item) => sum + item.price, 0);
    const percent = Math.min(
      90,
      Math.max(0, Number(book.bundleDiscount ?? 15) || 0),
    );
    const saving = Math.round((total * percent) / 100);

    setCheckout({
      eyebrow: "SERIES BUNDLE",
      title: "Бүх ботиийг авах",
      items: remaining.map(({ volume, price }) => ({
        key: volume._id,
        label: volume.title,
        note: `${volume.volumeNumber}-р боть`,
        price,
      })),
      total,
      preDiscount: saving,
      preDiscountLabel: `Багцын хөнгөлөлт (${percent}%)`,
      endpoint: `/purchases/book/${id}/bundle`,
      removeIds: remaining.map((item) => String(item.volume._id)),
    });
  };
  const buy = (volume) => {
    if (!user) {
      navigate("/login", { state: { from: `/books/${id}` } });
      return;
    }
    openVolumeCheckout(volume);
  };
  const buyBundle = () => {
    if (!user) {
      navigate("/login", { state: { from: `/books/${id}` } });
      return;
    }
    openBundleCheckout();
  };
  // Төлбөр амжилттай болсны дараа эрхийг шинэчилж, сагснаас цэвэрлэнэ
  const finishCheckout = async (data) => {
    const paid = Number(data?.data?.paid ?? data?.data?.amount ?? 0);
    const message = data?.message || "Худалдан авалт амжилттай.";

    checkout?.removeIds?.forEach((volumeId) => removeFromCart(volumeId));
    setCheckout(null);
    await loadAccess();
    notify.success(
      paid ? `${message} Төлсөн дүн: ${formatPrice(paid)}.` : message,
    );
  };
  const finishGiftCheckout = (data) => {
    setCheckout(null);
    setGift(null);
    const recipientEmail = data?.data?.recipient?.email;
    const paid = Number(data?.data?.paid ?? data?.data?.amount ?? 0);
    notify.success(
      `${data?.message || "Номын бэлэг амжилттай илгээгдлээ."}${recipientEmail ? ` ${recipientEmail} хаяг руу хүргэлээ.` : ""}${paid ? ` Төлсөн дүн: ${formatPrice(paid)}.` : ""}`,
    );
  };
  // ?buy=1 холбоос: эрх ачаалсны дараа шууд төлбөрийн цонхыг нээнэ
  useEffect(() => {
    if (!quickBuy || deepLinkRef.current || loading || !book) return;

    if (!user) {
      deepLinkRef.current = true;
      navigate("/login", { state: { from: `/books/${id}?buy=1` } });
      return;
    }

    if (!accessReady) return;
    deepLinkRef.current = true;

    const payable = (book.volumes || [])
      .map((volume) => ({ volume, price: priceOf(book, volume) }))
      .filter(
        (item) => item.price > 0 && !ownedIds.includes(String(item.volume._id)),
      );

    if (isSingleBook(book) && payable[0]) openVolumeCheckout(payable[0].volume);
    else if (!isSingleBook(book) && payable.length >= 2) openBundleCheckout();
  }, [quickBuy, loading, book, user, accessReady, ownedIds]);
  const addCart = (volume, price) => {
    addToCart({
      volumeId: volume._id,
      title: volume.title,
      bookTitle: book?.title || "",
      price,
      image: volume.image || book?.image || "",
    });
    notify.success("Боть сагсанд нэмэгдлээ. Төлбөрийг сагснаас гүйцэтгэнэ.");
  };
  const inCart = (volumeId) =>
    cart.some((row) => String(row.volumeId) === String(volumeId));
  const openGift = (volume) => {
    if (!user) {
      navigate("/login", { state: { from: `/books/${id}` } });
      return;
    }
    setGift(volume);
    setGiftEmail("");
    setGiftMessage("");
  };
  const sendGift = async (event) => {
    event.preventDefault();
    if (!gift) return;

    setGiftBusy(true);

    try {
      const { data } = await api.post(`/purchases/gift/${gift._id}/validate`, {
        email: giftEmail.trim().toLowerCase(),
      });
      setCheckout({
        eyebrow: "GIFT A BOOK",
        title: "Бэлэглэх төлбөр",
        note: `${data.data.recipient.email} хаягт ном төлбөр баталгаажсаны дараа нээгдэнэ.`,
        items: [
          {
            key: gift._id,
            label: gift.title || book?.title || "Номын боть",
            note: `Хүлээн авагч: ${data.data.recipient.email}`,
            price: data.data.amount,
          },
        ],
        total: data.data.amount,
        endpoint: `/purchases/gift/${gift._id}`,
        payload: {
          email: data.data.recipient.email,
          message: giftMessage.trim(),
        },
        isGift: true,
      });
      setGift(null);
    } catch (e) {
      notify.error(getError(e));
    } finally {
      setGiftBusy(false);
    }
  };
  const voteHelpful = async (review) => {
    if (!user) {
      navigate("/login", { state: { from: `/books/${id}` } });
      return;
    }

    try {
      const { data } = await api.post(`/reviews/${review._id}/helpful`);
      setReviews((rows) =>
        rows.map((row) =>
          row._id === review._id
            ? {
                ...row,
                iVoted: data.data.voted,
                helpfulCount: data.data.helpfulCount,
              }
            : row,
        ),
      );
    } catch (e) {
      notify.error(getError(e));
    }
  };
  const reportReview = async (review) => {
    if (!user) {
      navigate("/login", { state: { from: `/books/${id}` } });
      return;
    }

    const confirmed = await confirm({
      title: "Сэтгэгдэл мэдэгдэх",
      message: "Энэ сэтгэгдлийг зохисгүй гэж админд мэдэгдэх үү?",
      confirmText: "Мэдэгдэх",
    });

    if (!confirmed) return;

    try {
      await api.post(`/reviews/${review._id}/report`, { reason: "other" });
      notify.success("Мэдэгдэл илгээгдлээ. Админ удахгүй шалгана.");
    } catch (e) {
      notify.error(getError(e));
    }
  };
  // PDF-ийг шууд холбоосоор биш, эрх шалгадаг түр токен URL-аар нээнэ
  const openPdf = async (volume) => {
    if (!user) {
      navigate("/login", { state: { from: `/books/${id}` } });
      return;
    }
    setPdfBusy(volume._id);
    try {
      const { data } = await api.get(`/reading/file-token/${volume._id}`, {
        params: { download: 1 },
      });
      window.open(assetUrl(data.data.url), "_blank", "noopener");
    } catch (e) {
      notify.error(getError(e));
    } finally {
      setPdfBusy("");
    }
  };
  const toggleSave = async () => {
    if (!book) return;

    if (!user) {
      navigate("/login", { state: { from: `/books/${id}` } });
      return;
    }

    try {
      const saved = await toggle(book._id);
      if (saved) {
        notify.success(
          "Номыг дараа уншихаар хадгаллаа. Хадгалсан ном хэсгээс үзэж болно.",
        );
      } else {
        notify.info("Ном хадгалснаас хасагдлаа.");
      }
    } catch (e) {
      notify.error(getError(e));
    }
  };
  const submitReview = async (e) => {
    e.preventDefault();

    if (!user) return;

    if (!reviewRating) {
      notify.error("Эхлээд 1-5 одны үнэлгээ сонгоно уу.");
      return;
    }

    setReviewBusy(true);

    try {
      await api.post(`/reviews/book/${id}`, {
        rating: reviewRating,
        comment: reviewComment,
      });
      await loadReviews();
      notify.success("Сэтгэгдэл амжилттай хадгалагдлаа.");
    } catch (err) {
      notify.error(getError(err));
    } finally {
      setReviewBusy(false);
    }
  };
  const removeReview = async () => {
    const confirmed = await confirm({
      title: "Сэтгэгдэл устгах",
      message: "Өөрийн сэтгэгдлийг устгах уу?",
      confirmText: "Устгах",
    });

    if (!confirmed) return;

    setReviewBusy(true);

    try {
      await api.delete(`/reviews/book/${id}`);
      await loadReviews();
      notify.info("Сэтгэгдэл устгагдлаа.");
    } catch (err) {
      notify.error(getError(err));
    } finally {
      setReviewBusy(false);
    }
  };
  if (loading) return <Loader />;
  if (error)
    return (
      <div className="container page-section">
        <div className="notice error">{error}</div>
        <Link to="/library" className="text-link">
          Номын сан руу буцах
        </Link>
      </div>
    );
  const volumes = book.volumes || [];
  const single = isSingleBook(book);
  const saved = isSaved(book._id);
  const singleVolume = single ? volumes[0] || null : null;
  const singlePrice = singleVolume ? priceOf(book, singleVolume) : 0;
  const singleOwned =
    !!singleVolume && ownedIds.includes(String(singleVolume._id));
  const singleLocked = !!singleVolume && singlePrice > 0 && !singleOwned;
  const singlePages =
    (singleVolume && singleVolume.totalPages) || book.totalPages || 0;
  const volumePrices = volumes.map((v) => priceOf(book, v));
  const minPrice = volumePrices.length ? Math.min(...volumePrices) : 0;
  const maxPrice = volumePrices.length ? Math.max(...volumePrices) : 0;
  const priceLabel = single
    ? singlePrice > 0
      ? formatPrice(singlePrice)
      : "Үнэгүй унших"
    : maxPrice === 0
      ? "Үнэгүй унших"
      : minPrice === maxPrice
        ? `Боть тутмын ${formatPrice(minPrice)}`
        : `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`;
  const myReview = user
    ? reviews.find(
        (review) =>
          String(review.user?._id || review.user) ===
          String(user._id || user.id),
      ) || null
    : null;
  const bundlePercent = Math.min(
    90,
    Math.max(0, Number(book.bundleDiscount ?? 15) || 0),
  );
  const paidVolumes = volumes
    .map((v) => ({ volume: v, price: priceOf(book, v) }))
    .filter((item) => item.price > 0);
  const remainingPaid = paidVolumes.filter(
    (item) => !ownedIds.includes(String(item.volume._id)),
  );
  const bundleBase = remainingPaid.reduce((sum, item) => sum + item.price, 0);
  const bundleSaving = Math.round((bundleBase * bundlePercent) / 100);
  const showBundle = !single && remainingPaid.length >= 2;
  const canReview = Boolean(reviewAccess?.canReview);
  const isMine = (review) =>
    String(review.user?._id || review.user) ===
    String(user?._id || user?.id || "");
  return (
    <section className="container page-section">
      <Link to="/library" className="back-link">
        <ArrowLeft size={16} /> Номын сан
      </Link>
      <div className="book-detail">
        <div className="detail-cover">
          {book.image ? (
            <img src={assetUrl(book.image)} alt={book.title} />
          ) : (
            <div className="book-cover placeholder-cover">
              <BookOpen size={46} />
            </div>
          )}
        </div>
        <div className="detail-copy">
          <div className="detail-tags">
            <span className="category-pill">{book.category || "Ерөнхий"}</span>
            <span
              className={single ? "type-badge single" : "type-badge series"}
            >
              {single ? "Бие даасан ном" : `${volumes.length} боть`}
            </span>
            <button
              type="button"
              className={saved ? "save-detail active" : "save-detail"}
              onClick={toggleSave}
            >
              <Bookmark size={14} fill={saved ? "currentColor" : "none"} />
              {saved ? "Хадгалсан" : "Дараа уншихаар хадгалах"}
            </button>
          </div>
          <h1>{book.title}</h1>
          <div className="author-line">
            <UserRound size={17} />
            {book.author}
          </div>
          <p className="description">
            {book.description ||
              "Энэ номын тайлбар одоогоор нэмэгдээгүй байна."}
          </p>
          <div className="detail-stats">
            {single ? (
              <span>
                <FileText size={17} />
                Ганц PDF файл
              </span>
            ) : (
              <span>
                <Layers3 size={17} />
                {volumes.length ? `${volumes.length} боть` : "Ботьгүй"}
              </span>
            )}
            <span>
              <BookOpen size={17} />
              Цахим уншлага
            </span>
            {single && singlePages > 0 && (
              <span>
                <FileText size={17} />
                {singlePages} хуудас
              </span>
            )}
            <span className="detail-price">{priceLabel}</span>
          </div>
        </div>
      </div>
      <div className="volume-section">
        {single ? (
          <>
            <div className="section-heading compact">
              <div>
                <div className="eyebrow">Бие даасан ном</div>
                <h2>Уншиж эхлэх</h2>
              </div>
            </div>
            {singleVolume ? (
              <div className="single-book-panel">
                <div className="single-book-icon">
                  <FileText size={28} />
                </div>
                <div className="single-book-info">
                  <small>PDF НОМ</small>
                  <b>{book.title}</b>
                  <span>
                    {singleVolume.pdfOriginalName || "PDF файл"}
                    {singlePages ? ` · ${singlePages} хуудас` : ""}
                  </span>
                </div>
                <div className="single-book-price">
                  <small>{singleOwned ? "ТӨЛӨВ" : "ҮНЭ"}</small>
                  <b>
                    {singleOwned
                      ? "Худалдан авсан"
                      : singlePrice > 0
                        ? formatPrice(singlePrice)
                        : "Үнэгүй"}
                  </b>
                </div>
                <div className="single-book-actions">
                  {singleLocked ? (
                    <>
                      <Link
                        className="button button-outline button-small"
                        to={`/read/${singleVolume._id}`}
                      >
                        Уншиж үзэх
                      </Link>
                      <button
                        className="button button-dark button-small"
                        onClick={() => buy(singleVolume)}
                      >
                        <ShoppingBag size={15} /> Худалдаж авах
                      </button>
                      <button
                        type="button"
                        className="button button-outline button-small"
                        onClick={() => addCart(singleVolume, singlePrice)}
                        disabled={inCart(singleVolume._id)}
                      >
                        <ShoppingCart size={15} />
                        {inCart(singleVolume._id) ? "Сагсанд байна" : "Сагсанд"}
                      </button>
                      <button
                        type="button"
                        className="button button-outline button-small"
                        onClick={() => openGift(singleVolume)}
                      >
                        <Gift size={15} /> Бэлэглэх
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="button button-outline button-small"
                        onClick={() => openPdf(singleVolume)}
                        disabled={pdfBusy === singleVolume._id}
                      >
                        <Download size={15} />
                        {pdfBusy === singleVolume._id ? "Нээж байна..." : "PDF"}
                      </button>
                      <Link
                        className="button button-dark button-small"
                        to={`/read/${singleVolume._id}`}
                      >
                        Унших <span>→</span>
                      </Link>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="empty-state small-empty">
                <BookOpen />
                <p>Энэ номд PDF хараахан хавсаргаагүй байна.</p>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="section-heading compact">
              <div>
                <div className="eyebrow">Уншиж эхлэх</div>
                <h2>Ботиуд</h2>
              </div>
              <span className="muted">{volumes.length} боть</span>
            </div>
            {showBundle ? (
              <div className="bundle-band">
                <div className="bundle-icon">
                  <Layers3 size={22} />
                </div>
                <div className="bundle-copy">
                  <b>Бүх ботиийг авах · {bundlePercent}% хөнгөлөлт</b>
                  <small>
                    Үлдсэн {remainingPaid.length} боть:{" "}
                    {formatPrice(bundleBase)} →{" "}
                    {formatPrice(Math.max(0, bundleBase - bundleSaving))}
                    {bundleSaving > 0
                      ? ` · ${formatPrice(bundleSaving)} хэмнэнэ`
                      : ""}
                  </small>
                </div>
                <button
                  type="button"
                  className="button button-dark button-small"
                  onClick={buyBundle}
                >
                  <Layers3 size={15} /> Бүх ботиийг авах
                </button>
              </div>
            ) : null}
            {volumes.length ? (
              <div className="volume-list">
                {volumes.map((v) => {
                  const price = priceOf(book, v);
                  const owned = ownedIds.includes(String(v._id));
                  const locked = price > 0 && !owned;
                  return (
                    <div className="volume-row" key={v._id}>
                      {v.image ? (
                        <img
                          className="volume-thumb"
                          src={assetUrl(v.image)}
                          alt={v.title}
                        />
                      ) : (
                        <div className="volume-icon">
                          <BookOpen />
                        </div>
                      )}
                      <div className="volume-info">
                        <b>
                          {v.title}
                          {v.totalPages ? (
                            <span className="volume-pages">
                              {v.totalPages} хуудас
                            </span>
                          ) : null}
                        </b>
                        <small>
                          {v.volumeNumber}-р боть ·{" "}
                          {v.pdfOriginalName || "PDF ном"}
                        </small>
                      </div>
                      <span
                        className={
                          locked ? "volume-price" : "volume-price free"
                        }
                      >
                        {locked
                          ? formatPrice(price)
                          : owned
                            ? "Худалдан авсан"
                            : "Үнэгүй"}
                      </span>
                      {locked ? (
                        <>
                          <Link
                            className="button button-outline button-small"
                            to={`/read/${v._id}`}
                          >
                            Уншиж үзэх
                          </Link>
                          <button
                            className="button button-dark button-small"
                            onClick={() => buy(v)}
                          >
                            <ShoppingBag size={15} /> Худалдаж авах
                          </button>
                          <button
                            type="button"
                            className="icon-button wide-icon"
                            title={
                              inCart(v._id) ? "Сагсанд байна" : "Сагсанд нэмэх"
                            }
                            onClick={() => addCart(v, price)}
                            disabled={inCart(v._id)}
                          >
                            {inCart(v._id) ? (
                              <Check size={15} />
                            ) : (
                              <ShoppingCart size={15} />
                            )}
                          </button>
                          <button
                            type="button"
                            className="icon-button wide-icon"
                            title="Өөр хүнд бэлэглэх"
                            onClick={() => openGift(v)}
                          >
                            <Gift size={15} />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="button button-outline button-small"
                            onClick={() => openPdf(v)}
                            disabled={pdfBusy === v._id}
                          >
                            <Download size={15} />
                            {pdfBusy === v._id ? "Нээж байна..." : "PDF"}
                          </button>
                          <Link
                            className="button button-dark button-small"
                            to={`/read/${v._id}`}
                          >
                            Унших <span>→</span>
                          </Link>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state small-empty">
                <BookOpen />
                <p>Энэ номд боть хараахан нэмэгдээгүй байна.</p>
              </div>
            )}
          </>
        )}
      </div>
      <div className="review-section">
        <div className="section-heading compact">
          <div>
            <div className="eyebrow">READER REVIEWS</div>
            <h2>Сэтгэгдэл ба үнэлгээ</h2>
          </div>
          <span className="muted">{reviews.length} сэтгэгдэл</span>
        </div>
        <div className="review-summary">
          <div className="review-score">
            <b>{reviews.length ? reviewAverage : "—"}</b>
            <Stars value={reviewAverage} />
            <small>
              {reviews.length
                ? `${reviews.length} уншигчийн үнэлгээ`
                : "Үнэлгээ хараахан алга"}
            </small>
          </div>
          <p>
            Сэтгэгдэл, үнэлгээг номын дор хаяж нэг ботийг уншсан уншигчид
            үлдээдэг. Бусдын сэтгэгдлийг хэн ч харж болно.
          </p>
        </div>
        {user && !canReview && !myReview ? (
          <div className="review-locked">
            <BookOpen size={17} />
            <span>
              Сэтгэгдэл үлдээхийн тулд энэ номын дор хаяж нэг ботийг унших
              шаардлагатай. Ном худалдан авсны дараа сэтгэгдэл бичих боломжтой
              болно.
            </span>
          </div>
        ) : null}
        {user && (canReview || myReview) ? (
          <form className="review-form" onSubmit={submitReview}>
            <div className="review-form-head">
              <b>{myReview ? "Өөрийн сэтгэгдэл" : "Сэтгэгдэл үлдээх"}</b>
              <span className="review-pick">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    type="button"
                    key={n}
                    className={n <= reviewRating ? "active" : ""}
                    onClick={() => setReviewRating(n)}
                    title={`${n} од`}
                  >
                    <Star
                      size={19}
                      fill={n <= reviewRating ? "currentColor" : "none"}
                    />
                  </button>
                ))}
              </span>
            </div>
            <textarea
              rows="3"
              maxLength="1000"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Номын тухай бодол, сэтгэгдлээ бичнэ үү..."
            />
            <div className="review-form-actions">
              <button
                className="button button-dark button-small"
                disabled={reviewBusy || !reviewRating}
              >
                <Send size={15} />
                {reviewBusy
                  ? "Хадгалж байна..."
                  : myReview
                    ? "Сэтгэгдэл шинэчлэх"
                    : "Сэтгэгдэл илгээх"}
              </button>
              {myReview && (
                <button
                  type="button"
                  className="button button-outline button-small"
                  onClick={removeReview}
                  disabled={reviewBusy}
                >
                  <Trash2 size={15} /> Устгах
                </button>
              )}
            </div>
          </form>
        ) : !user ? (
          <div className="review-login">
            <MessageSquare size={17} />
            <span>Сэтгэгдэл үлдээхийн тулд нэвтэрнэ үү.</span>
            <Link
              to="/login"
              state={{ from: `/books/${id}` }}
              className="text-link"
            >
              Нэвтрэх
            </Link>
          </div>
        ) : null}
        {reviews.length ? (
          <div className="review-list">
            {reviews.map((review) => (
              <div className="review-item" key={review._id}>
                <div className="review-item-head">
                  <div className="review-author">
                    <span className="review-avatar">
                      {(review.user?.name || "Уншигч")
                        .trim()
                        .charAt(0)
                        .toUpperCase()}
                    </span>
                    <span>
                      <b>
                        {review.user?.name || "Уншигч"}
                        {isMine(review) ? (
                          <em className="review-mine">Та</em>
                        ) : null}
                      </b>
                      <small>
                        {new Date(review.updatedAt).toLocaleDateString("mn-MN")}
                        {review.verified ? (
                          <span className="verified-badge">
                            <BadgeCheck size={12} /> Худалдан авсан
                          </span>
                        ) : null}
                      </small>
                    </span>
                  </div>
                  <Stars value={review.rating} size={14} />
                </div>
                {review.comment && <p>{review.comment}</p>}
                <div className="review-item-foot">
                  <button
                    type="button"
                    className={
                      review.iVoted ? "review-action active" : "review-action"
                    }
                    onClick={() => voteHelpful(review)}
                    disabled={isMine(review)}
                    title={
                      isMine(review)
                        ? "Өөрийн сэтгэгдэлд санал өгөх боломжгүй"
                        : "Тус болсон уу?"
                    }
                  >
                    <ThumbsUp size={13} /> Тус болсон
                    {review.helpfulCount ? ` (${review.helpfulCount})` : ""}
                  </button>
                  {!isMine(review) ? (
                    <button
                      type="button"
                      className="review-action"
                      onClick={() => reportReview(review)}
                    >
                      <Flag size={13} /> Мэдэгдэх
                    </button>
                  ) : (
                    <span className="review-note">
                      Дээрх формаар засварлаж болно
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state small-empty">
            <MessageSquare />
            <p>Одоогоор сэтгэгдэл байхгүй. Эхний сэтгэгдлийг та үлдээгээрэй.</p>
          </div>
        )}
      </div>
      {gift ? (
        <div className="modal-backdrop" onClick={() => setGift(null)}>
          <form
            className="modal gift-modal"
            onClick={(event) => event.stopPropagation()}
            onSubmit={sendGift}
          >
            <div className="modal-head">
              <div>
                <div className="eyebrow">GIFT A BOOK</div>
                <h2>Бэлэглэх</h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setGift(null)}
                aria-label="Хаах"
              >
                <X size={18} />
              </button>
            </div>
            <p className="gift-hint">
              <b>{gift.title}</b> · {formatPrice(priceOf(book, gift))}
            </p>
            <label className="field-label">
              Хүлээн авагчийн email
              <input
                type="email"
                required
                value={giftEmail}
                onChange={(event) => setGiftEmail(event.target.value)}
                placeholder="friend@example.com"
              />
            </label>
            <label className="field-label">
              Бэлгийн мессеж (сонголтоор)
              <textarea
                rows="3"
                maxLength="300"
                value={giftMessage}
                onChange={(event) => setGiftMessage(event.target.value)}
                placeholder="Уншиж байгаарай..."
              />
            </label>
            <button
              type="submit"
              className="button button-dark full-button"
              disabled={giftBusy || !giftEmail.trim()}
            >
              <ShoppingBag size={15} />
              {giftBusy ? "Шалгаж байна..." : "Төлбөр үргэлжлүүлэх"}
            </button>
            <small className="gift-note">
              Хүлээн авагч бүртгэлтэй байх шаардлагатай. Төлбөр төлөгдсөний
              дараа бэлэг хүлээн авагчид нээгдэнэ.
            </small>
          </form>
        </div>
      ) : null}
      <CheckoutModal
        open={Boolean(checkout)}
        eyebrow={checkout?.eyebrow}
        title={checkout?.title}
        items={checkout?.items || []}
        total={checkout?.total || 0}
        preDiscount={checkout?.preDiscount || 0}
        preDiscountLabel={checkout?.preDiscountLabel}
        endpoint={checkout?.endpoint}
        payload={checkout?.payload}
        note={checkout?.note}
        onClose={() => setCheckout(null)}
        onSuccess={checkout?.isGift ? finishGiftCheckout : finishCheckout}
      />
    </section>
  );
}
