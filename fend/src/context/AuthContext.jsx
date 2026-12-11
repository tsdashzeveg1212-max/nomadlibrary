import { createContext, useContext, useEffect, useState } from "react";
import api from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("book_user") || "null");
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(
    Boolean(localStorage.getItem("book_token")),
  );

  useEffect(() => {
    if (!localStorage.getItem("book_token")) {
      setLoading(false);
      return;
    }
    api
      .get("/auth/me")
      .then(({ data }) => setUser(data.data))
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("book_token", data.token);
    localStorage.setItem("book_user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    localStorage.setItem("book_token", data.token);
    localStorage.setItem("book_user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const requestRegistrationCode = async (email) => {
    const { data } = await api.post("/auth/register/send-code", { email });
    return data;
  };

  const verifyRegistrationCode = async (email, code) => {
    const { data } = await api.post("/auth/register/verify-code", {
      email,
      code,
    });
    return data.registrationToken;
  };

  const requestPasswordReset = async (email) => {
    const { data } = await api.post("/auth/password/forgot", { email });
    return data;
  };

  const resetPassword = async (payload) => {
    const { data } = await api.post("/auth/password/reset", payload);
    return data;
  };

  // Google (Gmail) бүртгэлээр нэвтрэх / бүртгүүлэх
  const loginWithGoogle = async (credential) => {
    const { data } = await api.post("/auth/google", { credential });
    localStorage.setItem("book_token", data.token);
    localStorage.setItem("book_user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  function logout() {
    localStorage.removeItem("book_token");
    localStorage.removeItem("book_user");
    setUser(null);
  }

  // Профайл шинэчлэгдсэний дараа header/localStorage-ыг синхрончилно
  const updateUser = (patch) => {
    setUser((prev) => {
      const next = { ...(prev || {}), ...patch };
      localStorage.setItem("book_user", JSON.stringify(next));
      return next;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        requestRegistrationCode,
        verifyRegistrationCode,
        requestPasswordReset,
        resetPassword,
        loginWithGoogle,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
