import { Suspense } from "react";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

import DashboardClient from "./DashboardClient";

import DashboardQuickLinks from "../../components/dashboard-quick-links";

async function ProtectedDashboard() {
  await connection();

  const supabase = await createClient();

  // Verify authentication
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  // Get user information
  const email = user.email || "";

  const name =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    email.split("@")[0] ||
    "User";

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word: string) => word.charAt(0))
    .join("")
    .toUpperCase();

  // Get profile photo from private storage
  let avatarUrl = "";

  const avatarPath = user.user_metadata?.avatar_path;

  if (
    typeof avatarPath === "string" &&
    avatarPath.startsWith(`${user.id}/`)
  ) {
    const { data } = await supabase.storage
      .from("avatars")
      .createSignedUrl(avatarPath, 3600);

    avatarUrl = data?.signedUrl || "";
  }

  return (
    <div className="min-h-screen bg-[#F6F8FC]">

      {/* Existing Dashboard */}
      <DashboardClient
        name={name}
        email={email}
        initials={initials}
        avatarUrl={avatarUrl}
      />

      {/* New Quick Access Navigation */}
      <div className="mx-auto max-w-7xl px-5 pb-10 sm:px-8">
        <DashboardQuickLinks />
      </div>

    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F6F8FC] text-slate-600">
          Loading dashboard...
        </div>
      }
    >
      <ProtectedDashboard />
    </Suspense>
  );
}