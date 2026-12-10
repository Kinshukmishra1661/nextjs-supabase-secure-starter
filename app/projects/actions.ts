"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

// Every action runs as the signed-in user. If RLS says no, the database says no,
// whatever is sent from the browser.

const Name = z.string().trim().min(1).max(100);
const Id = z.uuid();

export async function createProject(form: FormData) {
  const name = Name.parse(form.get("name"));
  const supabase = await createClient();
  const { error } = await supabase.from("projects").insert({ name }); // owner_id defaults to auth.uid()
  if (error) throw new Error("Could not create the project.");
  revalidatePath("/projects");
}

export async function addTask(form: FormData) {
  const projectId = Id.parse(form.get("project_id"));
  const title = Name.parse(form.get("title"));
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").insert({ project_id: projectId, title });
  if (error) throw new Error("Could not add the task.");
  revalidatePath(`/projects/${projectId}`);
}

export async function toggleTask(form: FormData) {
  const id = Id.parse(form.get("id"));
  const projectId = Id.parse(form.get("project_id"));
  const done = form.get("done") === "true";
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update({ done: !done }).eq("id", id);
  if (error) throw new Error("Could not update the task.");
  revalidatePath(`/projects/${projectId}`);
}
