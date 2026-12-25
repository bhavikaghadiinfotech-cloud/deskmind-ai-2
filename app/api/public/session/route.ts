
import { NextResponse } from "next/server";

import {
  isValidAgentId,
} from "../../../../lib/desk-mind-widget/security";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");

    if (origin !== new URL(request.url).origin) {
      return NextResponse.json(
        { error: "Invalid request origin." },
        { status: 403 }
      );
    }

    // Session issuance remains disabled until
    // domain enforcement is implemented.
    return NextResponse.json(
      { error: "Widget sessions are not enabled yet." },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

  } catch {
    return NextResponse.json(
      { error: "Unable to create widget session." },
      { status: 500 }
    );
  }
}
