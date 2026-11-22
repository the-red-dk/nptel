import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { adminToken } from "@/lib/admin-auth";
import { hit } from "@/lib/rate-limit";
import { readJson } from "@/lib/http";

const privateNoStore = { "Cache-Control": "no-store" };

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
  if (!(await hit(`admin-login:${ip}`, 5, 15 * 60_000))) {
    return NextResponse.json({ error: "Too many login attempts. Try again later." }, { status: 429, headers: privateNoStore });
  }

  const body = await readJson(req, 2 * 1024);
  const password = body && typeof body === "object" ? (body as { password?: unknown }).password : undefined;
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return NextResponse.json({ error: "Admin access is not configured." }, { status: 503, headers: privateNoStore });
  if (process.env.NODE_ENV === "production" && Buffer.byteLength(expected) < 32) {
    return NextResponse.json({ error: "ADMIN_PASSWORD must be at least 32 bytes in production." }, { status: 503, headers: privateNoStore });
  }

  const actualBytes = Buffer.from(String(password ?? ""));
  const expectedBytes = Buffer.from(expected);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) {
    return NextResponse.json({ error: "Incorrect password." }, { status: 401, headers: privateNoStore });
  }

  const response = NextResponse.json({ ok: true }, { headers: privateNoStore });
  response.cookies.set("nb_admin", adminToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return response;
}
