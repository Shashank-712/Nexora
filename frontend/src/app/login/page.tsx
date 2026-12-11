"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LockKeyhole, ArrowRight } from "lucide-react";
import { getAccessToken, saveAccessToken } from "@/lib/api";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (getAccessToken()) {
      router.replace("/");
    }
  }, [router]);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          username: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const detail = data.detail;

        if (Array.isArray(detail)) {
          throw new Error(
            detail
              .map((item: { loc?: unknown[]; msg?: string }) => {
                const field =
                  Array.isArray(item.loc) && item.loc.length > 1
                    ? item.loc.slice(1).join(".")
                    : "field";

                return `${field}: ${item.msg ?? "Invalid value"}`;
              })
              .join("; ")
          );
        }

        throw new Error(
          typeof detail === "string" ? detail : "Login failed"
        );
      }

      const token =
        typeof data === "string"
          ? data
          : data.access_token ?? data.token;

      if (!token) {
        throw new Error("Backend did not return an access token");
      }

      saveAccessToken(token);
      router.replace("/");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#09090d] px-4 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#111118] p-8">
        <div className="mb-8">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-600/15 text-violet-400">
            <LockKeyhole size={24} />
          </div>

          <h1 className="text-3xl font-semibold">Welcome back</h1>

          <p className="mt-2 text-sm text-zinc-500">
            Sign in to your Nexora workspace.
          </p>
        </div>

        <form onSubmit={handleLogin}>
          <label className="mb-2 block text-sm text-zinc-400">
            Email
          </label>

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mb-5 w-full rounded-xl border border-white/10 bg-[#09090d] p-3 text-sm outline-none focus:border-violet-500"
          />

          <label className="mb-2 block text-sm text-zinc-400">
            Password
          </label>

          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            className="mb-6 w-full rounded-xl border border-white/10 bg-[#09090d] p-3 text-sm outline-none focus:border-violet-500"
          />

          {error && (
            <div className="mb-5 whitespace-pre-line rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <button
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3 text-sm font-medium transition hover:bg-violet-500 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <ArrowRight size={17} />
            )}

            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}