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
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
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
          {mode === "login" ? "Sign in to StampKit" : "Create merchant account"}
        </h1>
        <p className="mt-2 text-sm text-ink/70">
          {mode === "login"
            ? "Access your saved loyalty cards, member lists, and print batches."
            : "Save private loyalty programs and keep your shop data separate."}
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
          <SegmentedControl
            label="Account mode"
            value={mode}
            layout="fill"
            onChange={(next) => {
              setMode(next as "login" | "register");
              setError(null);
            }}
          >
            <SegmentedControlItem value="login" label="Sign in" />
            <SegmentedControlItem value="register" label="Create account" />
          </SegmentedControl>

          {error && (
            <div
              role="alert"
              className="border-2 border-ink bg-surface px-4 py-3 text-xs font-bold text-ink"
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

            <div>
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
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              width="100%"
              label={mode === "login" ? "Sign in" : "Create account"}
              isLoading={busy}
              isDisabled={demoBusy}
              icon={
                mode === "login" ? (
                  <LogInIcon corner="sharp" size={16} />
                ) : (
                  <UserPlusIcon corner="sharp" size={16} />
                )
              }
            />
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
