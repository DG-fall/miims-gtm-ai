"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuthContext } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useT } from "@/contexts/LocaleContext";

export default function RegisterPage() {
  const router = useRouter();
  const { signUp } = useAuthContext();
  const { success, error: showError } = useToast();
  const t = useT();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFormError(null);

    if (password !== confirmPassword) {
      setFormError(t.auth.passwordMismatch);
      setLoading(false);
      return;
    }

    try {
      await signUp(email, password);
      success(t.auth.registerSuccess);
      router.push("/dashboard");
    } catch (err) {
      const message = err instanceof Error ? err.message : t.auth.registerError;
      setFormError(message);
      showError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm">
      <div className="flex flex-col items-center mb-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl mb-4" style={{ background: "var(--color-brand-600)" }}>
          <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-white">{t.common.appName}</h1>
        <p className="text-sm text-slate-400 mt-1">{t.auth.registerTitle}</p>
      </div>

      <div className="bg-white rounded-2xl shadow-modal p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label={t.auth.email}
            type="email"
            placeholder={t.auth.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
          <Input
            label={t.auth.password}
            type="password"
            placeholder={t.auth.passwordPlaceholder}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
          />
          <Input
            label={t.auth.confirmPassword}
            type="password"
            placeholder={t.auth.passwordPlaceholder}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            autoComplete="new-password"
          />

          {formError && (
            <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3">
              <p className="text-sm text-red-700">{formError}</p>
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
            {t.auth.registerBtn}
          </Button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          {t.auth.haveAccount}{" "}
          <Link href="/login" className="font-medium transition-colors" style={{ color: "var(--color-brand-600)" }}>
            {t.auth.loginLink}
          </Link>
        </p>
      </div>
    </div>
  );
}
