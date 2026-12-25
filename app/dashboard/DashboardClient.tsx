"use client";

import { logout } from "./actions";
import { LogOut } from "lucide-react";

import { useState } from "react";
import Link from "next/link";
import {
  Settings,
  LayoutDashboard,
  FileText,
  Bot,
  MessageCircle,
  Users,
  CreditCard,
  CodeXml,
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Zap,
  Hexagon,
  Menu,
  X,
} from "lucide-react";

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { name: "Knowledge base", icon: FileText, href: "/knowledge-base" },
  { name: "Agent settings", icon: Bot, href: "/agent-settings" },
  { name: "Conversations", icon: MessageCircle, href: "/conversations" },
  { name: "Leads", icon: Users, href: "/leads" },
  { name: "Billing & plans", icon: CreditCard, href: "/billing" },
  { name: "Widget & embed", icon: CodeXml, href: "/widget" },
  { name: "Settings", icon: Settings, href: "/dashboard/settings" },
];

const stats = [
  {
    title: "Conversations",
    value: "186",
    detail: "+12% this week",
    icon: MessageCircle,
    positive: true,
  },
  {
    title: "Messages",
    value: "1,248",
    detail: "752 remaining",
    icon: Zap,
    positive: false,
  },
  {
    title: "New leads",
    value: "42",
    detail: "+8 this week",
    icon: Users,
    positive: true,
  },
  {
    title: "Documents",
    value: "6",
    detail: "All synced",
    icon: FileText,
    positive: false,
  },
];

const conversations = [
  {
    name: "Alex Morgan",
    message: "Do you accept insurance?",
    status: "Resolved",
    time: "2 min ago",
  },
  {
    name: "Priya Shah",
    message: "I'd like to book a cleaning.",
    status: "Lead",
    time: "18 min ago",
  },
  {
    name: "Chris Lee",
    message: "What are your hours?",
    status: "Open",
    time: "1 hour ago",
  },
];

type DashboardProps = { name: string; email: string; initials: string; avatarUrl?: string };

export default function DashboardClient({ name, email, initials, avatarUrl }: DashboardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-[#152036]">

      {/* Mobile overlay */}
      {menuOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[246px]
        flex-col overflow-y-auto bg-[#152036] text-white transition-transform
        lg:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-3 px-6 py-7">
          <div className="rounded-xl bg-[#6554E8] p-2">
            <Hexagon size={20} />
          </div>
          <span className="text-xl font-bold">
            DeskMind <span className="text-[#B2A8FF]">AI</span>
          </span>

          <button
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="ml-auto lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Workspace */}
        <div className="mx-4 mb-6 flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-600 text-xs">
            SD
          </div>

          <div className="flex-1">
            <p className="text-sm font-semibold">Smile Dental</p>
            <p className="text-xs text-slate-400">Demo workspace</p>
          </div>

          <ChevronDown size={14} className="text-slate-400" />
        </div>

        <p className="mb-3 px-6 text-[10px] font-semibold uppercase text-slate-400">
          Workspace
        </p>

        {/* Navigation */}
        <nav className="space-y-1 px-3">
          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              aria-current={
                item.name === "Dashboard" ? "page" : undefined
              }
              className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors ${
                item.name === "Dashboard"
                  ? "bg-[#343B59] font-semibold text-white"
                  : "text-slate-300 hover:bg-white/10"
              }`}
            >
              <item.icon size={18} />
              {item.name}
            </Link>
          ))}
        </nav>

        {/* Bottom plan */}
        <div className="mt-auto p-4">
          <div className="rounded-xl bg-white/5 p-4">
            <p className="text-sm font-semibold">Starter plan</p>
            <p className="mt-1 text-xs text-slate-400">
              1,248 / 2,000 messages
            </p>

            <div className="mt-3 h-2 rounded-full bg-slate-200">
              <div className="h-2 w-[62.4%] rounded-full bg-violet-400" />
            </div>

            <Link
              href="/billing"
              className="mt-3 block rounded-lg border border-white/10 px-3 py-2 text-center text-sm font-semibold hover:bg-white/10"
            >
              Upgrade plan
            </Link>
          </div>

          <div className="mt-5 flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-600 text-xs">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Profile photo" className="h-full w-full object-cover" />
              ) : initials}
            </div>
            <div className="min-w-0">
              <p className="break-words text-sm font-semibold">{name}</p>
              <p className="break-all text-xs text-slate-400">{email}</p>
            </div>
          </div>
          <form action={logout} className="mx-4 mb-4 mt-4">
                <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/20"
                >
                    <LogOut size={18} />
                    Logout
                </button>
            </form>
        </div>
      </aside>

      {/* Main area */}
      <main className="lg:ml-[246px]">

        {/* Top header */}
        <header className="flex h-[68px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 text-sm sm:gap-3">
            <button
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
              className="rounded-lg p-1 lg:hidden"
            >
              <Menu size={23} />
            </button>

            <span className="hidden text-slate-500 sm:inline">Workspace</span>
            <ChevronRight size={14} className="hidden sm:block" />
            <span className="font-semibold">Dashboard</span>
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:gap-5">
            <Bell size={19} className="text-slate-500" />
            <details className="relative">
              <summary aria-label="Account menu" className="flex h-9 cursor-pointer list-none items-center gap-1 rounded-full bg-violet-50 px-3 text-xs font-semibold text-[#6554E8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 [&::-webkit-details-marker]:hidden">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Profile photo" className="h-7 w-7 shrink-0 rounded-full object-cover" />
                ) : initials}
                <ChevronDown size={14} />
              </summary>
              <div className="absolute right-0 z-30 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                <div className="flex items-center gap-3 border-b border-slate-100 px-3 py-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-violet-50 text-xs font-semibold text-[#6554E8]">
                    {avatarUrl ? <img src={avatarUrl} alt="Profile photo" className="h-full w-full object-cover" /> : initials}
                  </div>
                  <div className="min-w-0">
                  <p className="break-words text-sm font-semibold">{name}</p>
                  <p className="break-all text-xs text-slate-500">{email}</p>
                  </div>
                </div>
                <Link href="/dashboard/settings" className="mt-1 flex items-center gap-2 rounded-lg px-3 py-3 text-sm hover:bg-slate-100">
                  <Settings size={17} /> Account Settings
                </Link>
                <form action={logout}>
                  <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-sm text-red-700 hover:bg-red-50">
                    <LogOut size={17} /> Logout
                  </button>
                </form>
              </div>
            </details>
          </div>
        </header>

        <div className="space-y-5 p-4 sm:p-6 xl:px-9 xl:py-6">

          {/* Page heading */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                Overview
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Welcome back, {name}. Here’s your agent performance.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold">
              <CalendarDays size={16} />
              Last 7 days
            </div>
          </div>

          {/* Agent banner */}
          <section className="flex flex-col gap-4 rounded-xl bg-[#ECE9FF] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-[#6554E8] p-4 text-white">
                <Bot size={25} />
              </div>
              <div>
                <h2 className="text-lg font-bold">
                  Smile Dental Assistant
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Your AI agent is ready to answer.
                </p>
              </div>
            </div>

            <Link
              href="/widget"
              className="flex items-center justify-center gap-2 rounded-lg bg-[#6554E8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#5140D5]"
            >
              <MessageCircle size={17} />
              Test agent
            </Link>
          </section>

          {/* Statistics */}
          <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 xl:grid-cols-4">
            {stats.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-violet-50 p-2 text-[#6554E8]">
                    <item.icon size={17} />
                  </div>
                  <span className="text-xs text-slate-500">
                    {item.title}
                  </span>
                </div>
                <p className="mt-2 text-3xl font-bold">
                  {item.value}
                </p>
                <p
                  className={`mt-1 text-xs ${
                    item.positive
                      ? "text-emerald-700"
                      : "text-slate-500"
                  }`}
                >
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Chart and usage */}
          <div className="grid gap-4 xl:grid-cols-[1.8fr_1fr]">

            {/* Activity chart */}
            <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold">Conversation activity</h2>
              <p className="mt-1 text-xs text-slate-500">
                Messages over the last 7 days
              </p>

              <svg
                viewBox="0 0 680 215"
                className="mt-4 h-auto w-full"
                role="img"
                aria-label="Sample weekly conversation activity line chart"
              >
                {[0, 1, 2, 3].map((i) => (
                  <g key={i}>
                    <text
                      x="0"
                      y={20 + i * 52}
                      fontSize="11"
                      fill="#64748B"
                    >
                      {120 - i * 40}
                    </text>

                    <line
                      x1="30"
                      x2="665"
                      y1={16 + i * 52}
                      y2={16 + i * 52}
                      stroke="#E2E8F0"
                      strokeDasharray="4 5"
                    />
                  </g>
                ))}

                <path
                  d="M30 144 L136 119 L242 126 L348 78 L454 100 L560 48 L665 66 L665 172 L30 172 Z"
                  fill="#6554E8"
                  fillOpacity="0.10"
                />

                <path
                  d="M30 144 L136 119 L242 126 L348 78 L454 100 L560 48 L665 66"
                  fill="none"
                  stroke="#6554E8"
                  strokeWidth="2.7"
                  strokeLinejoin="round"
                />

                {[
                  [30, 144], [136, 119], [242, 126],
                  [348, 78], [454, 100], [560, 48],
                  [665, 66],
                ].map(([x, y], i) => (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r="3.5"
                    fill="white"
                    stroke="#6554E8"
                  />
                ))}

                {["M", "T", "W", "T", "F", "S", "S"].map(
                  (day, i) => (
                    <text
                      key={i}
                      x={30 + i * 105.8}
                      y="197"
                      textAnchor="middle"
                      fontSize="11"
                      fill="#64748B"
                    >
                      {day}
                    </text>
                  )
                )}
              </svg>
            </section>

            {/* Plan usage */}
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-bold">Plan usage</h2>
                <span className="rounded-full bg-violet-50 px-4 py-1 text-xs font-semibold text-[#6554E8]">
                  Starter
                </span>
              </div>

              <div className="mt-5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Messages</span>
                  <span className="font-semibold">
                    1,248 / 2,000
                  </span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-100">
                  <div className="h-2 w-[62.4%] rounded-full bg-[#6554E8]" />
                </div>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Documents</span>
                  <span className="font-semibold">6 / 50</span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-100">
                  <div className="h-2 w-[12%] rounded-full bg-emerald-600" />
                </div>
              </div>

              <p className="mt-4 text-xs text-slate-500">
                Resets on 1 January
              </p>

              <Link
                href="/billing"
                className="mt-3 block w-full rounded-lg border border-slate-200 py-2 text-center text-sm font-semibold hover:bg-slate-50"
              >
                Manage plan
              </Link>
            </section>
          </div>

          {/* Recent conversations */}
          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">
                Recent conversations
              </h2>
              <Link
                href="/conversations"
                className="text-sm font-semibold text-[#6554E8]"
              >
                View all →
              </Link>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-4">Visitor</th>
                    <th className="px-4 py-4">Last message</th>
                    <th className="px-4 py-4">Status</th>
                    <th className="px-4 py-4">Updated</th>
                  </tr>
                </thead>

                <tbody>
                  {conversations.map((item) => (
                    <tr
                      key={item.name}
                      className="border-t border-slate-100"
                    >
                      <td className="px-4 py-4 font-semibold">
                        {item.name}
                      </td>
                      <td className="px-4 py-4 text-slate-500">
                        {item.message}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            item.status === "Resolved"
                              ? "bg-emerald-50 text-emerald-700"
                              : item.status === "Lead"
                              ? "bg-violet-50 text-violet-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-500">
                        {item.time}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

        </div>
      </main>
    </div>
  );
}