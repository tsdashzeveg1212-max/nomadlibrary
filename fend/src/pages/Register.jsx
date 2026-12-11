import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserRound, Mail, Lock, ArrowRight, ShieldCheck } from "lucide-react";
import { AuthLayout } from "./Login";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import GoogleAuthButton from "../components/GoogleAuthButton";
import { getError } from "../api";

export default function Register() {
  const { register, requestRegistrationCode, verifyRegistrationCode } =
      useAuth(),
    navigate = useNavigate();
  const { notify } = useToast();
  const [step, setStep] = useState("email"),
    [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [code, setCode] = useState(""),
    [registrationToken, setRegistrationToken] = useState(""),
    [busy, setBusy] = useState(false);
  const requestCode = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await requestRegistrationCode(email.trim().toLowerCase());
      setCode("");
      setStep("code");
      notify.success("Баталгаажуулах кодыг таны и-мэйл рүү илгээлээ.");
    } catch (err) {
      notify.error(getError(err));
    } finally {
      setBusy(false);
    }
  };
  const verifyCode = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const token = await verifyRegistrationCode(email, code);
      setRegistrationToken(token);
      setStep("details");
      notify.success("И-мэйл амжилттай баталгаажлаа.");
    } catch (err) {
      notify.error(getError(err));
    } finally {
      setBusy(false);
    }
  };
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await register({ name, email, password, registrationToken });
      notify.success("Бүртгэл амжилттай үүслээ. Тавтай морил!");
      navigate("/");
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
    navigate("/");
  };
  return (
    <AuthLayout
      title="Бүртгэл үүсгэх"
      subtitle="Өөрийн номын ертөнцийг өнөөдрөөс эхлүүлээрэй."
    >
      {step === "email" && (
        <>
          <form className="auth-form" onSubmit={requestCode}>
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
                  autoComplete="email"
                />
              </div>
            </label>
            <button className="button button-dark full-button" disabled={busy}>
              {busy ? "Илгээж байна..." : "Баталгаажуулах код авах"}{" "}
              <ArrowRight size={17} />
            </button>
          </form>
          <GoogleAuthButton onSuccess={googleSuccess} />
        </>
      )}
      {step === "code" && (
        <form className="auth-form" onSubmit={verifyCode}>
          <p className="field-label">
            {email} хаягт илгээсэн 6 оронтой кодыг оруулна уу.
          </p>
          <label className="field-label">
            Баталгаажуулах код
            <div className="input-wrap">
              <ShieldCheck />
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength="6"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
              />
            </div>
          </label>
          <button className="button button-dark full-button" disabled={busy}>
            {busy ? "Шалгаж байна..." : "И-мэйл баталгаажуулах"}{" "}
            <ArrowRight size={17} />
          </button>
          <button
            type="button"
            className="button button-outline full-button"
            disabled={busy}
            onClick={requestCode}
          >
            Дахин илгээх
          </button>
          <button
            type="button"
            className="button button-outline full-button"
            disabled={busy}
            onClick={() => {
              setCode("");
              setStep("email");
            }}
          >
            И-мэйлээ засах
          </button>
        </form>
      )}
      {step === "details" && (
        <form className="auth-form" onSubmit={submit}>
          <p className="field-label">
            <ShieldCheck size={17} /> {email} баталгаажлаа
          </p>
          <label className="field-label">
            Нэр
            <div className="input-wrap">
              <UserRound />
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Таны нэр"
                autoComplete="name"
              />
            </div>
          </label>
          <label className="field-label">
            Нууц үг
            <div className="input-wrap">
              <Lock />
              <input
                type="password"
                minLength="6"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Хамгийн багадаа 6 тэмдэгт"
                autoComplete="new-password"
              />
            </div>
          </label>
          <button className="button button-dark full-button" disabled={busy}>
            {busy ? "Бүртгэж байна..." : "Бүртгэл үүсгэх"}{" "}
            <ArrowRight size={17} />
          </button>
        </form>
      )}
      <div className="auth-switch">
        Бүртгэлтэй юу? <Link to="/login">Нэвтрэх</Link>
      </div>
    </AuthLayout>
  );
}
