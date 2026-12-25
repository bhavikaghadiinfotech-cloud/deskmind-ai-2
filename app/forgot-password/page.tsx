"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Hexagon, ArrowLeft, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [isError, setIsError] = useState(false);

 async function handleForgotPassword(
  event: FormEvent<HTMLFormElement>
) {
  event.preventDefault();

  setLoading(true);
  setMessage("");
  setIsError(false);

  const supabase = createClient();

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      }
    );

    if (error) throw error;

    setMessage(
      "If your email is registered, you will receive a password reset link."
    );

  } catch (error: unknown) {
    setIsError(true);

    console.error("Password reset error:", error);

    setMessage(
      error instanceof Error
        ? error.message
        : "Unable to send reset link."
    );

  } finally {
    setLoading(false);
  }
}

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#151d31] to-[#282147] text-white flex flex-col">

      <header className="w-full max-w-[1320px] mx-auto px-6 py-6 flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold">
          <span className="bg-[#6750e8] p-2 rounded-lg">
            <Hexagon size={22} />
          </span>
          DeskMind <span className="text-[#b7a9ff]">AI</span>
        </Link>

        <Link href="/login" className="flex items-center gap-2 text-sm text-slate-300">
          <ArrowLeft size={16} />
          Back to login
        </Link>
      </header>

      <div className="flex flex-1 items-center justify-center px-5 py-12">

        <div className="w-full max-w-md bg-white/5 border border-white/10 rounded-2xl p-8 shadow-xl">

          <div className="w-14 h-14 rounded-xl bg-[#6750e8] flex items-center justify-center mx-auto mb-6">
            <Mail size={26} />
          </div>

          <h1 className="text-3xl font-bold text-center mb-3">
            Forgot Password?
          </h1>

          <p className="text-slate-400 text-center mb-8">
            Enter your email address and we'll send you a password reset link.
          </p>

          <form onSubmit={handleForgotPassword} className="space-y-5">

            <div>
              <label htmlFor="email" className="block text-sm mb-2">
                Email Address
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                autoComplete="email"
                required
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 outline-none focus:border-[#6750e8]"
              />
            </div>

            {message && (
              <p role="status" className={`text-sm ${isError ? "text-red-400" : "text-green-400"}`}>
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#6750e8] hover:bg-[#5941d8] rounded-lg py-3 font-semibold transition disabled:opacity-50"
            >
              {loading ? "Sending..." : "Send Reset Link"}
            </button>

          </form>

          <p className="text-center text-sm text-slate-400 mt-6">
            Remember your password?{" "}
            <Link href="/login" className="text-[#b7a9ff]">
              Sign in
            </Link>
          </p>

        </div>
      </div>
    </main>
  );
}