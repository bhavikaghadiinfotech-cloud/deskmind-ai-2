
import "server-only";

import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

import { isValidAgentId } from "./security";

type WidgetSession = {
  agentId: string;
  expiresAt: number;
};

function getSecret(): string {
  const secret = process.env.DESKMIND_WIDGET_SECRET;

  if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new Error("Invalid widget secret configuration.");
  }

  return secret;
}

function sign(payload: string): string {
  return createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
}

export function createWidgetSession(
  agentId: string
): string {
  if (!isValidAgentId(agentId)) {
    throw new Error("Invalid agent ID.");
  }

  const session: WidgetSession = {
    agentId,
    expiresAt: Date.now() + 30 * 60 * 1000,
  };

  const payload = Buffer.from(
    JSON.stringify(session)
  ).toString("base64url");

  return `${payload}.${sign(payload)}`;
}

export function verifyWidgetSession(
  token: string,
  agentId: string
): boolean {
  try {
    if (!token || token.length > 2048) {
      return false;
    }

    const parts = token.split(".");

    if (parts.length !== 2) return false;

    const [payload, signature] = parts;

    const expected = Buffer.from(sign(payload));
    const received = Buffer.from(signature);

    if (expected.length !== received.length) {
      return false;
    }

    if (!timingSafeEqual(expected, received)) {
      return false;
    }

    const session = JSON.parse(
      Buffer.from(payload, "base64url")
        .toString("utf8")
    ) as WidgetSession;

    return (
      isValidAgentId(session.agentId) &&
      session.agentId === agentId &&
      Number.isFinite(session.expiresAt) &&
      session.expiresAt > Date.now()
    );
  } catch {
    return false;
  }
}
