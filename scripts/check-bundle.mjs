// Scans the built browser bundle for Supabase secret keys.
// Usage: node scripts/check-bundle.mjs .next      (run after `next build`)
// Exits 1 if it finds a service-role JWT or an sb_secret_ key.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(process.argv[2] ?? ".next", "static");
const JWT = /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g;
const SECRET = /sb_secret_[A-Za-z0-9_-]{10,}/g;

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* files(p);
    else if (/\.(js|mjs|html|json)$/.test(name)) yield p;
  }
}

export function findSecrets(text) {
  const hits = [];
  for (const m of text.match(SECRET) ?? []) hits.push({ kind: "sb_secret key", sample: m.slice(0, 16) + "…" });
  for (const m of text.match(JWT) ?? []) {
    try {
      const payload = JSON.parse(Buffer.from(m.split(".")[1], "base64url").toString("utf8"));
      if (payload.role === "service_role") hits.push({ kind: "service_role JWT", sample: m.slice(0, 16) + "…" });
    } catch { /* not a JWT */ }
  }
  return hits;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let bad = 0, scanned = 0;
  for (const f of files(root)) {
    scanned++;
    for (const hit of findSecrets(readFileSync(f, "utf8"))) {
      bad++;
      console.error(`LEAK: ${hit.kind} in ${f} (${hit.sample})`);
    }
  }
  console.log(`Scanned ${scanned} files in ${root}: ${bad ? bad + " secret(s) found" : "no secret keys found"}.`);
  process.exit(bad ? 1 : 0);
}
