import {NextRequest} from "next/server";import {timingSafeEqual,createHmac} from "node:crypto";
const TOKEN_TTL_SECONDS = 60 * 60 * 8;
export function adminToken(now = Date.now()) {
  const expiresAt = Math.floor(now / 1000) + TOKEN_TTL_SECONDS;
  const signature = createHmac("sha256", process.env.ADMIN_PASSWORD ?? "").update(`nptelboard-admin:${expiresAt}`).digest("hex");
  return `${expiresAt}.${signature}`;
}
export function isAdmin(req: NextRequest, now = Date.now()) {
  if (!process.env.ADMIN_PASSWORD) return false;
  const [rawExpiry, signature, extra] = (req.cookies.get("nb_admin")?.value ?? "").split(".");
  const expiresAt = Number(rawExpiry);
  if (extra !== undefined || !Number.isSafeInteger(expiresAt) || expiresAt <= Math.floor(now / 1000)) return false;
  const expected = Buffer.from(createHmac("sha256", process.env.ADMIN_PASSWORD).update(`nptelboard-admin:${expiresAt}`).digest("hex"));
  const actual = Buffer.from(signature ?? "");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
