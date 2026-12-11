import { useEffect, useRef, useState } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Highlighter,
  Maximize,
  Minimize,
  Minus,
  Moon,
  NotebookPen,
  PanelRight,
  Plus,
  Save,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import api, { assetUrl, getError } from "../api";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { removeFromCart } from "../cart";
import CheckoutModal from "../components/CheckoutModal";
import Loader from "../components/Loader";

GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

const ZOOM_KEY = "reader_zoom";
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;
const DAY_KEY = () => {
  const date = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const KIND_META = {
  bookmark: { label: "Хавчуурга", icon: Bookmark },
  highlight: { label: "Онцлолт", icon: Highlighter },
  note: { label: "Тэмдэглэл", icon: NotebookPen },
};

export default function Reader() {
  const { volumeId } = useParams();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { notify, confirm } = useToast();
  const location = useLocation();
  const restart = new URLSearchParams(location.search).get("restart") === "1";

  const [volume, setVolume] = useState(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [access, setAccess] = useState(null);
  const [showPayment, setShowPayment] = useState(false);

  const [pdfDocument, setPdfDocument] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(true);
  const [pdfError, setPdfError] = useState("");
  // PDF-ийн эрхтэй холбоос: худалдан авсан бол 30 мин хүчинтэй токентой, эс бөгөөс зөвхөн урьдчилан үзэх файл
  const [pdfSource, setPdfSource] = useState("");

  // Унших тохиргоо
  const [zoom, setZoom] = useState(() => {
    const saved = Number(localStorage.getItem(ZOOM_KEY));
    return Number.isFinite(saved) && saved >= ZOOM_MIN && saved <= ZOOM_MAX
      ? saved
      : 1;
  });
  const dark = theme === "dark";
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Тэмдэглэл
  const [panelOpen, setPanelOpen] = useState(false);
  const [annotations, setAnnotations] = useState([]);
  const [noteBusy, setNoteBusy] = useState(false);
  const [draft, setDraft] = useState(null);

  const [resumePage, setResumePage] = useState(0);
  const [progressLoaded, setProgressLoaded] = useState(false);

  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const renderTaskRef = useRef(null);
  const renderTokenRef = useRef(0);
  const resumedRef = useRef(false);
  const pageRef = useRef(1);

  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  useEffect(() => {
    localStorage.setItem(ZOOM_KEY, String(zoom));
  }, [zoom]);

  useEffect(() => {
    api
      .get(`/volumes/${volumeId}`)
      .then((r) => {
        setVolume(r.data.data);
        setTotal(r.data.data?.totalPages || 0);
      })
      .catch((e) => setError(getError(e)));
  }, [volumeId]);

  useEffect(() => {
    api
      .get(`/purchases/volume/${volumeId}`)
      .then((r) => setAccess(r.data.data))
      .catch((e) => setError(getError(e)));
  }, [volumeId]);

  // Сүүлийн хадгалсан хуудсыг татаж, PDF ачаалагдсаны дараа тэр хуудсаас эхэлнэ
  useEffect(() => {
    let cancelled = false;
    api
      .get(`/reading/progress/volume/${volumeId}`)
      .then((r) => {
        const saved = Number(r.data?.data?.currentPage || 0);
        if (!cancelled && saved > 1) setResumePage(saved);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setProgressLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [volumeId]);

  useEffect(() => {
    if (!pdfDocument || !access || !progressLoaded || resumedRef.current)
      return;
    resumedRef.current = true;
    if (restart || resumePage < 2 || Number(page) !== 1) return;
    // Төлбөр төлөөгүй бол зөвхөн үзлэгийн хуудас хүртэл эхлүүлнэ
    const paid = !access.requiresPayment || access.purchased;
    const limit = paid
      ? pdfDocument.numPages
      : Math.min(
          access.previewPages ?? volume?.previewPages ?? 10,
          pdfDocument.numPages,
        );
    const start = Math.min(resumePage, limit);
    if (start < 2) return;
    setPage(start);
    notify.info(`Сүүлийн хадгалсан ${start}-р хуудаснаас үргэлжлүүллээ.`);
  }, [pdfDocument, resumePage, restart, access, volume, progressLoaded, page]);

  useEffect(() => {
    if (!volumeId || !access) return;
    let cancelled = false;
    const paid = !access.requiresPayment || access.purchased;
    const load = async () => {
      try {
        if (paid) {
          const { data } = await api.get(`/reading/file-token/${volumeId}`);
          if (!cancelled) setPdfSource(assetUrl(data.data.url));
        } else if (!cancelled) {
          setPdfSource(assetUrl(`/api/reading/preview/${volumeId}`));
        }
      } catch (e) {
        if (!cancelled) {
          setPdfError(getError(e));
          setPdfLoading(false);
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [volumeId, access]);

  useEffect(() => {
    if (Number(volume?.totalPages) > 0) setTotal(Number(volume.totalPages));
  }, [volume]);

  useEffect(() => {
    if (!pdfSource) return;
    let cancelled = false;
    const loadingTask = getDocument(pdfSource);
    setPdfLoading(true);
    setPdfError("");
    loadingTask.promise
      .then((doc) => {
        if (cancelled) {
          doc.destroy();
          return;
        }
        setPdfDocument(doc);
        setTotal((current) => (Number(current) > 0 ? current : doc.numPages));
        setPdfLoading(false);
      })
      .catch((e) => {
        if (!cancelled) {
          setPdfError(e?.message || "PDF файл ачаалж чадсангүй.");
          setPdfLoading(false);
        }
      });
    return () => {
      cancelled = true;
      loadingTask.destroy();
    };
  }, [pdfSource]);

  // PDF-ийн хуудсыг зөвхөн canvas дээр дүрс болгон зурна.
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!pdfDocument || !canvas || !stage) return;

    let disposed = false;
    let timer = null;

    const renderPage = async () => {
      const token = ++renderTokenRef.current;

      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {}
        renderTaskRef.current = null;
      }

      try {
        const pdfPage = await pdfDocument.getPage(Number(page));
        if (disposed || token !== renderTokenRef.current) return;

        const baseViewport = pdfPage.getViewport({ scale: 1 });
        const availableWidth = Math.max(280, stage.clientWidth - 40);
        const availableHeight = Math.max(300, stage.clientHeight - 78);
        const fitScale = Math.min(
          availableWidth / baseViewport.width,
          availableHeight / baseViewport.height,
        );
        const scale = Math.max(0.2, fitScale * zoom);
        const viewport = pdfPage.getViewport({ scale });
        const context = canvas.getContext("2d", { alpha: false });
        const outputScale = window.devicePixelRatio || 1;

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const task = pdfPage.render({
          canvasContext: context,
          viewport,
          transform:
            outputScale !== 1
              ? [outputScale, 0, 0, outputScale, 0, 0]
              : undefined,
        });
        renderTaskRef.current = task;
        await task.promise;
        if (renderTaskRef.current === task) renderTaskRef.current = null;
        if (disposed || token !== renderTokenRef.current) return;
      } catch (e) {
        if (renderTaskRef.current) renderTaskRef.current = null;
        if (disposed || e?.name === "RenderingCancelledException") return;
        setPdfError(e?.message || "Хуудсыг зурж чадсангүй.");
      }
    };

    renderPage();
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(renderPage, 150);
    });
    observer.observe(stage);

    return () => {
      disposed = true;
      clearTimeout(timer);
      observer.disconnect();
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {}
        renderTaskRef.current = null;
      }
    };
  }, [pdfDocument, page, zoom]);

  const loadAnnotations = () =>
    api
      .get(`/notes/volume/${volumeId}`)
      .then((r) => setAnnotations(r.data.data || []))
      .catch(() => setAnnotations([]));

  useEffect(() => {
    loadAnnotations();
  }, [volumeId]);

  // Бүтэн дэлгэц
  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // Уншилтын минут бүртгэл — зөвхөн таб идэвхтэй үед
  useEffect(() => {
    if (!pdfDocument || !volume) return;

    let seconds = 0;
    const flush = () => {
      const amount = seconds;
      seconds = 0;
      if (amount < 10) return;
      api
        .post("/reading/session", {
          volumeId: volume._id,
          seconds: amount,
          page: Number(pageRef.current) || 1,
          day: DAY_KEY(),
        })
        .catch(() => {});
    };

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") seconds += 15;
      if (seconds >= 60) flush();
    }, 15000);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };

    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      flush();
    };
  }, [pdfDocument, volume]);

  const paidAccess = !access?.requiresPayment || access?.purchased;
  const previewPages = access?.previewPages ?? volume?.previewPages ?? 10;
  const purchaseRequired =
    access?.requiresPayment && Number(page) > previewPages;
  const effectivePrice = access?.price ?? volume?.price ?? 0;
  const pageLimit = paidAccess
    ? Number(total) > 0
      ? Number(total)
      : 9999
    : previewPages;

  function changeZoom(direction) {
    setZoom((current) => {
      const next = Number((current + direction * 0.2).toFixed(2));
      return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next));
    });
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else sectionRef.current?.requestFullscreen?.().catch(() => {});
  }

  function nextPage() {
    if (!paidAccess && Number(page) >= previewPages) {
      setShowPayment(true);
      return;
    }
    setPage((current) => Math.min(pageLimit, Math.max(1, Number(current) + 1)));
  }

  function previousPage() {
    setPage((current) => Math.max(1, Number(current) - 1));
  }

  const save = async () => {
    if (!volume) return;
    setSaving(true);
    try {
      await api.post("/reading/progress", {
        book: volume.book?._id || volume.book,
        volume: volume._id,
        currentPage: Number(page),
        totalPages: Number(total),
      });
      notify.success("Уншсан хуудас амжилттай хадгалагдлаа.");
    } catch (e) {
      notify.error(getError(e));
    } finally {
      setSaving(false);
    }
  };

  const finishBook = async () => {
    if (!volume) return;
    const totalNum = Number(total) || 0;
    const lastPage = totalNum > 0 ? totalNum : Math.max(1, Number(page) || 1);
    setSaving(true);
    try {
      await api.post("/reading/progress", {
        book: volume.book?._id || volume.book,
        volume: volume._id,
        currentPage: lastPage,
        totalPages: totalNum || lastPage,
        completed: true,
      });
      setPage(lastPage);
      notify.success(
        "Уншиж дууссан гэж тэмдэглэлээ. Миний уншлага хэсэгт нэмэгдлээ.",
      );
    } catch (e) {
      notify.error(getError(e));
    } finally {
      setSaving(false);
    }
  };

  // Төлбөр амжилттай болсны дараа ботийн эрхийг дахин татна
  const finishPayment = async () => {
    try {
      const r = await api.get(`/purchases/volume/${volumeId}`);
      setAccess(r.data.data);
    } catch {
      // эрх татах нь ялаагүй ч уншихыг дахин үүсгэхэд дахин шалгагдана
    }
    // Сагсанд байсан бол давхардахаас сэргийлж хасна
    removeFromCart(volumeId);
    setShowPayment(false);
    notify.success("Төлбөр амжилттай. Одоо бүх хуудсыг уншиж болно.");
  };

  const saveAnnotation = async (payload) => {
    if (!volume) return;
    setNoteBusy(true);
    try {
      await api.post("/notes", {
        volumeId: volume._id,
        page: Number(page),
        ...payload,
      });
      await loadAnnotations();
      setDraft(null);
      notify.success(
        payload.kind === "bookmark"
          ? "Хавчуурга хадгалагдлаа."
          : "Тэмдэглэл хадгалагдлаа.",
      );
    } catch (e) {
      notify.error(getError(e));
    } finally {
      setNoteBusy(false);
    }
  };

  const addBookmark = () =>
    saveAnnotation({ kind: "bookmark", page: Number(pageRef.current) });

  const removeAnnotation = async (annotation) => {
    const ok = await confirm({
      title: "Тэмдэглэл устгах",
      message: "Энэ тэмдэглэлийг устгах уу?",
      confirmText: "Устгах",
    });
    if (!ok) return;
    try {
      await api.delete(`/notes/${annotation._id}`);
      setAnnotations((prev) =>
        prev.filter((item) => item._id !== annotation._id),
      );
      notify.info("Тэмдэглэл устгагдлаа.");
    } catch (e) {
      notify.error(getError(e));
    }
  };

  // Товчлуурын удирдлага
  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = event.target?.tagName;
      if (
        ["INPUT", "TEXTAREA", "SELECT"].includes(tag) ||
        event.target?.isContentEditable
      ) {
        return;
      }

      const key = event.key;
      const lower = key.toLowerCase();

      if ((event.metaKey || event.ctrlKey) && ["c", "p", "s"].includes(lower)) {
        event.preventDefault();
        return;
      }

      if (key === "ArrowRight" || key === "PageDown") {
        event.preventDefault();
        nextPage();
      } else if (key === "ArrowLeft" || key === "PageUp") {
        event.preventDefault();
        previousPage();
      } else if (key === "+" || key === "=") {
        changeZoom(1);
      } else if (key === "-") {
        changeZoom(-1);
      } else if (key === "0") {
        setZoom(1);
      } else if (lower === "f") {
        toggleFullscreen();
      } else if (lower === "d") {
        toggleTheme();
      } else if (lower === "b") {
        addBookmark();
      } else if (lower === "n") {
        setPanelOpen((value) => !value);
      } else if (key === "Escape") {
        setPanelOpen(false);
        setDraft(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (error)
    return (
      <div className="container page-section">
        <div className="notice error">{error}</div>
      </div>
    );
  if (!volume) return <Loader />;

  const pageAnnotations = annotations.filter(
    (item) => Number(item.page) === Number(page),
  );
  const highlightRects = pageAnnotations.filter(
    (item) => item.rects?.length && item.kind !== "bookmark",
  );

  return (
    <section
      ref={sectionRef}
      className={dark ? "reader-page reader-dark" : "reader-page"}
    >
      <div className="reader-top">
        <Link to={`/books/${volume.book?._id || ""}`} className="back-link">
          <ArrowLeft size={16} /> Ном руу буцах
        </Link>
        <div className="reader-title">
          <BookOpen size={18} />
          <span>{volume.title}</span>
        </div>
        <div className="reader-tools">
          <button
            type="button"
            className="icon-button"
            onClick={() => changeZoom(-1)}
            title="Жижигрүүлэх (−)"
            disabled={zoom <= ZOOM_MIN}
          >
            <Minus size={16} />
          </button>
          <button
            type="button"
            className="zoom-badge"
            onClick={() => setZoom(1)}
            title="Анхны хэмжээ (0)"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => changeZoom(1)}
            title="Томруулах (+)"
            disabled={zoom >= ZOOM_MAX}
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            className={dark ? "icon-button active" : "icon-button"}
            onClick={toggleTheme}
            title="Харанхуй горим (D)"
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button
            type="button"
            className={isFullscreen ? "icon-button active" : "icon-button"}
            onClick={toggleFullscreen}
            title="Бүтэн дэлгэц (F)"
          >
            {isFullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
          </button>
          <button
            type="button"
            className={panelOpen ? "icon-button active" : "icon-button"}
            onClick={() => setPanelOpen((value) => !value)}
            title="Тэмдэглэл, хавчуурга (N)"
          >
            <PanelRight size={17} />
          </button>
        </div>
      </div>

      <div className="reader-body">
        <div
          className="pdf-stage reader-canvas"
          ref={stageRef}
          onContextMenu={(event) => event.preventDefault()}
          onCopy={(event) => event.preventDefault()}
        >
          {pdfLoading && (
            <div className="pdf-reader-status">Ном ачаалж байна...</div>
          )}
          {pdfError && (
            <div className="pdf-reader-status pdf-reader-error">{pdfError}</div>
          )}
          <div
            className={pdfLoading ? "pdf-page-shell loading" : "pdf-page-shell"}
          >
            <canvas
              ref={canvasRef}
              className="pdf-page-canvas"
              aria-label={`${page}-р хуудас`}
            />
            <div className="pdf-highlights">
              {highlightRects.map((annotation) =>
                annotation.rects.map((rect, index) => (
                  <button
                    type="button"
                    key={`${annotation._id}-${index}`}
                    className={`pdf-highlight hl-${annotation.color || "yellow"}`}
                    style={{
                      left: `${rect.x * 100}%`,
                      top: `${rect.y * 100}%`,
                      width: `${rect.w * 100}%`,
                      height: `${rect.h * 100}%`,
                    }}
                    title={annotation.note || annotation.quote}
                    onClick={() => {
                      setPanelOpen(true);
                      setPage(Number(annotation.page));
                    }}
                  />
                )),
              )}
            </div>
          </div>

          {purchaseRequired && (
            <div className="preview-lock">
              <b>{previewPages} хуудас үзлээ</b>
              <p>Үргэлжлүүлэн уншихын тулд номын мэдээллийг төлнө үү.</p>
              <button
                className="button button-dark"
                onClick={() => setShowPayment(true)}
              >
                Төлбөр төлж унших
              </button>
            </div>
          )}

          <div className="reader-pages">
            <button
              className="icon-button"
              onClick={previousPage}
              disabled={Number(page) <= 1}
            >
              ←
            </button>
            <b>
              {page}
              {total ? ` / ${total}` : ""} хуудас
            </b>
            <button className="icon-button" onClick={nextPage}>
              →
            </button>
          </div>
        </div>

        {panelOpen && (
          <aside className="reader-panel">
            <div className="reader-panel-head">
              <b>Тэмдэглэл</b>
              <span className="muted">{annotations.length}</span>
              <button
                type="button"
                className="icon-button"
                onClick={() => setPanelOpen(false)}
                title="Хаах"
              >
                <X size={16} />
              </button>
            </div>

            <button
              type="button"
              className="button button-outline button-small reader-panel-add"
              onClick={addBookmark}
              disabled={noteBusy}
            >
              <Bookmark size={15} /> {page}-р хуудсанд хавчуурга
            </button>

            <button
              type="button"
              className="button button-outline button-small reader-panel-add"
              onClick={() =>
                setDraft({
                  kind: "note",
                  page: Number(page),
                  quote: "",
                  rects: [],
                  note: "",
                  color: "yellow",
                })
              }
              disabled={noteBusy}
            >
              <NotebookPen size={15} /> Энэ хуудсанд тэмдэглэл
            </button>

            {draft && (
              <div className="reader-draft">
                <div className="reader-draft-head">
                  <b>
                    {draft.kind === "highlight" ? "Онцлох" : "Тэмдэглэл"} ·{" "}
                    {draft.page}-р хуудас
                  </b>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => setDraft(null)}
                  >
                    <X size={14} />
                  </button>
                </div>
                {draft.quote && (
                  <blockquote className="reader-quote">
                    {draft.quote}
                  </blockquote>
                )}
                <textarea
                  className="reader-draft-text"
                  value={draft.note}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      note: event.target.value,
                    }))
                  }
                  placeholder="Тэмдэглэлээ бичнэ үү..."
                  rows={3}
                />
                <div className="reader-colors">
                  {["yellow", "green", "blue", "pink"].map((color) => (
                    <button
                      type="button"
                      key={color}
                      className={
                        draft.color === color
                          ? `reader-color swatch-${color} active`
                          : `reader-color swatch-${color}`
                      }
                      onClick={() =>
                        setDraft((current) => ({ ...current, color }))
                      }
                      title={color}
                    />
                  ))}
                </div>
                <div className="reader-watermark" aria-hidden="true">
                  <span>{user?.email || "Nomad Library"}</span>
                  <span>{user?.email || "Nomad Library"}</span>
                  <span>{user?.email || "Nomad Library"}</span>
                </div>
                <button
                  type="button"
                  className="button button-dark button-small full-button"
                  disabled={noteBusy}
                  onClick={() =>
                    saveAnnotation({
                      kind: draft.kind,
                      quote: draft.quote,
                      rects: draft.rects,
                      note: draft.note,
                      color: draft.color,
                    })
                  }
                >
                  {noteBusy ? "Хадгалж байна..." : "Хадгалах"}
                </button>
              </div>
            )}

            <div className="reader-panel-list">
              {pageAnnotations.length === 0 && annotations.length === 0 ? (
                <p className="reader-panel-empty">
                  Одоогоор тэмдэглэл алга. Хуудас бүрт тэмдэглэл эсвэл хавчуурга
                  нэмээрэй.
                </p>
              ) : null}
              {annotations.map((annotation) => {
                const meta = KIND_META[annotation.kind] || KIND_META.note;
                const Icon = meta.icon;
                return (
                  <div
                    className={
                      Number(annotation.page) === Number(page)
                        ? "reader-note current"
                        : "reader-note"
                    }
                    key={annotation._id}
                  >
                    <button
                      type="button"
                      className="reader-note-page"
                      onClick={() => setPage(Number(annotation.page))}
                      title="Тухайн хуудас руу очих"
                    >
                      {annotation.page}
                    </button>
                    <div className="reader-note-body">
                      <span
                        className={`reader-note-kind kind-${annotation.kind}`}
                      >
                        <Icon size={13} /> {meta.label}
                      </span>
                      {annotation.quote && (
                        <p className="reader-note-quote">{annotation.quote}</p>
                      )}
                      {annotation.note && (
                        <p className="reader-note-text">{annotation.note}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      className="icon-button danger"
                      onClick={() => removeAnnotation(annotation)}
                      title="Устгах"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          </aside>
        )}
      </div>

      <CheckoutModal
        open={showPayment}
        eyebrow="UNLOCK BOOK"
        title="Номын төлбөр"
        note="Төлбөрийн дараа энэ ботийн бүх хуудас шууд нээгдэнэ."
        items={[
          {
            key: volumeId,
            label: volume?.title || "Боть",
            note: volume?.pdfOriginalName || "",
            price: effectivePrice,
          },
        ]}
        total={effectivePrice}
        endpoint={`/purchases/volume/${volumeId}`}
        ctaLabel="Төлбөр төлөх"
        onClose={() => setShowPayment(false)}
        onSuccess={finishPayment}
      />

      <div className="progress-panel">
        <div>
          <b>Уншсан явцаа хадгалах</b>
          <p>{user?.name ? `${user.name}, ` : ""}уншсан хуудсаа оруулаарай.</p>
        </div>
        <div className="progress-fields">
          <label>
            Одоогийн хуудас
            <input
              type="number"
              min="1"
              value={page}
              onChange={(event) => setPage(event.target.value)}
            />
          </label>
          <label>
            Нийт хуудас
            <input
              type="number"
              min="0"
              value={total}
              onChange={(event) => setTotal(event.target.value)}
            />
          </label>
          <button
            className="button button-dark"
            disabled={
              saving ||
              !page ||
              Number(page) < 1 ||
              (Number(total) > 0 && Number(page) > Number(total))
            }
            onClick={save}
          >
            <Save size={16} />
            {saving ? "Хадгалж байна..." : "Явц хадгалах"}
          </button>
          <button
            type="button"
            className="button button-outline"
            disabled={saving}
            onClick={finishBook}
          >
            <CheckCircle2 size={16} />
            Уншиж дууссан
          </button>
        </div>
      </div>
    </section>
  );
}
