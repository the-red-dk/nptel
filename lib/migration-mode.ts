import { NextResponse } from "next/server";

export function blockWritesDuringMigration() {
  return process.env.DATABASE_MIGRATION_READ_ONLY === "true"
    ? NextResponse.json({ error: "Submissions and edits are temporarily paused for maintenance." }, { status: 503 })
    : null;
}
