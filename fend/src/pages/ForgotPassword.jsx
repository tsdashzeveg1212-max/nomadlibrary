import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Lock, Mail, ShieldCheck } from "lucide-react";
import { AuthLayout } from "./Login";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getError } from "../api";

export default function ForgotPassword() {
  const { requestPasswordReset, resetPassword } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [email, setEmail] = useState(location.state?.email || "");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState("email");
  const [busy, setBusy] = useState(false);

  const sendCode = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await requestPasswordReset(email.trim().toLowerCase());
      setStep("reset");
      notify.success(result.message);
    } catch (error) {
      notify.error(getError(error));
    } finally {
      setBusy(false);
    }
  };

  const submitReset = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await resetPassword({
        email: email.trim().toLowerCase(),
        code,
        newPassword,
      });
      notify.success(result.message);
      navigate("/login", { state: { email } });
    } catch (error) {
      notify.error(getError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Нууц үг сэргээх"
      subtitle="Бүртгэлтэй и-мэйл хаягаа баталгаажуулаад шинэ нууц үг тохируулна уу."
    >
      {step === "email" ? (
        <form className="auth-form" onSubmit={sendCode}>
          <label className="field-label">
            И-мэйл хаяг
            <div className="input-wrap">
              <Mail />
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
              />
            </div>
          </label>
          <button className="button button-dark full-button" disabled={busy}>
            {busy ? "Илгээж байна..." : "Баталгаажуулах код авах"}
            <ArrowRight size={17} />
          </button>
          <Link className="auth-switch" to="/login" state={{ email }}>
            <ArrowLeft size={14} /> Нэвтрэх рүү буцах
          </Link>
        </form>
      ) : (
        <form className="auth-form" onSubmit={submitReset}>
          <p className="field-label">
            Хэрэв энэ хаяг бүртгэлтэй бол код илгээгдсэн. Спам хавтсаа ч шалгана
            уу.
          </p>
          <label className="field-label">
            6 оронтой код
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
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, ""))
                }
                placeholder="000000"
              />
            </div>
          </label>
          <label className="field-label">
            Шинэ нууц үг
            <div className="input-wrap">
              <Lock />
              <input
                type="password"
                minLength="6"
                autoComplete="new-password"
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Хамгийн багадаа 6 тэмдэгт"
              />
            </div>
          </label>
          <button className="button button-dark full-button" disabled={busy}>
            {busy ? "Шинэчилж байна..." : "Нууц үг шинэчлэх"}
            <ArrowRight size={17} />
          </button>
          <button
            type="button"
            className="button button-outline full-button"
            disabled={busy}
            onClick={sendCode}
          >
            Дахин код авах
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
    </AuthLayout>
  );
}
