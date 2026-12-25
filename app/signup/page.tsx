"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Hexagon, Eye, EyeOff, ArrowLeft, ArrowRight } from "lucide-react";

export default function SignupPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");

  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setMessage("");
    setIsError(false);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const fullName = String(formData.get("fullName") ?? "").trim();
    const companyName = String(formData.get("companyName") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();

    if (!fullName || !companyName || !email) {
      setIsError(true);
      setMessage("Please complete all required fields.");
      return;
    }

    if (password.length < 8) {
      setIsError(true);
      setMessage("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setIsError(true);
      setMessage("Passwords do not match.");
      return;
    }

    if (!formData.has("terms")) {
      setIsError(true);
      setMessage("Please accept the terms and privacy policy.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            company_name: companyName,
          },
          emailRedirectTo: new URL(
            "/auth/callback",
            window.location.origin,
          ).toString(),
        },
      });

      if (error) {
        setIsError(true);
        setMessage(error.message);
        return;
      }

      if (data.session) {
        router.replace("/dashboard");
        router.refresh();
        return;
      }

      form.reset();
      setPassword("");
      setConfirmPassword("");
      setMessage(
        "Check your email for a confirmation link. Open it in the same browser to verify your account.",
      );
    } catch {
      setIsError(true);
      setMessage(
        "Unable to register right now. Check your connection and Supabase configuration.",
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full border border-gray-200 rounded-lg px-4 py-3 text-sm outline-none focus:border-[#6750e8] focus:ring-2 focus:ring-[#6750e8]/20";

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#151d31] to-[#282147] flex flex-col text-white">
      {/* Header */}
      <header className="w-full max-w-[1320px] mx-auto px-6 py-6 flex justify-between items-center gap-4">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold">
          <span className="bg-[#6750e8] p-2 rounded-lg">
            <Hexagon size={22} />
          </span>
          DeskMind
          <span className="text-[#b7a9ff]">AI</span>
        </Link>

        <Link
          href="/"
          className="flex items-center gap-2 text-sm text-slate-300"
        >
          <ArrowLeft size={16} />
          Back to home
        </Link>
      </header>

      {/* Signup Card */}
      <section className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-[500px] bg-white text-[#192235] rounded-2xl shadow-2xl p-7 md:p-10">
          <h1 className="text-3xl font-bold text-center">
            Create your account
          </h1>

          <p className="text-gray-500 text-sm text-center mt-3 mb-7">
            Start building your AI agent today.
          </p>

          {/* Google Signup */}
          <button
            type="button"
            onClick={() => {
              setIsError(false);
              setMessage(
                "Google signup will be available after Google authentication setup.",
              );
            }}
            disabled={loading}
            className="w-full border border-gray-200 rounded-lg py-3 flex items-center justify-center gap-3 hover:bg-gray-50 font-medium text-sm"
          >
            <span className="text-xl font-bold text-blue-500">G</span>
            Continue with Google
          </button>

          {/* Divider */}
          <div className="flex items-center gap-4 my-6">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-400">OR</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {/* Signup Form */}
          <form
            className="space-y-5"
            onSubmit={handleSignup}
            aria-busy={loading}
          >
            {/* Full Name */}
            <div>
              <label
                htmlFor="fullName"
                className="block text-sm font-semibold mb-2"
              >
                Full name
              </label>

              <input
                id="fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                placeholder="Enter your full name"
                required
                className={inputClass}
              />
            </div>

            {/* Company Name */}
            <div>
              <label
                htmlFor="companyName"
                className="block text-sm font-semibold mb-2"
              >
                Company name
              </label>

              <input
                id="companyName"
                name="companyName"
                type="text"
                autoComplete="organization"
                placeholder="Enter your company name"
                required
                className={inputClass}
              />
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-semibold mb-2"
              >
                Email address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                required
                className={inputClass}
              />
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-semibold mb-2"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  required
                  className={`${inputClass} pr-12`}
                />

                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <p className="text-xs text-gray-400 mt-2">
                Must contain at least 8 characters.
              </p>
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-semibold mb-2"
              >
                Confirm password
              </label>

              <div className="relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className={`${inputClass} pr-12`}
                />

                <button
                  type="button"
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {/* Terms */}
            <div className="flex items-start gap-3">
              <input
                id="terms"
                name="terms"
                type="checkbox"
                required
                className="accent-[#6750e8] mt-1"
              />

              <label
                htmlFor="terms"
                className="text-sm text-gray-500 leading-relaxed"
              >
                I agree to the{" "}
                <Link href="/terms" className="text-[#6750e8] font-medium">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="text-[#6750e8] font-medium">
                  Privacy Policy
                </Link>
                .
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#6750e8] hover:bg-[#5942d5] text-white py-3.5 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Creating account..." : "Create account"}
              {!loading && <ArrowRight size={18} />}
            </button>

            {/* Validation Message */}
            {message && (
              <p
                role={isError ? "alert" : "status"}
                className={`text-sm text-center rounded-lg p-3 ${
                  isError
                    ? "bg-red-50 text-red-700"
                    : "bg-violet-50 text-[#6750e8]"
                }`}
              >
                {message}
              </p>
            )}
          </form>

          {/* Login Link */}
          <p className="text-sm text-center text-gray-500 mt-7">
            Already have an account?{" "}
            <Link href="/login" className="text-[#6750e8] font-semibold">
              Log in
            </Link>
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="text-center text-xs text-slate-400 py-6">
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
