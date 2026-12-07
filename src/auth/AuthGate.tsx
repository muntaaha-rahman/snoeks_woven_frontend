import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { getSession, login, logout, NetworkError, setUnauthorizedHandler, ApiError } from "../api/client";
import { flushQueue } from "../offline/queue";
import { LoginPage } from "./LoginPage";

// Remembers on this device that someone signed in, so the app still opens offline.
// It grants nothing by itself: the server checks the session cookie on every request.
const FLAG = "snoeks-signed-in";

/** "expired" keeps the app mounted underneath, so a half-filled form is not lost. */
type Status = "checking" | "signedOut" | "signedIn" | "expired";

const AuthContext = createContext<{ signOut: () => Promise<void> } | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthGate");
  return ctx;
}

function hasFlag(): boolean {
  try {
    return localStorage.getItem(FLAG) === "1";
  } catch {
    return false;
  }
}

function setFlag(on: boolean) {
  try {
    if (on) localStorage.setItem(FLAG, "1");
    else localStorage.removeItem(FLAG);
  } catch {
    /* storage unavailable */
  }
}

export function AuthGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setFlag(false);
      setStatus((s) => (s === "signedIn" || s === "expired" ? "expired" : "signedOut"));
    });
    getSession()
      .then(() => {
        setFlag(true);
        setStatus("signedIn");
      })
      .catch((err) => {
        const refused = err instanceof ApiError && err.status === 401;
        setStatus(!refused && hasFlag() ? "signedIn" : "signedOut");
      });
  }, []);

  useEffect(() => {
    if (status === "signedIn") flushQueue();
  }, [status]);

  const signIn = useCallback(async (email: string, password: string) => {
    await login(email, password);
    setFlag(true);
    setStatus("signedIn");
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logout();
    } catch (err) {
      // The cookie can only be cleared by the server, so offline we stay signed in.
      if (err instanceof NetworkError) throw err;
    }
    setFlag(false);
    setStatus("signedOut");
  }, []);

  if (status === "checking") return null;
  if (status === "signedOut") return <LoginPage onSubmit={signIn} />;
  return (
    <AuthContext.Provider value={{ signOut }}>
      {status === "expired" && <LoginPage onSubmit={signIn} expired />}
      <div hidden={status === "expired"}>{children}</div>
    </AuthContext.Provider>
  );
}
