"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogIn, Loader2 } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { ApiError } from "@/lib/api";
import GlassSurface from "@/components/GlassSurface";
import LiquidDistortionLayer from "@/components/LiquidDistortionLayer";

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setGeneralError("");
    setFieldErrors({});

    try {
      await login(email, password);
      router.replace("/");
    } catch (err) {
      if (err instanceof ApiError) {
        setGeneralError(err.message);
        setFieldErrors(err.errors);
      } else {
        setGeneralError("Terjadi kesalahan. Coba lagi nanti.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex items-center justify-center min-h-[calc(100vh-6rem)] px-4">
      {/* Background accent blobs */}
      <div className="absolute inset-0 -z-20 overflow-hidden">
        <div className="absolute top-1/4 left-1/3 w-72 h-72 rounded-full bg-accent-magenta opacity-30 blur-[120px]" />
        <div className="absolute bottom-1/3 right-1/4 w-64 h-64 rounded-full bg-accent-purple opacity-25 blur-[100px]" />
      </div>
      <div className="absolute inset-0 -z-10">
        <LiquidDistortionLayer id="login" />
      </div>

      <GlassSurface className="w-full max-w-md rounded-2xl p-8">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="font-display text-3xl font-bold tracking-tight mb-2">
            Masuk ke Genjreng
          </h1>
          <p className="text-text-secondary text-sm">
            Belum punya akun?{" "}
            <Link
              href="/register"
              className="text-accent-magenta hover:underline"
            >
              Daftar di sini
            </Link>
          </p>
        </div>

        {/* General error */}
        {generalError && (
          <div className="mb-4 rounded-xl bg-accent-magenta/10 border border-accent-magenta/30 px-4 py-3 text-sm text-accent-magenta">
            {generalError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* Email */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium text-text-secondary">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl bg-bg-base border border-border-subtle px-4 py-3
                         text-sm text-text-primary placeholder:text-text-secondary/50
                         focus:outline-none focus:ring-2 focus:ring-accent-magenta/40
                         transition-shadow"
              placeholder="nama@email.com"
            />
            {fieldErrors.email?.map((msg) => (
              <p key={msg} className="text-xs text-accent-magenta">{msg}</p>
            ))}
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium text-text-secondary">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl bg-bg-base border border-border-subtle px-4 py-3
                         text-sm text-text-primary placeholder:text-text-secondary/50
                         focus:outline-none focus:ring-2 focus:ring-accent-magenta/40
                         transition-shadow"
              placeholder="••••••••"
            />
            {fieldErrors.password?.map((msg) => (
              <p key={msg} className="text-xs text-accent-magenta">{msg}</p>
            ))}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl
                       bg-accent-magenta text-white font-medium py-3
                       hover:brightness-110 active:scale-[0.98]
                       transition-all duration-150 disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <LogIn size={18} />
            )}
            {loading ? "Memproses…" : "Masuk"}
          </button>
        </form>
      </GlassSurface>
    </div>
  );
}
