import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, currentUser } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";
import { createProject } from "./actions";

export default async function ProjectsPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  // No "where owner_id = ..." needed: RLS returns only projects this user owns or is a member of.
  const { data: projects, error } = await supabase.from("projects").select("id, name").order("created_at");
  return (
    <>
      <h1>Your projects</h1>
      <p>Signed in as {user.email}</p>
      <form action={signOut}><button>Sign out</button></form>
      {error && <p className="error">Could not load projects.</p>}
      <ul>
        {projects?.map((p) => (
          <li key={p.id}><Link href={`/projects/${p.id}`}>{p.name}</Link></li>
        ))}
      </ul>
      <form action={createProject}>
        <input name="name" placeholder="New project name" required maxLength={100} />
        <button>Create</button>
      </form>
    </>
  );
}
