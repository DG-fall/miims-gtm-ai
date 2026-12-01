"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuthContext } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useT } from "@/contexts/LocaleContext";

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useAuthContext();
  const { success, error: showError } = useToast();
  const t = useT();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFormError(null);

    try {
      await signIn(email, password);
      success(t.auth.loginSuccess);
      router.push("/dashboard");
    } catch (err) {
      const message = err instanceof Error ? err.message : t.auth.invalidCredentials;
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
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-white">{t.common.appName}</h1>
        <p className="text-sm text-slate-400 mt-1">{t.auth.loginTitle}</p>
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
            autoComplete="current-password"
          />

          {formError && (
            <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3">
              <p className="text-sm text-red-700">{formError}</p>
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
            {t.auth.loginBtn}
          </Button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          {t.auth.noAccount}{" "}
          <Link href="/register" className="font-medium transition-colors" style={{ color: "var(--color-brand-600)" }}>
            {t.auth.createAccount}
          </Link>
        </p>
      </div>
    </div>
  );
}