"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UserPlus, Loader2 } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { ApiError } from "@/lib/api";
import GlassSurface from "@/components/GlassSurface";
import LiquidDistortionLayer from "@/components/LiquidDistortionLayer";

export default function RegisterPage() {
  const router = useRouter();
  const register = useAuthStore((s) => s.register);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setGeneralError("");
    setFieldErrors({});

    try {
      await register(name, email, password, passwordConfirmation);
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
        <div className="absolute top-1/4 right-1/3 w-72 h-72 rounded-full bg-accent-orange opacity-30 blur-[120px]" />
        <div className="absolute bottom-1/4 left-1/4 w-64 h-64 rounded-full bg-accent-purple opacity-25 blur-[100px]" />
      </div>
      <div className="absolute inset-0 -z-10">
        <LiquidDistortionLayer id="register" />
      </div>

      <GlassSurface className="w-full max-w-md rounded-2xl p-8">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="font-display text-3xl font-bold tracking-tight mb-2">
            Buat Akun Genjreng
          </h1>
          <p className="text-text-secondary text-sm">
            Sudah punya akun?{" "}
            <Link
              href="/login"
              className="text-accent-magenta hover:underline"
            >
              Masuk di sini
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
          {/* Name */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className="text-sm font-medium text-text-secondary">
              Nama
            </label>
            <input
              id="name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl bg-bg-base border border-border-subtle px-4 py-3
                         text-sm text-text-primary placeholder:text-text-secondary/50
                         focus:outline-none focus:ring-2 focus:ring-accent-magenta/40
                         transition-shadow"
              placeholder="Nama lengkap"
            />
            {fieldErrors.name?.map((msg) => (
              <p key={msg} className="text-xs text-accent-magenta">{msg}</p>
            ))}
          </div>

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
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl bg-bg-base border border-border-subtle px-4 py-3
                         text-sm text-text-primary placeholder:text-text-secondary/50
                         focus:outline-none focus:ring-2 focus:ring-accent-magenta/40
                         transition-shadow"
              placeholder="Minimal 8 karakter"
            />
            {fieldErrors.password?.map((msg) => (
              <p key={msg} className="text-xs text-accent-magenta">{msg}</p>
            ))}
          </div>

          {/* Password confirmation */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="password_confirmation" className="text-sm font-medium text-text-secondary">
              Konfirmasi Password
            </label>
            <input
              id="password_confirmation"
              type="password"
              required
              autoComplete="new-password"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              className="w-full rounded-xl bg-bg-base border border-border-subtle px-4 py-3
                         text-sm text-text-primary placeholder:text-text-secondary/50
                         focus:outline-none focus:ring-2 focus:ring-accent-magenta/40
                         transition-shadow"
              placeholder="Ulangi password"
            />
            {fieldErrors.password_confirmation?.map((msg) => (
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
              <UserPlus size={18} />
            )}
            {loading ? "Memproses…" : "Daftar"}
          </button>
        </form>
      </GlassSurface>
    </div>
  );
}
