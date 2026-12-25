
"use client";

import { FloatingChat } from "../../widget/widget-preview";

import type { WidgetAgent } from "../../../lib/desk-mind-widget/preview";

export default function EmbedChat({
  agent,
  sessionToken,
}: {
  agent: WidgetAgent;
  sessionToken: string;
}) {
  return (
    <main className="relative h-dvh w-full overflow-hidden bg-transparent">
      <FloatingChat
        agent={agent}
        apiEndpoint="/api/public/chat"
        embedded={true}
        sessionToken={sessionToken}
      />
    </main>
  );
}
