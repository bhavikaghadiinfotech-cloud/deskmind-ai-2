import Link from "next/link";

import {
  Bot,
  FolderOpen,
  Database,
  MessageCircle,
  Settings,
  ArrowRight,
} from "lucide-react";

const quickLinks = [
  {
    title: "AI Agents",
    description: "Create and manage your AI agents.",
    href: "/agents",
    icon: Bot,
  },
  {
    title: "Knowledge Base",
    description: "Upload and manage business documents.",
    href: "/knowledge-base",
    icon: FolderOpen,
  },
  {
    title: "Knowledge Index",
    description: "Generate embeddings and test knowledge search.",
    href: "/knowledge-index",
    icon: Database,
  },
  {
    title: "Test AI Agent",
    description: "Test your AI agent in the chat playground.",
    href: "/agent-chat",
    icon: MessageCircle,
  },
  {
    title: "Account Settings",
    description: "Manage your profile and account details.",
    href: "/account",
    icon: Settings,
  },
  {
  title: "Chat Widget",
  description: "Preview your floating AI chat widget.",
  href: "/widget",
  icon: MessageCircle,
},
];

export default function DashboardQuickLinks() {
  return (
    <section className="mt-8">
      <h2 className="mb-4 text-xl font-bold text-[#192235]">
        Quick access
      </h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {quickLinks.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:border-[#6750e8] hover:shadow-md"
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-[#f0edff] text-[#6750e8]">
                <Icon size={22} />
              </div>

              <h3 className="text-base font-semibold text-[#192235]">
                {item.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                {item.description}
              </p>

              <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#6750e8]">
                Open page

                <ArrowRight
                  size={16}
                  className="transition-transform group-hover:translate-x-1"
                />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}