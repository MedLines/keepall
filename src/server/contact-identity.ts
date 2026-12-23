import "server-only";
import { createHmac } from "node:crypto";
import { requestNetwork } from "./request-network";

export type ContactIdentity = { ipKey: string; emailKey: string };

export function contactIdentity(request: Request, email: string, secret: string): ContactIdentity | null {
  const network = requestNetwork(request);
  if (!network) return null;
  const hash = (kind: string, value: string) => `${kind}:${createHmac("sha256", secret).update(`${kind}:${value}`).digest("hex")}`;
  return { ipKey: hash("ip", network), emailKey: hash("email", email.trim().toLowerCase()) };
}
