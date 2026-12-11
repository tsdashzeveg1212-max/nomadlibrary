import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { BookOpen, Mail, Lock, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import GoogleAuthButton from "../components/GoogleAuthButton";
import { getError } from "../api";

export default function Login() {
  const { login } = useAuth(),
    navigate = useNavigate(),
    location = useLocation();
  const { notify } = useToast();
  const [email, setEmail] = useState(location.state?.email || ""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const account = await login(email, password);
      notify.success(
        `Амжилттай нэвтэрлээ. Тавтай морил${account?.name ? ", " + account.name : ""}!`,
      );
      navigate(location.state?.from || "/");
    } catch (err) {
      notify.error(getError(err));
    } finally {
      setBusy(false);
    }
  };
  const googleSuccess = (account) => {
    notify.success(
      `Google бүртгэлээр амжилттай нэвтэрлээ. Тавтай морил${account?.name ? ", " + account.name : ""}!`,
    );
    navigate(location.state?.from || "/");
  };
  return (
    <AuthLayout
      title="Тавтай морил"
      subtitle="Номын аяллаа үргэлжлүүлэхийн тулд нэвтэрнэ үү."
    >
      <form className="auth-form" onSubmit={submit}>
        <label className="field-label">
          И-мэйл хаяг
          <div className="input-wrap">
            <Mail />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </div>
        </label>
        <label className="field-label">
          Нууц үг
          <div className="input-wrap">
            <Lock />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Нууц үгээ оруулна уу"
            />
          </div>
        </label>
        <div className="auth-switch">
          <Link to="/forgot-password" state={{ email }}>
            Нууц үгээ мартсан уу?
          </Link>
        </div>
        <button className="button button-dark full-button" disabled={busy}>
          {busy ? "Нэвтэрч байна..." : "Нэвтрэх"} <ArrowRight size={17} />
        </button>
      </form>
      <GoogleAuthButton onSuccess={googleSuccess} />
      <div className="auth-switch">
        Бүртгэл байхгүй юу? <Link to="/register">Бүртгүүлэх</Link>
      </div>
    </AuthLayout>
  );
}

export function AuthLayout({ children, title, subtitle }) {
  return (
    <section className="auth-page">
      <div className="auth-decoration">
        <div className="auth-decoration-circle" />
        <BookOpen size={72} />
        <p>
          READ. LEARN.
          <br />
          GROW.
        </p>
      </div>
      <div className="auth-card">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <BookOpen size={20} />
          </span>
          <span>
            nomad<span className="brand-light">library</span>
          </span>
        </Link>
        <div className="auth-heading">
          <div className="eyebrow">ТАНЫ ОРОН ЗАЙ</div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        {children}
      </div>
    </section>
  );
}
