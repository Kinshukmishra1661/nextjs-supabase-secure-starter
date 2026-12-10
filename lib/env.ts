import { z } from "zod";

// Only these two values may reach the browser. The anon key is public by design:
// Row Level Security, not secrecy, protects the data.
const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
});

/** Fails loudly if a secret is about to be shipped to the browser. */
export function assertNoSecretsInPublicEnv(env: Record<string, string | undefined>) {
  const leaks = Object.keys(env).filter(
    (k) => k.startsWith("NEXT_PUBLIC_") && /SERVICE_ROLE|SECRET|PRIVATE|PASSWORD/i.test(k),
  );
  for (const [k, v] of Object.entries(env)) {
    if (k.startsWith("NEXT_PUBLIC_") && v && looksLikeServiceRoleKey(v)) leaks.push(k);
  }
  if (leaks.length) {
    throw new Error(
      `These variables would be sent to every browser but look secret: ${[...new Set(leaks)].join(", ")}. ` +
        "Remove the NEXT_PUBLIC_ prefix and use them only on the server.",
    );
  }
}

/** A Supabase service-role JWT carries "role":"service_role" in its payload. */
export function looksLikeServiceRoleKey(value: string): boolean {
  if (value.startsWith("sb_secret_")) return true; // newer secret key format
  const parts = value.split(".");
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    return payload?.role === "service_role";
  } catch {
    return false;
  }
}

export function publicEnv() {
  assertNoSecretsInPublicEnv(process.env);
  return publicSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
}
