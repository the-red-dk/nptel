-- The application accesses these tables through Prisma on the server using
-- the database owner role. No browser-facing Supabase policies are needed.
-- With RLS enabled and no policies, Supabase anon/authenticated roles are denied.
ALTER TABLE "public"."_prisma_migrations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Course" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Submission" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Otp" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."RateLimitBucket" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."CourseRequest" ENABLE ROW LEVEL SECURITY;
