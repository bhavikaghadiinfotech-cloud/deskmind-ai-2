
"use client";

import { useState } from "react";
import { Globe, Copy, Plus, Trash2, Save } from "lucide-react";

import type { WidgetAgent } from "../../lib/desk-mind-widget/preview";

export default function WidgetSettings({
  agent,
}: {
  agent: WidgetAgent;
}) {
  const [domains, setDomains] = useState<string[]>(
    agent.allowed_domains ?? []
  );

  const [domain, setDomain] = useState("");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";

  const embedCode = `<script src="${baseUrl.replace(/\/+$/, "")}/embed.js" data-agent-id="${agent.id}"></script>`;

  function addDomain() {
    setError("");
    setMessage("");

    try {
      const url = new URL(domain.trim());

      if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password
      ) {
        throw new Error("Invalid website URL.");
      }

      if (domains.includes(url.origin)) {
        setError("Website already added.");
        return;
      }

      if (domains.length >= 20) {
        setError("Maximum 20 websites allowed.");
        return;
      }

      setDomains([...domains, url.origin]);
      setDomain("");
    } catch {
      setError("Enter a valid website URL.");
    }
  }

  async function saveSettings() {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/widget-settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          agentId: agent.id,
          publicEnabled: false,
          allowedDomains: domains,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to save settings."
        );
      }

      setDomains(data.agent.allowed_domains ?? []);
      setMessage("Widget settings saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(embedCode);
      setCopied(true);
      setError("");

      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy embed code.");
    }
  }

  return (
    <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">

      <div className="flex items-center gap-2">
        <Globe size={20} />
        <h2 className="text-lg font-semibold">
          Widget Settings
        </h2>
      </div>

      <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
        Public publishing is currently disabled.
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold">
          Allowed Websites
        </h3>

        <p className="mb-3 text-xs text-slate-500">
          Add websites where this chatbot can be embedded.
        </p>

        <div className="space-y-2">
          {domains.map((item) => (
            <div
              key={item}
              className="flex items-center gap-2 rounded-lg border p-2"
            >
              <Globe size={16} />

              <span className="min-w-0 flex-1 break-all text-sm">
                {item}
              </span>

              <button
                type="button"
                disabled={saving}
                aria-label={`Remove ${item}`}
                onClick={() => {
                  setDomains(
                    domains.filter((d) => d !== item)
                  );
                  setMessage("");
                }}
                className="p-2 text-red-600"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-3 flex gap-2">
          <input
            type="url"
            aria-label="Website URL"
            value={domain}
            disabled={saving}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="https://example.com"
            className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm"
          />

          <button
            type="button"
            onClick={addDomain}
            disabled={saving || !domain.trim()}
            className="flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-sm disabled:opacity-50"
          >
            <Plus size={16} />
            Add
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={saveSettings}
        disabled={saving}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
      >
        <Save size={16} />
        {saving ? "Saving..." : "Save Settings"}
      </button>

      <div className="border-t pt-5">
        <h3 className="mb-2 text-sm font-semibold">
          Website Embed Code
        </h3>

        <p className="mb-3 text-xs text-slate-500">
          Copy this code for use after public publishing
          is enabled.
        </p>

        <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-slate-900 p-4 text-xs text-white">
          {embedCode}
        </pre>

        <button
          type="button"
          onClick={copyCode}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold hover:bg-slate-50"
        >
          <Copy size={16} />
          {copied ? "Copied!" : "Copy Embed Code"}
        </button>
      </div>

      {message && (
        <p role="status" className="text-sm text-green-600">
          {message}
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

    </section>
  );
}
