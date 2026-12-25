import Link from "next/link";
import {
  Bot,
  Hexagon,
  ArrowRight,
  FileText,
  Users,
  Code2,
  LayoutDashboard,
  MessageCircle,
  Check,
  Settings,
} from "lucide-react";

const features = [
  {
    icon: FileText,
    title: "Knowledge base",
    description:
      "Upload documents or add a URL. Your agent learns business details.",
  },
  {
    icon: Bot,
    title: "Grounded AI answers",
    description: "Accurate responses based on your own content, not guesswork.",
  },
  {
    icon: Users,
    title: "Lead capture",
    description:
      "Collect contact details and send qualified inquiries to your team.",
  },
  {
    icon: Code2,
    title: "Easy website embed",
    description: "Install with one line of code. Works on desktop and mobile.",
  },
];

const steps = [
  ["Upload your content", "PDFs, files or website pages"],
  ["Customize your agent", "Choose a tone, color and model"],
  ["Embed on your site", "Copy and paste the widget code"],
];

const plans = [
  { name: "Free", price: "0", messages: "100", docs: "5" },
  { name: "Starter", price: "29", messages: "2,000", docs: "50" },
  { name: "Pro", price: "79", messages: "10,000", docs: "200" },
];

function Logo() {
  return (
    <div className="flex items-center gap-2 font-bold text-xl text-white">
      <span className="bg-[#6750e8] p-2 rounded-lg">
        <Hexagon size={20} />
      </span>
      DeskMind <span className="text-[#b7a9ff]">AI</span>
    </div>
  );
}

export default function Home() {
  return (
    <main className="bg-white text-[#192235]">
      <section className="bg-gradient-to-br from-[#151d31] to-[#282147] text-white">
        <header className="max-w-[1440px] mx-auto px-6 lg:px-10 py-5 flex flex-wrap items-center justify-between gap-5">
          <Link href="/">
            <Logo />
          </Link>

          <nav className="hidden md:flex gap-8 text-sm text-slate-300">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#pricing">Pricing</a>
          </nav>

          <div className="flex gap-3 text-sm font-semibold">
            <Link href="/login" className="bg-slate-700 px-5 py-3 rounded-lg">
              Log in
            </Link>
            <Link
              href="/register"
              className="bg-[#6750e8] px-5 py-3 rounded-lg"
            >
              Get started
            </Link>
          </div>
        </header>

        <div className="max-w-[1320px] mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-4xl md:text-6xl font-bold leading-tight">
              Your knowledge.
              <br />
              Your AI agent.
            </h1>

            <p className="mt-10 text-lg text-slate-300 leading-relaxed max-w-lg">
              Turn your business documents into a helpful AI assistant. Answer
              customer questions, capture leads, and stay available around the
              clock.
            </p>

            <div className="flex flex-wrap gap-3 mt-8">
              <Link
                href="/register"
                className="flex items-center gap-2 bg-[#6750e8] hover:bg-[#5942d5] px-6 py-4 rounded-lg font-semibold text-sm"
              >
                <ArrowRight size={18} /> Create my AI agent
              </Link>

              <a
                href="#demo"
                className="bg-[#293449] px-6 py-4 rounded-lg font-semibold text-sm"
              >
                See live demo
              </a>
            </div>

            <p className="mt-4 text-xs text-slate-400">
              Start free • No credit card required
            </p>
          </div>

          <div
            id="demo"
            className="bg-[#f5f6fa] rounded-2xl overflow-hidden shadow-2xl text-[#192235]"
          >
            <div className="bg-white flex items-center gap-2 px-4 py-4">
              <span className="w-2 h-2 rounded-full bg-red-300" />
              <span className="w-2 h-2 rounded-full bg-yellow-300" />
              <span className="w-2 h-2 rounded-full bg-green-300" />
              <span className="mx-auto text-xs text-gray-500">
                Smile Dental Assistant
              </span>
            </div>

            <div className="flex p-4 gap-4 min-h-[340px]">
              <aside className="hidden sm:block w-[145px] shrink-0 bg-[#151f32] text-white rounded-xl p-3">
                <div className="flex items-center gap-2 text-xs font-bold mb-8">
                  <Hexagon size={22} className="text-violet-400" />
                  DeskMind AI
                </div>

                {[
                  { icon: LayoutDashboard, label: "Dashboard" },
                  { icon: FileText, label: "Knowledge base" },
                  { icon: Settings, label: "Agent settings" },
                  { icon: MessageCircle, label: "Conversations" },
                  { icon: Users, label: "Leads" },
                ].map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="flex gap-2 items-center text-[10px] mb-6"
                  >
                    <Icon size={15} /> {label}
                  </div>
                ))}
              </aside>

              <div className="flex-1 min-w-0">
                <h2 className="font-bold text-xl mb-4">Agent overview</h2>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    ["Conversations", "186", "+12% this week"],
                    ["Leads", "42", "+8 this week"],
                  ].map(([label, number, change]) => (
                    <div
                      key={label}
                      className="bg-white border border-gray-200 rounded-xl p-4"
                    >
                      <p className="text-xs text-gray-500">{label}</p>
                      <h3 className="text-3xl font-bold mt-2">{number}</h3>
                      <p className="text-[10px] text-emerald-600 mt-1">
                        {change}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="bg-white border border-gray-200 rounded-xl p-4 mt-4">
                  <h3 className="font-bold text-sm">Conversation activity</h3>
                  <p className="text-xs text-gray-400 mt-1">
                    Messages over the last 7 days
                  </p>

                  <svg viewBox="0 0 300 110" className="w-full mt-4">
                    {[20, 45, 70, 95].map((y) => (
                      <line
                        key={y}
                        x1="0"
                        y1={y}
                        x2="300"
                        y2={y}
                        stroke="#e5e7eb"
                        strokeDasharray="4 4"
                      />
                    ))}
                    <path
                      d="M0 85 L50 70 L100 74 L150 45 L200 58 L250 20 L300 32 L300 105 L0 105 Z"
                      fill="#eeeaff"
                    />
                    <polyline
                      points="0,85 50,70 100,74 150,45 200,58 250,20 300,32"
                      fill="none"
                      stroke="#6750e8"
                      strokeWidth="2.5"
                    />
                    {[
                      [0, 85],
                      [50, 70],
                      [100, 74],
                      [150, 45],
                      [200, 58],
                      [250, 20],
                      [300, 32],
                    ].map(([x, y], i) => (
                      <circle
                        key={i}
                        cx={x}
                        cy={y}
                        r="3"
                        fill="white"
                        stroke="#6750e8"
                      />
                    ))}
                  </svg>

                  <div className="flex justify-between text-[10px] text-gray-400">
                    {["M", "T", "W", "T", "F", "S", "S"].map((day, i) => (
                      <span key={i}>{day}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="max-w-[1320px] mx-auto px-6 py-12">
        <p className="text-center text-sm text-gray-500 font-medium">
          Built for service businesses and support teams
        </p>

        <h2 className="text-center text-3xl md:text-4xl font-bold mt-3 mb-8">
          Support that knows your business.
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-shadow"
            >
              <div className="bg-[#f0edff] text-[#6750e8] w-11 h-11 rounded-lg flex items-center justify-center mb-4">
                <Icon size={22} />
              </div>
              <h3 className="font-bold text-lg">{title}</h3>
              <p className="text-sm text-gray-500 mt-3 leading-relaxed">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        id="how-it-works"
        className="bg-[#f2efff] px-6 py-12 text-center"
      >
        <h2 className="text-3xl md:text-4xl font-bold">
          Get started in three steps
        </h2>

        <div className="max-w-[1320px] mx-auto grid md:grid-cols-3 gap-10 my-10">
          {steps.map(([title, description], index) => (
            <div key={title}>
              <div className="w-10 h-10 rounded-full bg-[#6750e8] text-white mx-auto flex items-center justify-center font-bold">
                {index + 1}
              </div>
              <h3 className="font-bold mt-4">{title}</h3>
              <p className="text-sm text-gray-500 mt-2">{description}</p>
            </div>
          ))}
        </div>

        <Link
          href="/register"
          className="inline-flex items-center gap-2 bg-[#6750e8] text-white rounded-lg px-8 py-4 text-sm font-semibold"
        >
          <ArrowRight size={18} /> Start building free
        </Link>
      </section>

      <section id="pricing" className="max-w-[1320px] mx-auto px-6 py-12">
        <h2 className="text-3xl md:text-4xl font-bold text-center">
          Plans that grow with your business
        </h2>
        <p className="text-center text-gray-500 mt-3">
          Start free. Upgrade as your agent grows.
        </p>

        <div className="grid md:grid-cols-3 gap-5 mt-8">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-xl p-6 border ${plan.name === "Starter" ? "border-[#6750e8] ring-1 ring-[#6750e8]" : "border-gray-200"}`}
            >
              <h3 className="font-bold">{plan.name}</h3>
              <div className="mt-2">
                <span className="text-4xl font-bold">${plan.price}</span>
                <span className="text-gray-500 text-sm ml-2">/mo</span>
              </div>

              <div className="space-y-3 mt-5 text-sm">
                <p className="flex items-center gap-2">
                  <Check size={16} className="text-emerald-600" />
                  {plan.messages} messages / month
                </p>
                <p className="flex items-center gap-2">
                  <Check size={16} className="text-emerald-600" />
                  {plan.docs} documents
                </p>
              </div>

              <Link
                href="/register"
                className={`block text-center rounded-lg mt-8 py-3 font-semibold text-sm ${plan.name === "Starter" ? "bg-[#6750e8] text-white" : "border border-gray-200"}`}
              >
                Get started
              </Link>
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-[#151f32] text-white">
        <div className="max-w-[1320px] mx-auto px-6 py-7 flex flex-wrap items-center justify-between gap-5">
          <Logo />
          <div className="flex gap-4 text-sm text-slate-300">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/contact">Contact</Link>
          </div>
        </div>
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
