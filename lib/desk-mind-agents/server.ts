import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Isolated helper; leaves the project's existing auth utilities intact. */
export async function createAgentServerClient() {
  const cookieStore = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Missing Supabase configuration.");

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot set cookies. The project's existing
          // Supabase auth proxy should refresh sessions on protected routes.
        }
      },
    },
  });
}
