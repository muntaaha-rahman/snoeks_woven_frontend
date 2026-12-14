import { useState, type FormEvent } from "react";
import { ApiError, NetworkError } from "../api/client";
import logo from "../assets/images/logo.jpeg";
import { useI18n } from "../i18n/I18nContext";
import { LanguageSwitcher } from "../i18n/LanguageSwitcher";
import type { TranslationKey } from "../i18n/translations";

function errorKey(err: unknown): TranslationKey {
  if (err instanceof NetworkError) return "login.offline";
  if (err instanceof ApiError && err.status === 401) return "login.invalid";
  if (err instanceof ApiError && err.status === 429) return "login.tooMany";
  return "login.error";
}

interface Props {
  onSubmit: (email: string, password: string) => Promise<void>;
  expired?: boolean;
}

export function LoginPage({ onSubmit, expired }: Props) {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TranslationKey | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit(email, password);
    } catch (err) {
      setError(errorKey(err));
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <LanguageSwitcher />
      <img src={logo} alt="Snoeks Wonen" className="logo-img" />
      <h1>{t("login.title")}</h1>
      {expired && <p className="banner banner-warning">{t("login.expired")}</p>}
      <form onSubmit={handleSubmit}>
        <label className="field">
          <span>{t("login.email")}</span>
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>{t("login.password")}</span>
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="error-text" role="alert">{t(error)}</p>}
        <button type="submit" className="primary-button" disabled={busy}>
          {busy ? t("common.loading") : t("login.submit")}
        </button>
      </form>
    </main>
  );
}
