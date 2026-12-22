import crypto from "crypto";
import { cookies, headers } from "next/headers";

export const VOTER_COOKIE_NAME = "aa2026_voter";

function hmac(value: string, key: string): string {
  return crypto.createHmac("sha256", key).update(value).digest("hex");
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function getAppSecret(): string {
  return process.env.APP_SECRET || "dev-secret-change-me";
}

function getIpSalt(): string {
  return process.env.IP_SALT || "dev-ip-salt";
}

export function signVoterId(rawId: string): string {
  const sig = hmac(rawId, getAppSecret()).slice(0, 24);
  return `${rawId}.${sig}`;
}

export function verifySignedVoterCookie(cookieVal: string | undefined): string | null {
  if (!cookieVal) return null;
  const parts = cookieVal.split(".");
  if (parts.length !== 2) return null;
  const [rawId, sig] = parts;
  if (!rawId || !sig) return null;
  const expected = hmac(rawId, getAppSecret()).slice(0, 24);
  if (sig.length !== expected.length) return null;
  const ok = crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  return ok ? rawId : null;
}

export interface VoterIdentity {
  rawVoterId: string;
  signedCookieValue: string;
  isNewCookie: boolean;
  voterHash: string;
  ipHash: string;
  uaHash: string;
}

export async function resolveVoterIdentity(deviceId?: string): Promise<VoterIdentity> {
  const cookieStore = await cookies();
  const headerStore = await headers();

  const forwarded = headerStore.get("x-forwarded-for");
  const realIp = headerStore.get("x-real-ip");
  const ip = (forwarded?.split(",")[0]?.trim() || realIp || "127.0.0.1").trim();
  const ua = headerStore.get("user-agent") || "unknown";

  const ipHash = sha256(`${ip}:${getIpSalt()}`);
  const uaHash = sha256(ua);

  const existingRaw = verifySignedVoterCookie(cookieStore.get(VOTER_COOKIE_NAME)?.value);
  let rawVoterId: string;
  let isNewCookie = false;

  if (existingRaw) {
    rawVoterId = existingRaw;
  } else if (deviceId && /^[a-zA-Z0-9_-]{8,64}$/.test(deviceId)) {
    rawVoterId = `dev_${deviceId}`;
    isNewCookie = true;
  } else {
    rawVoterId = `rnd_${crypto.randomBytes(16).toString("hex")}`;
    isNewCookie = true;
  }

  const voterHash = sha256(`${rawVoterId}:${getAppSecret()}`);
  const signedCookieValue = signVoterId(rawVoterId);

  return {
    rawVoterId,
    signedCookieValue,
    isNewCookie,
    voterHash,
    ipHash,
    uaHash,
  };
}
