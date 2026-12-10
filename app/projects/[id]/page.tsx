import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { createClient, currentUser } from "@/lib/supabase/server";
import { addTask, toggleTask } from "../actions";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const supabase = await createClient();
  // If the project isn't the user's, RLS returns nothing and we show 404,
  // so nobody can learn whether a given project id exists.
  const { data: project } = await supabase.from("projects").select("id, name").eq("id", id.data).maybeSingle();
  if (!project) notFound();
  const { data: tasks } = await supabase
    .from("tasks").select("id, title, done").eq("project_id", project.id).order("created_at");
  return (
    <>
      <h1>{project.name}</h1>
      <ul>
        {tasks?.map((t) => (
          <li key={t.id}>
            <form action={toggleTask} style={{ display: "inline" }}>
              <input type="hidden" name="id" value={t.id} />
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="done" value={String(t.done)} />
              <button>{t.done ? "✓" : "○"}</button>
            </form>{" "}
            {t.title}
          </li>
        ))}
      </ul>
      <form action={addTask}>
        <input type="hidden" name="project_id" value={project.id} />
        <input name="title" placeholder="New task" required maxLength={100} />
        <button>Add</button>
      </form>
    </>
  );
}
