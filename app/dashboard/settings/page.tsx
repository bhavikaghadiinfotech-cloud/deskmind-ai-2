
"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  ArrowLeft,
  Save,
  Lock,
  Camera,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [userId, setUserId] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [avatarPath, setAvatarPath] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  // Load logged-in user profile
  useEffect(() => {
    async function getProfile() {
      try {
        const supabase = createClient();

        const { data, error } = await supabase.auth.getUser();

        if (error || !data.user) {
          router.replace("/login");
          return;
        }

        const user = data.user;

        setUserId(user.id);
        setEmail(user.email || "");

        setFullName(
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          ""
        );

        const path = user.user_metadata?.avatar_path || "";

        setAvatarPath(path);

        if (path) {
          const { data: signedData, error: signedError } =
            await supabase.storage
              .from("avatars")
              .createSignedUrl(path, 3600);

          if (signedError) {
            setIsError(true);
            setMessage("Unable to load profile photo.");
          } else if (signedData) {
            setAvatarUrl(signedData.signedUrl);
          }
        }
      } catch {
        setIsError(true);
        setMessage("Unable to load profile.");
      } finally {
        setLoading(false);
      }
    }

    getProfile();
  }, [router]);

  // Upload profile photo
  async function handleUpload(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || !userId || uploading || saving) return;

    setMessage("");
    setIsError(false);

    const allowedTypes: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };

    if (!allowedTypes[file.type]) {
      setIsError(true);
      setMessage("Only JPG, PNG and WEBP images are allowed.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setIsError(true);
      setMessage("Image size must be less than 2 MB.");
      return;
    }

    setUploading(true);

    try {
      const supabase = createClient();

      const extension = allowedTypes[file.type];

      const filePath =
        `${userId}/${crypto.randomUUID()}.${extension}`;

      // Upload new image
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, {
          cacheControl: "3600",
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      // Generate private signed URL
      const { data: signedData, error: signedError } =
        await supabase.storage
          .from("avatars")
          .createSignedUrl(filePath, 3600);

      if (signedError || !signedData) {
        await supabase.storage
          .from("avatars")
          .remove([filePath]);

        throw new Error("Unable to generate profile image URL.");
      }

      // Save image path in user metadata
      const { error: updateError } =
        await supabase.auth.updateUser({
          data: {
            avatar_path: filePath,
          },
        });

      if (updateError) {
        await supabase.storage
          .from("avatars")
          .remove([filePath]);

        throw updateError;
      }

      // Delete previous photo
      let cleanupFailed = false;

      if (avatarPath && avatarPath !== filePath) {
        const { error: cleanupError } = await supabase.storage
          .from("avatars")
          .remove([avatarPath]);

        cleanupFailed = Boolean(cleanupError);
      }

      setAvatarPath(filePath);
      setAvatarUrl(signedData.signedUrl);

      setMessage(
        cleanupFailed
          ? "Profile photo updated, but the previous image could not be deleted."
          : "Profile photo updated successfully."
      );

      router.refresh();
    } catch (error) {
      setIsError(true);

      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to upload profile photo."
      );
    } finally {
      setUploading(false);
    }
  }

  // Remove profile photo
  async function handleRemovePhoto() {
    if (!avatarPath || uploading || saving) return;

    setUploading(true);
    setMessage("");
    setIsError(false);

    try {
      const supabase = createClient();

      const { error: updateError } =
        await supabase.auth.updateUser({
          data: {
            avatar_path: null,
          },
        });

      if (updateError) {
        throw updateError;
      }

      const { error: removeError } = await supabase.storage
        .from("avatars")
        .remove([avatarPath]);

      setAvatarPath("");
      setAvatarUrl("");

      if (removeError) {
        setIsError(true);
        setMessage(
          "Photo removed from profile, but the stored file could not be deleted."
        );
      } else {
        setMessage("Profile photo removed successfully.");
      }

      router.refresh();
    } catch (error) {
      setIsError(true);

      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to remove profile photo."
      );
    } finally {
      setUploading(false);
    }
  }

  // Save personal information
  async function handleSave(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (uploading || saving) return;

    setMessage("");
    setIsError(false);

    if (!fullName.trim()) {
      setIsError(true);
      setMessage("Please enter your full name.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: fullName.trim(),
        },
      });

      if (error) {
        throw error;
      }

      setMessage("Profile updated successfully.");
      router.refresh();
    } catch (error) {
      setIsError(true);

      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8FC] text-slate-600">
        Loading profile...
      </div>
    );
  }

  if (!userId) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F6F8FC]">
        <p>Unable to load your account.</p>
        <Link href="/login" className="text-[#6554E8]">
          Back to Login
        </Link>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#F6F8FC] text-[#152036] p-6 md:p-10">

      <div className="max-w-[1000px] mx-auto">

        {/* Back to Dashboard */}
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-[#6554E8] mb-8"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        {/* Page Heading */}
        <h1 className="text-3xl font-bold mb-2">
          Account Settings
        </h1>

        <p className="text-slate-500 mb-8">
          Manage your personal information and account security.
        </p>

        {/* Personal Information */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">

          <h2 className="text-xl font-semibold mb-6">
            Personal Information
          </h2>

          {/* Profile Photo */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-6 pb-8 mb-8 border-b border-slate-200">

            <div className="relative w-24 h-24 shrink-0">

              <div className="w-full h-full rounded-full bg-violet-50 text-[#6554E8] flex items-center justify-center overflow-hidden">

                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Your profile photo"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-3xl font-bold">
                    {fullName
                      ? fullName.charAt(0).toUpperCase()
                      : <User size={36} />}
                  </span>
                )}

              </div>

              <button
                type="button"
                aria-label="Upload profile photo"
                disabled={uploading || saving}
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 bg-[#6554E8] text-white rounded-full p-2 border-2 border-white"
              >
                <Camera size={16} />
              </button>

            </div>

            <div>

              <h3 className="font-semibold text-lg">
                Profile Photo
              </h3>

              <p className="text-sm text-slate-500 mt-1 mb-4">
                JPG, PNG or WEBP. Maximum file size 2 MB.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleUpload}
                className="hidden"
              />

              <div className="flex flex-wrap gap-3">

                <button
                  type="button"
                  disabled={uploading || saving}
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-[#6554E8] hover:bg-[#5140D5] text-white px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
                >
                  {uploading
                    ? "Processing..."
                    : "Upload Photo"}
                </button>

                {avatarPath && (

                  <button
                    type="button"
                    disabled={uploading || saving}
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-2 border border-red-200 text-red-600 hover:bg-red-50 px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                    Remove
                  </button>

                )}

              </div>

            </div>

          </div>

          {/* Profile Form */}
          <form
            onSubmit={handleSave}
            className="space-y-6"
          >

            {/* Full Name */}
            <div>

              <label
                htmlFor="fullName"
                className="block text-sm font-medium mb-2"
              >
                Full Name
              </label>

              <div className="relative">

                <User
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  maxLength={100}
                  required
                  className="w-full bg-white border border-slate-200 rounded-lg py-3.5 pl-12 pr-4 outline-none focus:border-[#6554E8]"
                />

              </div>

            </div>

            {/* Email Address */}
            <div>

              <label
                htmlFor="email"
                className="block text-sm font-medium mb-2"
              >
                Email Address
              </label>

              <div className="relative">

                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="email"
                  type="email"
                  value={email}
                  readOnly
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-3.5 pl-12 pr-4 text-slate-500 cursor-not-allowed"
                />

              </div>

              <p className="text-xs text-slate-500 mt-2">
                Email address cannot be changed here.
              </p>

            </div>

            {/* Status Message */}
            {message && (

              <div
                role={isError ? "alert" : "status"}
                className={`rounded-lg border p-4 text-sm ${
                  isError
                    ? "bg-red-50 border-red-200 text-red-700"
                    : "bg-emerald-50 border-emerald-200 text-emerald-700"
                }`}
              >
                {message}
              </div>

            )}

            {/* Save Changes */}
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-2 bg-[#6554E8] hover:bg-[#5140D5] text-white px-6 py-3 rounded-lg font-medium disabled:opacity-50"
            >
              <Save size={18} />
              {saving ? "Saving..." : "Save Changes"}
            </button>

          </form>

        </div>

        {/* Account Security */}
        <div className="mt-6 bg-white border border-slate-200 rounded-2xl p-6 md:p-8">

          <h2 className="text-xl font-semibold mb-5">
            Account Security
          </h2>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">

            <div className="flex items-center gap-4">

              <div className="bg-violet-50 text-[#6554E8] p-3 rounded-lg">
                <Lock size={22} />
              </div>

              <div>

                <h3 className="font-medium">
                  Password
                </h3>

                <p className="text-sm text-slate-500">
                  Request a link to reset your password.
                </p>

              </div>

            </div>

            <Link
              href="/forgot-password"
              className="text-center border border-[#6554E8] text-[#6554E8] hover:bg-violet-50 px-5 py-3 rounded-lg"
            >
              Change Password
            </Link>

          </div>

        </div>

      </div>

    </main>
  );
}