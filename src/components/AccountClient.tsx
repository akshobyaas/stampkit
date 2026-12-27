"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { LogOutIcon } from "@uv-foundry/icons-react";

interface AccountUser {
  id: string;
  email: string;
  name: string;
  isAdmin?: boolean;
}

export function AccountClient() {
  const router = useRouter();
  const [user, setUser] = useState<AccountUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Email change state
  const [emailStep, setEmailStep] = useState<"request" | "verify">("request");
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMsg, setEmailMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data) => {
        if (active) setUser(data.user || null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRequestEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailMsg(null);
    setEmailBusy(true);
    try {
      const res = await fetch("/api/auth/email-change/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newEmail, currentPassword: emailPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEmailMsg({ type: "err", text: data?.error || "Could not send code." });
        return;
      }
      setEmailMsg({
        type: "ok",
        text: data?.message || "We sent a 6-digit code to your new email.",
      });
      setEmailStep("verify");
    } catch {
      setEmailMsg({ type: "err", text: "Network error. Please try again." });
    } finally {
      setEmailBusy(false);
    }
  };

  const handleConfirmEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailMsg(null);
    setEmailBusy(true);
    try {
      const res = await fetch("/api/auth/email-change/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newEmail, code: emailOtp.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEmailMsg({ type: "err", text: data?.error || "Could not confirm email." });
        return;
      }
      setUser((prev) => (prev ? { ...prev, email: data.user.email } : prev));
      setEmailMsg({
        type: "ok",
        text: data?.message || "Email address updated.",
      });
      setEmailStep("request");
      setNewEmail("");
      setEmailPassword("");
      setEmailOtp("");
      router.refresh();
    } catch {
      setEmailMsg({ type: "err", text: "Network error. Please try again." });
    } finally {
      setEmailBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    setPwBusy(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwMsg({ type: "err", text: data?.error || "Could not update password." });
        return;
      }
      setPwMsg({ type: "ok", text: "Password updated successfully." });
      setCurrentPassword("");
      setNewPassword("");
    } catch {
      setPwMsg({ type: "err", text: "Network error. Please try again." });
    } finally {
      setPwBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl border-2 border-ink bg-surface p-8 text-center text-sm text-ink/70">
        Loading account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md border-2 border-ink bg-surface p-8 text-center space-y-4">
        <h1 className="font-poster text-2xl uppercase text-ink">
          Sign in required
        </h1>
        <p className="text-sm text-ink/70">
          Sign in to manage your email address and password.
        </p>
        <Link
          href="/login?next=/account"
          className="pressable inline-flex items-center justify-center bg-brand px-5 py-2.5 text-sm font-bold text-surface hover:bg-ink"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const isDemo = user.email.toLowerCase() === "demo@stampkit.app";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-ink pb-5">
        <div>
          <h1 className="font-poster text-3xl uppercase tracking-tight text-ink">
            Account settings
          </h1>
          <p className="mt-1 text-sm text-ink/70">
            Signed in as <strong className="text-ink">{user.name}</strong> ({user.email})
          </p>
        </div>
        <div className="flex items-center gap-2">
          {user.isAdmin && (
            <Link
              href="/admin"
              className="pressable inline-flex items-center border-2 border-brand bg-surface px-3.5 py-2 text-xs font-bold text-brand hover:bg-background"
            >
              Admin
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="pressable inline-flex items-center gap-1.5 border-2 border-ink bg-surface px-3.5 py-2 text-xs font-bold text-ink hover:bg-background"
          >
            <LogOutIcon corner="sharp" size={14} />
            Sign out
          </button>
        </div>
      </div>

      {isDemo && (
        <div className="border-2 border-ink bg-surface px-5 py-4 text-sm text-ink/80">
          You are using the shared Demo Merchant account. Create your own free
          account to change email or password settings.
        </div>
      )}

      {/* Email Change with OTP */}
      <section className="border-2 border-ink bg-surface p-6 space-y-4">
        <div>
          <h2 className="font-poster text-xl uppercase text-ink">
            Change login email
          </h2>
          <p className="mt-1 text-xs text-ink/70">
            We send a 6-digit verification code from mailsfromstampkit@gmail.com
            to your new email before updating it.
          </p>
        </div>

        {emailMsg && (
          <div
            role={emailMsg.type === "err" ? "alert" : "status"}
            className={`border-2 px-4 py-3 text-xs font-bold ${
              emailMsg.type === "err"
                ? "border-brand bg-surface text-brand"
                : "border-ink bg-background text-ink"
            }`}
          >
            {emailMsg.text}
          </div>
        )}

        {emailStep === "request" ? (
          <form onSubmit={handleRequestEmailOtp} className="space-y-4">
            <TextInput
              type="email"
              label="New email address"
              value={newEmail}
              onChange={setNewEmail}
              placeholder="new@yourshop.com"
              isRequired
              isDisabled={isDemo}
              width="100%"
            />
            <TextInput
              type="password"
              label="Current password"
              value={emailPassword}
              onChange={setEmailPassword}
              placeholder="Confirm with your password"
              autoComplete="current-password"
              isRequired
              isDisabled={isDemo}
              width="100%"
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              label="Send 6-digit code"
              isLoading={emailBusy}
              isDisabled={isDemo}
            />
          </form>
        ) : (
          <form onSubmit={handleConfirmEmailOtp} className="space-y-4">
            <p className="text-xs font-semibold text-ink/80">
              Confirming change to <strong>{newEmail}</strong>
            </p>
            <TextInput
              label="6-digit verification code"
              value={emailOtp}
              onChange={(val) => setEmailOtp(val.replace(/\D/g, "").slice(0, 6))}
              placeholder="123456"
              isRequired
              width="100%"
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                variant="primary"
                size="md"
                label="Confirm email change"
                isLoading={emailBusy}
              />
              <button
                type="button"
                onClick={() => {
                  setEmailStep("request");
                  setEmailOtp("");
                  setEmailMsg(null);
                }}
                className="text-xs font-bold text-ink/70 underline underline-offset-2 hover:text-ink"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Password Change */}
      <section className="border-2 border-ink bg-surface p-6 space-y-4">
        <div>
          <h2 className="font-poster text-xl uppercase text-ink">
            Change password
          </h2>
          <p className="mt-1 text-xs text-ink/70">
            Updates your password immediately and emails a security notice to{" "}
            {user.email}.
          </p>
        </div>

        {pwMsg && (
          <div
            role={pwMsg.type === "err" ? "alert" : "status"}
            className={`border-2 px-4 py-3 text-xs font-bold ${
              pwMsg.type === "err"
                ? "border-brand bg-surface text-brand"
                : "border-ink bg-background text-ink"
            }`}
          >
            {pwMsg.text}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4">
          <TextInput
            type="password"
            label="Current password"
            value={currentPassword}
            onChange={setCurrentPassword}
            autoComplete="current-password"
            isRequired
            isDisabled={isDemo}
            width="100%"
          />
          <TextInput
            type="password"
            label="New password"
            value={newPassword}
            onChange={setNewPassword}
            placeholder="At least 6 characters"
            autoComplete="new-password"
            isRequired
            isDisabled={isDemo}
            width="100%"
          />
          <Button
            type="submit"
            variant="secondary"
            size="md"
            label="Update password"
            isLoading={pwBusy}
            isDisabled={isDemo}
          />
        </form>
      </section>
    </div>
  );
}
