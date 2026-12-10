import { describe, expect, it } from "vitest";
import { assertNoSecretsInPublicEnv, looksLikeServiceRoleKey } from "../lib/env";
// @ts-expect-error plain .mjs script without types
import { findSecrets } from "../scripts/check-bundle.mjs";

// Fake keys built in the test: same shape as Supabase keys, not real ones.
const jwt = (payload: object) =>
  ["eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9", Buffer.from(JSON.stringify(payload)).toString("base64url"), "c2lnbmF0dXJlLXRlc3Q"].join(".");
const serviceKey = jwt({ iss: "supabase", role: "service_role", ref: "demo" });
const anonKey = jwt({ iss: "supabase", role: "anon", ref: "demo" });

describe("env guard", () => {
  it("recognises a service-role key and not an anon key", () => {
    expect(looksLikeServiceRoleKey(serviceKey)).toBe(true);
    expect(looksLikeServiceRoleKey(anonKey)).toBe(false);
    expect(looksLikeServiceRoleKey("sb_secret_abc123def456")).toBe(true);
  });

  it("blocks secret-looking NEXT_PUBLIC_ names", () => {
    expect(() => assertNoSecretsInPublicEnv({ NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY: "x" })).toThrow(/SERVICE_ROLE/);
  });

  it("blocks a service key hidden under an innocent NEXT_PUBLIC_ name", () => {
    expect(() => assertNoSecretsInPublicEnv({ NEXT_PUBLIC_SUPABASE_ANON_KEY: serviceKey })).toThrow();
  });

  it("allows the normal public values and server-only secrets", () => {
    expect(() =>
      assertNoSecretsInPublicEnv({
        NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey,
        SUPABASE_SERVICE_ROLE_KEY: serviceKey, // no prefix: never sent to the browser
      }),
    ).not.toThrow();
  });
});

describe("bundle scanner", () => {
  it("finds a service key in built JS and ignores the anon key", () => {
    const js = `const a="${anonKey}";const b="${serviceKey}";`;
    const hits = findSecrets(js);
    expect(hits).toHaveLength(1);
    expect(hits[0].kind).toBe("service_role JWT");
  });
});
