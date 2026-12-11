import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Camera,
  Check,
  CheckCircle2,
  Mail,
  Lock,
  UserRound,
  BookOpen,
  Bookmark,
  ShoppingBag,
  LogOut,
  Trash2,
  LayoutDashboard,
} from "lucide-react";
import api, { assetUrl, getError } from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import Loader from "../components/Loader";

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || "")
    .join("") || "N";

const STATS = [
  { key: "reading", label: "Уншиж байгаа", icon: BookOpen },
  { key: "completed", label: "Уншсан", icon: CheckCircle2 },
  { key: "saved", label: "Хадгалсан", icon: Bookmark },
  { key: "purchases", label: "Худалдан авалт", icon: ShoppingBag },
];

export default function Profile() {
  const { updateUser, logout } = useAuth();
  const { notify, confirm } = useToast();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "" });
  const [savingInfo, setSavingInfo] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", repeat: "" });
  const [savingPw, setSavingPw] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    api
      .get("/auth/profile")
      .then(({ data }) => {
        if (cancelled) return;
        setProfile(data.data);
        setForm({ name: data.data.user.name, email: data.data.user.email });
        updateUser(data.data.user);
      })
      .catch((e) => !cancelled && setError(getError(e)))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyUser = (next) => {
    setProfile((prev) =>
      prev ? { ...prev, user: { ...prev.user, ...next } } : prev,
    );
    updateUser(next);
  };

  const pickFile = () => fileRef.current?.click();

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      notify.error("Зөвхөн JPG, PNG эсвэл WEBP зураг сонгоно уу.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      notify.error("Зураг 5MB-аас бага байх ёстой.");
      return;
    }

    const body = new FormData();
    body.append("avatar", file);
    setUploading(true);

    try {
      const { data } = await api.post("/auth/avatar", body, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      applyUser(data.data);
      notify.success(data.message || "Аватар шинэчлэгдлээ.");
    } catch (e) {
      notify.error(getError(e));
    } finally {
      setUploading(false);
    }
  };

  const removeAvatar = async () => {
    const confirmed = await confirm({
      title: "Аватар устгах",
      message: "Профайлын зургийг устгах уу?",
      confirmText: "Устгах",
    });
    if (!confirmed) return;

    setUploading(true);
    try {
      const { data } = await api.delete("/auth/avatar");
      applyUser(data.data);
      notify.info("Аватар устгагдлаа.");
    } catch (e) {
      notify.error(getError(e));
    } finally {
      setUploading(false);
    }
  };

  const saveInfo = async (event) => {
    event.preventDefault();
    setSavingInfo(true);

    try {
      const { data } = await api.put("/auth/profile", form);
      applyUser(data.data);
      setForm({ name: data.data.name, email: data.data.email });
      notify.success(data.message || "Мэдээлэл шинэчлэгдлээ.");
    } catch (e) {
      notify.error(getError(e));
    } finally {
      setSavingInfo(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();

    if (pw.next.length < 6) {
      notify.error("Шинэ нууц үг хамгийн багадаа 6 тэмдэгт байна.");
      return;
    }

    if (pw.next !== pw.repeat) {
      notify.error("Шинэ нууц үг хоёр удаа ижил байх ёстой.");
      return;
    }

    setSavingPw(true);

    try {
      const { data } = await api.put("/auth/password", {
        currentPassword: pw.current,
        newPassword: pw.next,
      });
      setPw({ current: "", next: "", repeat: "" });
      setProfile((prev) =>
        prev ? { ...prev, user: { ...prev.user, hasPassword: true } } : prev,
      );
      notify.success(data.message || "Нууц үг солигдлоо.");
    } catch (e) {
      notify.error(getError(e));
    } finally {
      setSavingPw(false);
    }
  };

  const signOut = async () => {
    const confirmed = await confirm({
      title: "Гарах",
      message: "Бүртгэлээс гарах уу?",
      confirmText: "Гарах",
    });
    if (!confirmed) return;

    logout();
    notify.info("Амжилттай гарлаа. Дараа уулзацгаая!");
    navigate("/");
  };

  if (loading) return <Loader />;

  if (error || !profile) {
    return (
      <div className="container page-section">
        <div className="notice error">
          {error || "Профайл ачаалж чадсангүй."}
        </div>
      </div>
    );
  }

  const { user, stats } = profile;

  return (
    <section className="container page-section profile-page">
      <div className="page-intro">
        <div className="eyebrow">Таны бүртгэл</div>
        <h1>Профайл</h1>
        <p>
          Хувийн мэдээлэл, аватар болон уншлагын статистикаа эндээс удирдаарай.
        </p>
      </div>

      <div className="profile-grid">
        <aside className="profile-card profile-identity">
          <div className="profile-avatar-wrap">
            <div className="profile-avatar">
              {user.avatar ? (
                <img src={assetUrl(user.avatar)} alt={user.name} />
              ) : (
                <span>{initials(user.name)}</span>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onFile}
              hidden
            />
          </div>

          <div className="avatar-actions">
            <button
              type="button"
              className="button button-dark button-small"
              onClick={pickFile}
              disabled={uploading}
            >
              <Camera size={15} />
              {uploading ? "Байршуулж байна..." : "Зураг солих"}
            </button>
            {user.avatar && (
              <button
                type="button"
                className="button button-outline button-small"
                onClick={removeAvatar}
                disabled={uploading}
              >
                <Trash2 size={15} />
                Устгах
              </button>
            )}
          </div>
          <small className="avatar-hint">
            JPG, PNG эсвэл WEBP · 5MB хүртэл
          </small>

          <h2 className="profile-name">{user.name}</h2>
          <p className="profile-email">{user.email}</p>

          <div className="profile-badges">
            <span className="category-pill">
              {user.role === "admin" ? "Админ" : "Уншигч"}
            </span>
            {user.hasGoogle && (
              <span className="category-pill pill-google">Google</span>
            )}
            {user.hasPassword && (
              <span className="category-pill">Нууц үгтэй</span>
            )}
          </div>

          {user.createdAt && (
            <p className="profile-joined">
              Гишүүн болсон:{" "}
              {new Date(user.createdAt).toLocaleDateString("mn-MN")}
            </p>
          )}

          <div className="profile-links">
            <Link to="/my-reading">
              <BookOpen size={15} />
              Миний уншлага
            </Link>
            <Link to="/saved">
              <Bookmark size={15} />
              Хадгалсан ном
            </Link>
            <Link to="/my-books">
              <ShoppingBag size={15} />
              Миний ном
            </Link>
            {user.role === "admin" && (
              <Link to="/admin">
                <LayoutDashboard size={15} />
                Удирдлагын хэсэг
              </Link>
            )}
          </div>

          <button
            type="button"
            className="button button-outline full-button profile-logout"
            onClick={signOut}
          >
            <LogOut size={16} />
            Гарах
          </button>
        </aside>

        <div className="profile-main">
          <div className="profile-stats">
            {STATS.map(({ key, label, icon: Icon }) => (
              <div className="profile-stat" key={key}>
                <Icon size={17} />
                <b>{stats?.[key] ?? 0}</b>
                <small>{label}</small>
              </div>
            ))}
          </div>

          <div className="profile-card">
            <div className="profile-card-head">
              <h3>Хувийн мэдээлэл</h3>
              <p>Нэр, имэйл хаягаа шинэчлэх</p>
            </div>
            <form className="profile-form" onSubmit={saveInfo}>
              <label className="field-label">
                Нэр
                <div className="input-wrap">
                  <UserRound size={16} />
                  <input
                    value={form.name}
                    minLength={2}
                    required
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Таны нэр"
                  />
                </div>
              </label>

              <label className="field-label">
                Имэйл хаяг
                <div className="input-wrap">
                  <Mail size={16} />
                  <input
                    type="email"
                    required
                    value={form.email}
                    disabled={user.hasGoogle}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    placeholder="name@example.com"
                  />
                </div>
              </label>

              {user.hasGoogle && (
                <p className="profile-hint">
                  Google-ээр холбогдсон бүртгэлийн имэйл хаяг өөрчлөгдөхгүй.
                </p>
              )}

              <button className="button button-dark" disabled={savingInfo}>
                <Check size={16} />
                {savingInfo ? "Хадгалж байна..." : "Хадгалах"}
              </button>
            </form>
          </div>

          <div className="profile-card">
            <div className="profile-card-head">
              <h3>Нууц үг</h3>
              <p>
                {user.hasPassword
                  ? "Нууц үгээ солих"
                  : "Google-ээр нэвтэрдэг бүртгэлд нууц үг нэмэх"}
              </p>
            </div>
            <form className="profile-form" onSubmit={savePassword}>
              {user.hasPassword && (
                <label className="field-label">
                  Одоогийн нууц үг
                  <div className="input-wrap">
                    <Lock size={16} />
                    <input
                      type="password"
                      value={pw.current}
                      required
                      onChange={(e) =>
                        setPw({ ...pw, current: e.target.value })
                      }
                      placeholder="Одоогийн нууц үг"
                    />
                  </div>
                </label>
              )}

              <label className="field-label">
                Шинэ нууц үг
                <div className="input-wrap">
                  <Lock size={16} />
                  <input
                    type="password"
                    minLength={6}
                    value={pw.next}
                    required
                    onChange={(e) => setPw({ ...pw, next: e.target.value })}
                    placeholder="Хамгийн багадаа 6 тэмдэгт"
                  />
                </div>
              </label>

              <label className="field-label">
                Шинэ нууц үг давтах
                <div className="input-wrap">
                  <Lock size={16} />
                  <input
                    type="password"
                    minLength={6}
                    value={pw.repeat}
                    required
                    onChange={(e) => setPw({ ...pw, repeat: e.target.value })}
                    placeholder="Дахин оруулна уу"
                  />
                </div>
              </label>

              <button className="button button-dark" disabled={savingPw}>
                <Check size={16} />
                {savingPw ? "Сольж байна..." : "Нууц үг солих"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
