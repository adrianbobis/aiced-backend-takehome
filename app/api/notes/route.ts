import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createUserClient } from "@/lib/supabase";

const createNoteSchema = z.object({
  group_id: z.string().uuid(),
  body: z.string().trim().min(1, "body is required"),
});

/**
 * GET /api/notes
 * Returns the notes the caller is allowed to see.
 *
 * Uses the caller's session (anon key + their JWT), so whatever the `notes`
 * RLS policy allows is what comes back. Tenant filtering is not done here.
 */
export async function GET(req: NextRequest) {
  const supabase = createUserClient(req);

  const { data, error } = await supabase
    .from("notes")
    .select("id, group_id, author_id, body, created_at, updated_at");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ notes: data });
}

/**
 * POST /api/notes
 * Creates a note in a group the caller belongs to.
 * `author_id` is taken from the session; RLS enforces membership.
 */
export async function POST(req: NextRequest) {
  const supabase = createUserClient(req);

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const parsed = createNoteSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid input", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { group_id, body } = parsed.data;

  const { data, error } = await supabase
    .from("notes")
    .insert({ group_id, author_id: user.id, body })
    .select("id, group_id, author_id, body, created_at, updated_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ note: data }, { status: 201 });
}
