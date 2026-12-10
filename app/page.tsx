import Link from "next/link";
import { currentUser } from "@/lib/supabase/server";

export default async function Home() {
  const user = await currentUser();
  return (
    <>
      <h1>Projects</h1>
      <p>A small Next.js + Supabase app with the security basics done: RLS on every table, no service key anywhere, verified sessions and security headers.</p>
      {user ? <Link href="/projects">Go to your projects</Link> : <Link href="/login">Sign in</Link>}
    </>
  );
}
