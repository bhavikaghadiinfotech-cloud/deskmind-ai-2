"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Hexagon,
  ArrowLeft,
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [validSession, setValidSession] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [success, setSuccess] = useState(false);

  // Check recovery session
  useEffect(() => {
    async function checkSession() {
      try {
        const supabase = createClient();

        const url = new URL(window.location.href);
        const code = url.searchParams.get("code");

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);

          if (error) {
            setIsError(true);
            setMessage("Invalid or expired password reset link.");
            return;
          }

          window.history.replaceState({}, "", "/reset-password");
        }

        const { data, error } = await supabase.auth.getUser();

        if (error || !data.user) {
          setIsError(true);
          setMessage(
            "Your reset link is invalid or expired. Please request a new link.",
          );
          return;
        }

        setValidSession(true);
      } catch {
        setIsError(true);
        setMessage("Unable to verify your reset link.");
      } finally {
        setChecking(false);
      }
    }

    checkSession();
  }, []);

  // Update password
  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setIsError(false);

    if (!validSession) {
      setIsError(true);
      setMessage("Please request a new password reset link.");
      return;
    }

    if (password.length < 8) {
      setIsError(true);
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setIsError(true);
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        setIsError(true);
        setMessage(error.message);
        return;
      }

      await supabase.auth.signOut();

      setSuccess(true);
      setMessage("Your password has been updated successfully.");
    } catch {
      setIsError(true);
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#151d31] to-[#282147] flex flex-col text-white">
      {/* Header */}
      <header className="w-full max-w-[1320px] mx-auto px-6 py-6 flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold">
          <span className="bg-[#6750e8] p-2 rounded-lg">
            <Hexagon size={22} />
          </span>
          DeskMind
          <span className="text-[#b7a9ff]">AI</span>
        </Link>

        <Link
          href="/"
          className="flex items-center gap-2 text-sm text-slate-300 hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to home
        </Link>
      </header>

      {/* Reset Password Section */}
      <section className="flex-1 flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-[460px] bg-white/[0.05] border border-white/10 rounded-2xl p-8 sm:p-10 shadow-2xl backdrop-blur-xl">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-[#6750e8]/20 rounded-2xl flex items-center justify-center text-[#b7a9ff]">
              {success ? <CheckCircle size={30} /> : <Lock size={30} />}
            </div>
          </div>

          <h1 className="text-3xl font-bold text-center mb-3">
            {success ? "Password Updated!" : "Reset Password"}
          </h1>

          <p className="text-slate-400 text-center text-sm leading-6 mb-8">
            {success
              ? "You can now sign in using your new password."
              : "Create a new secure password for your DeskMind AI account."}
          </p>

          {checking && (
            <p role="status" className="text-center text-slate-300">
              Verifying your reset link...
            </p>
          )}

          {!checking && validSession && !success && (
            <form onSubmit={handleResetPassword} className="space-y-5">
              {/* New Password */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium mb-2"
                >
                  New Password
                </label>

                <div className="relative">
                  <Lock
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Enter new password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                    className="w-full bg-[#171d32] border border-white/10 rounded-lg py-3.5 pl-12 pr-12 outline-none focus:border-[#8b75ff]"
                  />

                  <button
                    type="button"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                <p className="text-xs text-slate-400 mt-2">
                  Minimum 8 characters.
                </p>
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-medium mb-2"
                >
                  Confirm Password
                </label>

                <div className="relative">
                  <Lock
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="w-full bg-[#171d32] border border-white/10 rounded-lg py-3.5 pl-12 pr-12 outline-none focus:border-[#8b75ff]"
                  />

                  <button
                    type="button"
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#6750e8] hover:bg-[#7863f2] rounded-lg py-3.5 font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? "Updating..." : "Reset Password"}
              </button>
            </form>
          )}

          {/* Status Message */}
          {message && (
            <div
              role={isError ? "alert" : "status"}
              className={`mt-5 rounded-lg border p-4 text-sm ${
                isError
                  ? "bg-red-500/10 border-red-500/20 text-red-300"
                  : "bg-green-500/10 border-green-500/20 text-green-300"
              }`}
            >
              {message}
            </div>
          )}

          {success && (
            <button
              type="button"
              onClick={() => {
                router.replace("/login");
                router.refresh();
              }}
              className="w-full mt-5 bg-[#6750e8] hover:bg-[#7863f2] rounded-lg py-3.5 font-semibold"
            >
              Continue to Login
            </button>
          )}

          {!checking && !validSession && (
            <Link
              href="/forgot-password"
              className="block text-center mt-5 bg-[#6750e8] hover:bg-[#7863f2] rounded-lg py-3.5 font-semibold"
            >
              Request New Reset Link
            </Link>
          )}

          {!success && (
            <div className="mt-7 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 text-sm text-[#b7a9ff] hover:text-white"
              >
                <ArrowLeft size={16} />
                Back to Login
              </Link>
            </div>
          )}
        </div>
      </section>

      <footer className="py-6 text-center text-sm text-slate-500">
        <div className="mt-6 border-t border-slate-700 px-4 py-5 text-center text-sm text-slate-400">
          © 2026{" "}
          <a
            href="https://www.aghadiinfotech.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-white transition-colors hover:text-violet-400"
          >
            Aghadi Infotech
          </a>
          . All rights reserved.
        </div>
      </footer>
    </main>
  );
}
