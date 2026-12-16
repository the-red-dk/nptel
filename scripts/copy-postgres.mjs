import { PrismaClient, Prisma } from "@prisma/client";

const sourceUrl = process.env.DATABASE_URL;
const targetUrl = process.env.TARGET_DATABASE_URL;
if (!sourceUrl || !targetUrl || process.env.CONFIRM_DATABASE_COPY !== "YES") {
  throw new Error("Source, target and explicit copy confirmation are required.");
}

function endpoint(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error("Invalid PostgreSQL URL."); }
  if (!["postgres:", "postgresql:"].includes(url.protocol)) throw new Error("Expected PostgreSQL URLs.");
  // Treat Neon pooled and direct hosts as the same endpoint.
  return `${url.hostname.replace(/-pooler(?=\.)/, "")}:${url.port || "5432"}/${url.pathname}`;
}
if (endpoint(sourceUrl) === endpoint(targetUrl)) throw new Error("Source and target must differ.");
if (!new URL(targetUrl).hostname.endsWith(".neon.tech")) throw new Error("Target must be a Neon endpoint.");
if (process.argv.includes("--check")) {
  const check = new PrismaClient({ datasources: { db: { url: targetUrl } } });
  try {
    for (const table of ["Course", "Submission", "CourseRequest", "Otp", "RateLimitBucket"]) {
      const found = await check.$queryRawUnsafe('SELECT to_regclass(\'public."' + table + '"\')::text AS name');
      if (found[0]?.name) {
        const rows = await check.$queryRawUnsafe('SELECT count(*) AS n FROM public."' + table + '"');
        if (Number(rows[0].n)) throw new Error("Target contains application records.");
      }
    }
    console.log("Neon target is empty.");
  } catch {
    console.error("Target preflight failed. Check the connection and ensure the target is empty.");
    process.exitCode = 1;
  } finally {
    await check.$disconnect();
  }
  process.exit(process.exitCode ?? 0);
}

const source = new PrismaClient({ datasources: { db: { url: sourceUrl } } });
const target = new PrismaClient({ datasources: { db: { url: targetUrl } } });
const models = ["course", "submission", "courseRequest", "otp", "rateLimitBucket"];

try {
  // Read a consistent snapshot, preserving IDs and relationships.
  const snapshot = await source.$transaction(async tx => {
    const rows = {};
    for (const model of models) rows[model] = await tx[model].findMany();
    return rows;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead, timeout: 180000 });

  await target.$transaction(async tx => {
    for (const model of models) {
      if (await tx[model].count()) throw new Error("Target must contain no application records.");
    }
    for (const model of models) {
      const rows = snapshot[model];
      for (let i = 0; i < rows.length; i += 500) {
        await tx[model].createMany({ data: rows.slice(i, i + 500) });
      }
      if (await tx[model].count() !== rows.length) throw new Error("Copy count mismatch.");
    }
  }, { timeout: 180000 });
  console.log("Database copy verified:", Object.fromEntries(models.map(model => [model, snapshot[model].length])));
} catch {
  // Connection errors may contain credentials. Do not print them in CI logs.
  console.error("Database copy failed. Check connectivity, migration status and that the target is empty.");
  process.exitCode = 1;
} finally {
  await Promise.all([source.$disconnect(), target.$disconnect()]);
}
