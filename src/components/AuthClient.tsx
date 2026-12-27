"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { LogInIcon, UserPlusIcon } from "@uv-foundry/icons-react";

export function AuthClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next") || "";
  const safeNext =
    nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/dashboard";
  const fromBuilder = safeNext.startsWith("/builder");
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetStep, setResetStep] = useState<"request" | "verify">("request");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (mode === "forgot") {
      if (!email.trim() || !email.includes("@")) {
        setFieldErrors({ email: "Enter a valid email address." });
        return;
      }
      if (resetStep === "verify") {
        if (!/^\d{6}$/.test(otpCode.trim())) {
          setFieldErrors({ otpCode: "Enter the 6-digit code from your email." });
          return;
        }
        if (newPassword.length < 6) {
          setFieldErrors({ newPassword: "New password must be at least 6 characters." });
          return;
        }
      }
      setFieldErrors({});
      setBusy(true);
      try {
        if (resetStep === "request") {
          const res = await fetch("/api/auth/forgot-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          });
          const data = await res.json();
          if (!res.ok) {
            setError(data?.error || "Could not send reset code.");
            return;
          }
          setNotice(
            data?.message || "If an account exists, we sent a 6-digit code."
          );
          setResetStep("verify");
        } else {
          const res = await fetch("/api/auth/reset-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, code: otpCode.trim(), newPassword }),
          });
          const data = await res.json();
          if (!res.ok) {
            setError(data?.error || "Could not reset password.");
            return;
          }
          setNotice("Password updated! You can sign in now.");
          setMode("login");
          setResetStep("request");
          setOtpCode("");
          setPassword("");
          setNewPassword("");
        }
      } catch {
        setError("Network error. Please try again.");
      } finally {
        setBusy(false);
      }
      return;
    }

    const nextErrors: Record<string, string> = {};
    if (mode === "register" && !name.trim()) {
      nextErrors.name = "Please enter your name.";
    }
    if (!email.trim() || !email.includes("@")) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (mode === "register" && password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    } else if (!password) {
      nextErrors.password = "Enter your password.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { name, email, password };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not complete request.");
        return;
      }
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setDemoBusy(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (!res.ok) {
        setError("Could not start demo session.");
        return;
      }
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setDemoBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="text-center">
        <h1 className="font-poster text-2xl sm:text-3xl uppercase leading-[1.25] tracking-tight text-ink">
          {mode === "login"
            ? "Sign in to StampKit"
            : mode === "register"
              ? "Create merchant account"
              : "Reset your password"}
        </h1>
        <p className="mt-2 text-sm text-ink/70">
          {mode === "login"
            ? "Access your saved loyalty cards, member lists, and print batches."
            : mode === "register"
              ? "Save private loyalty programs and keep your shop data separate."
              : "We'll email a 6-digit code from mailsfromstampkit@gmail.com."}
        </p>
      </div>

      <div className="border-2 border-ink bg-surface p-6">
        <div className="space-y-5">
          {fromBuilder && (
            <div className="border border-brand bg-background px-3.5 py-2.5 text-xs font-semibold text-ink">
              Sign in or create a free account to publish your draft card. It
              stays saved right where you left off.
            </div>
          )}
          {mode !== "forgot" && (
            <SegmentedControl
              label="Account mode"
              value={mode}
              layout="fill"
              onChange={(next) => {
                setMode(next as "login" | "register");
                setError(null);
                setNotice(null);
              }}
            >
              <SegmentedControlItem value="login" label="Sign in" />
              <SegmentedControlItem value="register" label="Create account" />
            </SegmentedControl>
          )}

          {notice && (
            <div
              role="status"
              className="border-2 border-ink bg-background px-4 py-3 text-xs font-bold text-ink"
            >
              {notice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="border-2 border-brand bg-surface px-4 py-3 text-xs font-bold text-brand"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <TextInput
                  label="Your name"
                  value={name}
                  onChange={(val) => {
                    setName(val);
                    setFieldErrors((prev) => ({ ...prev, name: "" }));
                  }}
                  placeholder="Akshobya"
                  isRequired
                  width="100%"
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs font-bold text-ink underline underline-offset-2">
                    {fieldErrors.name}
                  </p>
                )}
              </div>
            )}

            <div>
              <TextInput
                type="email"
                label="Email address"
                value={email}
                onChange={(val) => {
                  setEmail(val);
                  setFieldErrors((prev) => ({ ...prev, email: "" }));
                }}
                placeholder="you@yourshop.com"
                autoComplete="email"
                isRequired
                width="100%"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs font-bold text-ink underline underline-offset-2">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            {mode !== "forgot" ? (
              <div>
                <div className="flex items-end justify-between mb-1">
                  <span className="sr-only">Password</span>
                </div>
                <TextInput
                  type="password"
                  label="Password"
                  value={password}
                  onChange={(val) => {
                    setPassword(val);
                    setFieldErrors((prev) => ({ ...prev, password: "" }));
                  }}
                  placeholder={
                    mode === "register"
                      ? "At least 6 characters"
                      : "Enter password"
                  }
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  isRequired
                  width="100%"
                />
                {fieldErrors.password && (
                  <p className="mt-1 text-xs font-bold text-ink underline underline-offset-2">
                    {fieldErrors.password}
                  </p>
                )}
                {mode === "login" && (
                  <div className="mt-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setResetStep("request");
                        setError(null);
                        setNotice(null);
                        setFieldErrors({});
                      }}
                      className="text-xs font-bold text-brand hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}
              </div>
            ) : resetStep === "verify" ? (
              <>
                <div>
                  <TextInput
                    label="6-digit code"
                    value={otpCode}
                    onChange={(val) => {
                      setOtpCode(val.replace(/\D/g, "").slice(0, 6));
                      setFieldErrors((prev) => ({ ...prev, otpCode: "" }));
                    }}
                    placeholder="123456"
                    isRequired
                    width="100%"
                  />
                  {fieldErrors.otpCode && (
                    <p className="mt-1 text-xs font-bold text-brand">
                      {fieldErrors.otpCode}
                    </p>
                  )}
                </div>
                <div>
                  <TextInput
                    type="password"
                    label="New password"
                    value={newPassword}
                    onChange={(val) => {
                      setNewPassword(val);
                      setFieldErrors((prev) => ({ ...prev, newPassword: "" }));
                    }}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                    isRequired
                    width="100%"
                  />
                  {fieldErrors.newPassword && (
                    <p className="mt-1 text-xs font-bold text-brand">
                      {fieldErrors.newPassword}
                    </p>
                  )}
                </div>
              </>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              width="100%"
              label={
                mode === "login"
                  ? "Sign in"
                  : mode === "register"
                    ? "Create account"
                    : resetStep === "request"
                      ? "Send 6-digit code"
                      : "Reset password"
              }
              isLoading={busy}
              isDisabled={demoBusy}
              icon={
                mode === "login" ? (
                  <LogInIcon corner="sharp" size={16} />
                ) : mode === "register" ? (
                  <UserPlusIcon corner="sharp" size={16} />
                ) : undefined
              }
            />

            {mode === "forgot" && (
              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setResetStep("request");
                    setError(null);
                    setNotice(null);
                    setFieldErrors({});
                  }}
                  className="font-bold text-ink/70 hover:text-ink underline underline-offset-2"
                >
                  Back to sign in
                </button>
                {resetStep === "verify" && (
                  <button
                    type="button"
                    onClick={() => {
                      setResetStep("request");
                      setOtpCode("");
                      setError(null);
                    }}
                    className="font-bold text-brand hover:underline"
                  >
                    Resend code
                  </button>
                )}
              </div>
            )}
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-1 border-t border-line" />
            <span className="px-3 text-xs font-medium text-ink-muted">
              or explore first
            </span>
            <div className="flex-1 border-t border-line" />
          </div>

          <div className="space-y-2">
            <Button
              variant="secondary"
              size="md"
              width="100%"
              label="Continue as Demo Merchant"
              isLoading={demoBusy}
              isDisabled={busy}
              onClick={handleDemo}
            />
            <p className="text-center font-mono text-[11px] text-ink-muted">
              demo@stampkit.app / stampkit123
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
