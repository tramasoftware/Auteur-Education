import { createClient } from "@/lib/supabase/server";

import { accountSession } from "./claims";

/** True when the visitor has a registered session. */
export async function hasRegisteredSession(): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const session = accountSession(
    error ? undefined : (data?.claims as Record<string, unknown> | undefined),
  );
  return session.status === "registered";
}
