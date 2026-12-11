import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useTheme } from "../context/ThemeContext";
import { Mail } from "lucide-react";
import { getError } from "../api";

// Google Cloud Console-оос авсан OAuth 2.0 Web client ID
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

const GoogleMark = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#FFC107"
      d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
    />
    <path
      fill="#FF3D00"
      d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
    />
    <path
      fill="#4CAF50"
      d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
    />
    <path
      fill="#1976D2"
      d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
    />
  </svg>
);

// Google Identity Services ашиглан Gmail-ээр нэвтрэх / бүртгүүлэх товч
export default function GoogleAuthButton({ onSuccess }) {
  const { loginWithGoogle } = useAuth();
  const { theme } = useTheme();
  const { notify } = useToast();
  const holderRef = useRef(null);
  const handlerRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    handlerRef.current = async (response) => {
      if (!response?.credential) {
        notify.error("Google-ээс хариу ирсэнгүй. Дахин оролдоно уу.");
        return;
      }

      setBusy(true);

      try {
        const account = await loginWithGoogle(response.credential);
        if (onSuccess) onSuccess(account);
      } catch (error) {
        notify.error(getError(error));
      } finally {
        setBusy(false);
      }
    };
  });

  useEffect(() => {
    if (!CLIENT_ID) return;

    let cancelled = false;
    let timer = null;
    let attempts = 0;

    const setup = () => {
      if (cancelled) return;

      const gsi = window.google?.accounts?.id;

      if (!gsi) {
        if (attempts < 60) {
          attempts += 1;
          timer = setTimeout(setup, 150);
        }
        return;
      }

      gsi.initialize({
        client_id: CLIENT_ID,
        auto_select: false,
        cancel_on_tap_outside: true,
        locale: "mn",
        callback: (response) => handlerRef.current?.(response),
      });

      const holder = holderRef.current;

      if (holder) {
        holder.innerHTML = "";
        gsi.renderButton(holder, {
          type: "standard",
          theme: theme === "dark" ? "filled_black" : "outline",
          size: "large",
          shape: "rectangular",
          text: "continue_with",
          logo_alignment: "center",
          width: Math.max(240, holder.clientWidth || 320),
        });
        setReady(true);
      }
    };

    setup();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      const holder = holderRef.current;
      if (holder) holder.innerHTML = "";
    };
  }, [theme]);

  if (!CLIENT_ID) {
    return (
      <div className="google-auth">
        <div className="auth-divider">
          <span>
            <Mail size={12} strokeWidth={1.8} /> эсвэл мэйл хаягаар нэвтрэлт
          </span>
        </div>
        <button
          type="button"
          className="google-button"
          onClick={() =>
            notify.error(
              "Google нэвтрэлт тохируулагдаагүй байна. VITE_GOOGLE_CLIENT_ID-ийг .env файлд нэмнэ үү.",
            )
          }
        >
          <GoogleMark />
          Google-ээр үргэлжлүүлэх
        </button>
        <p className="google-hint">Google Client ID тохируулаагүй байна.</p>
      </div>
    );
  }

  return (
    <div className="google-auth">
      <div className="auth-divider">
        <span>
          <Mail size={12} strokeWidth={1.8} /> эсвэл мэйл хаягаар нэвтрэлт
        </span>
      </div>
      <div className="google-holder" ref={holderRef} />
      {!ready && <p className="google-hint">Google ачаалж байна...</p>}
      {busy && (
        <p className="google-hint">Google бүртгэлээр нэвтэрч байна...</p>
      )}
    </div>
  );
}
