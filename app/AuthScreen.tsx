"use client";

import Image from "next/image";
import { useState } from "react";
import { supabase } from "../lib/supabase";

function getAuthErrorMessage(message: string, isLogin: boolean) {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials") || normalized.includes("invalid credentials")) {
    return "E-posta adresi veya şifre hatalı.";
  }
  if (normalized.includes("user already registered") || normalized.includes("already been registered")) {
    return "Bu e-posta adresiyle kayıtlı bir hesap zaten var. Giriş yapmayı deneyebilirsin.";
  }
  if (normalized.includes("password") && (normalized.includes("at least") || normalized.includes("characters"))) {
    return "Şifren en az 6 karakter olmalı.";
  }
  if (normalized.includes("email") && normalized.includes("invalid")) {
    return "Geçerli bir e-posta adresi gir.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Devam etmek için önce e-posta adresini doğrula.";
  }
  if (normalized.includes("rate limit") || normalized.includes("too many requests")) {
    return "Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.";
  }

  return isLogin
    ? "Giriş yapılamadı. E-posta ve şifreni kontrol edip tekrar dene."
    : "Hesap oluşturulamadı. Bilgilerini kontrol edip tekrar dene.";
}

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [resetEmail, setResetEmail] = useState("");
  const [resetOtp, setResetOtp] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [resetPasswordRepeat, setResetPasswordRepeat] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setMessageIsError(false);

    try {
      const result = isLogin
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password });

      if (result.error) {
        console.error("Supabase Auth hatası:", result.error);
        setMessage(getAuthErrorMessage(result.error.message, isLogin));
        setMessageIsError(true);
      } else if (!isLogin) {
        setMessage("Hesabın oluşturuldu. Giriş yapmadan önce e-posta doğrulaması gerekebilir.");
      }
    } catch (error) {
      console.error("Supabase Auth isteği başarısız:", error);
      setMessage("Bağlantı kurulamadı. İnternet bağlantını kontrol edip tekrar dene.");
      setMessageIsError(true);
    } finally {
      setLoading(false);
    }
  }

  function selectMode(nextIsLogin: boolean) {
    if (loading) return;
    setIsLogin(nextIsLogin);
    setMessage("");
    setMessageIsError(false);
  }

  async function sendResetCode(event: React.FormEvent) {
    event.preventDefault();
    const normalizedEmail = resetEmail.trim();
    if (!normalizedEmail) {
      setMessage("Lütfen e-posta adresini gir.");
      setMessageIsError(true);
      return;
    }

    setResetLoading(true);
    setMessage("");
    setMessageIsError(false);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail);
      if (error) {
        console.error("Şifre sıfırlama kodu gönderilemedi:", error);
        setMessage(getAuthErrorMessage(error.message, true));
        setMessageIsError(true);
        return;
      }
      setForgotStep(2);
      setMessage("6 haneli doğrulama kodu e-posta adresine gönderildi.");
      setMessageIsError(false);
    } catch (error) {
      console.error("Şifre sıfırlama kodu isteği başarısız:", error);
      setMessage("Kod gönderilemedi. İnternet bağlantını kontrol et.");
      setMessageIsError(true);
    } finally {
      setResetLoading(false);
    }
  }

  async function completePasswordReset(event: React.FormEvent) {
    event.preventDefault();
    const normalizedEmail = resetEmail.trim();
    const otp = resetOtp.trim();

    if (!/^\d{6}$/.test(otp)) {
      setMessage("Lütfen e-posta adresine gelen 6 haneli kodu gir.");
      setMessageIsError(true);
      return;
    }
    if (resetPassword.length < 6) {
      setMessage("Yeni şifre en az 6 karakter olmalı.");
      setMessageIsError(true);
      return;
    }
    if (resetPassword !== resetPasswordRepeat) {
      setMessage("Yeni şifreler eşleşmiyor.");
      setMessageIsError(true);
      return;
    }

    setResetLoading(true);
    setMessage("");
    setMessageIsError(false);
    try {
      const verifyResult = await supabase.auth.verifyOtp({
        email: normalizedEmail,
        token: otp,
        type: "recovery",
      });
      if (verifyResult.error) {
        console.error("Şifre sıfırlama kodu doğrulanamadı:", verifyResult.error);
        setMessage("Doğrulama kodu geçersiz veya süresi dolmuş.");
        setMessageIsError(true);
        return;
      }

      const updateResult = await supabase.auth.updateUser({ password: resetPassword });
      if (updateResult.error) {
        console.error("Şifre güncelleme hatası:", updateResult.error);
        setMessage(getAuthErrorMessage(updateResult.error.message, true));
        setMessageIsError(true);
        return;
      }

      setMessage("Şifren başarıyla güncellendi. Giriş yapılıyor...");
      setMessageIsError(false);
    } catch (error) {
      console.error("Şifre sıfırlama işlemi başarısız:", error);
      setMessage("Şifre güncellenemedi. Tekrar dene.");
      setMessageIsError(true);
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <main className="page authScreen">
      <section className="authCard" aria-labelledby="auth-title">
        <div className="authBrand">
          <div className="authLogo">
            <Image
              src="/fiyor-logo.jpg"
              alt=""
              width={52}
              height={52}
              priority
            />
          </div>
          <div>
            <p className="authEyebrow">Kişisel finansın, fiyort sakinliğinde</p>
            <h1 id="auth-title">Fiyor₺X</h1>
          </div>
        </div>

        <p className="authSubtitle">
          Gelirini, harcamalarını ve hedeflerini tek bir yerde güvenle yönet.
        </p>

        <div className="authMode" role="tablist" aria-label="Hesap işlemi">
          <button
            className={isLogin ? "active" : ""}
            type="button"
            role="tab"
            aria-selected={isLogin}
            onClick={() => selectMode(true)}
            disabled={loading}
          >
            Giriş Yap
          </button>
          <button
            className={!isLogin ? "active" : ""}
            type="button"
            role="tab"
            aria-selected={!isLogin}
            onClick={() => selectMode(false)}
            disabled={loading}
          >
            Kayıt Ol
          </button>
        </div>

        {forgotOpen ? (
          <form
            onSubmit={forgotStep === 1 ? sendResetCode : completePasswordReset}
            className="authForm"
          >
            <div className="authResetHeader">
              <strong>Şifremi Unuttum</strong>
              <span>{forgotStep}/2 adım</span>
            </div>

            {forgotStep === 1 ? (
              <div className="authField">
                <label htmlFor="reset-email">E-posta adresi</label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={resetEmail}
                  onChange={(event) => setResetEmail(event.target.value)}
                  placeholder="ornek@mail.com"
                />
              </div>
            ) : (
              <>
                <div className="authField">
                  <label htmlFor="reset-email-confirm">E-posta adresi</label>
                  <input
                    id="reset-email-confirm"
                    type="email"
                    value={resetEmail}
                    readOnly
                  />
                </div>
                <div className="authField">
                  <label htmlFor="reset-otp">6 Haneli Doğrulama Kodu</label>
                  <input
                    id="reset-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    value={resetOtp}
                    onChange={(event) => setResetOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="123456"
                  />
                </div>
                <div className="authField">
                  <label htmlFor="reset-password">Yeni Şifre</label>
                  <input
                    id="reset-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={resetPassword}
                    onChange={(event) => setResetPassword(event.target.value)}
                    placeholder="En az 6 karakter"
                  />
                </div>
                <div className="authField">
                  <label htmlFor="reset-password-repeat">Yeni Şifre (Tekrar)</label>
                  <input
                    id="reset-password-repeat"
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={resetPasswordRepeat}
                    onChange={(event) => setResetPasswordRepeat(event.target.value)}
                    placeholder="Şifreyi tekrar gir"
                  />
                </div>
              </>
            )}

            {message && (
              <p
                className={`authMessage${messageIsError ? " isError" : " isSuccess"}`}
                role={messageIsError ? "alert" : "status"}
                aria-live="polite"
              >
                {message}
              </p>
            )}

            <button className="authSubmit" type="submit" disabled={resetLoading}>
              {resetLoading
                ? "İşleniyor..."
                : forgotStep === 1
                  ? "Kod Gönder"
                  : "Şifreyi Güncelle"}
            </button>
            <button
              className="authForgotButton"
              type="button"
              onClick={() => {
                setForgotOpen(false);
                setForgotStep(1);
                setResetOtp("");
                setResetPassword("");
                setResetPasswordRepeat("");
                setMessage("");
                setMessageIsError(false);
              }}
            >
              Giriş ekranına dön
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="authForm">
            <div className="authField">
              <label htmlFor="auth-email">E-posta adresi</label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="ornek@mail.com"
              />
            </div>

            <div className="authField">
              <label htmlFor="auth-password">Şifre</label>
              <div className="authPassword">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="En az 6 karakter"
                />
                <button
                  className="authPasswordToggle"
                  type="button"
                  aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M3 3l18 18M10.6 10.7a2 2 0 002.7 2.7" />
                      <path d="M9.9 5.2A10.7 10.7 0 0112 5c5.2 0 8.8 4.7 9.5 6-.3.6-1.3 2-2.8 3.4M6.2 6.3C4.1 7.7 2.8 9.7 2.5 11c.7 1.3 4.3 6 9.5 6 1 0 1.9-.2 2.8-.5" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
                      <circle cx="12" cy="12" r="2.6" />
                    </svg>
                  )}
                </button>
              </div>
              {isLogin && (
                <button
                  className="authForgotButton"
                  type="button"
                  onClick={() => {
                    setForgotOpen(true);
                    setForgotStep(1);
                    setResetEmail(email.trim());
                    setMessage("");
                    setMessageIsError(false);
                  }}
                >
                  Şifremi Unuttum
                </button>
              )}
            </div>

            {message && (
              <p
                className={`authMessage${messageIsError ? " isError" : " isSuccess"}`}
                role={messageIsError ? "alert" : "status"}
                aria-live="polite"
              >
                {message}
              </p>
            )}

            <button className="authSubmit" type="submit" disabled={loading}>
              {loading ? (
                <>
                  <span className="authSpinner" aria-hidden="true" />
                  <span>{isLogin ? "Giriş yapılıyor..." : "Hesap oluşturuluyor..."}</span>
                </>
              ) : (
                isLogin ? "Giriş Yap" : "Kayıt Ol"
              )}
            </button>
          </form>
        )}

        <p className="authFootnote">Finansal bilgilerinin kontrolü her zaman sende.</p>
      </section>
    </main>
  );
}
