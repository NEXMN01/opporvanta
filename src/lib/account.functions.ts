import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getMyAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [profile, roles, user] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("id,full_name,country,bio")
        .eq("id", context.userId)
        .single(),
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId).limit(6),
      context.supabase.auth.getUser(),
    ]);
    if (profile.error || roles.error || user.error)
      throw new Error("Your account could not be loaded. Please try again.");
    return {
      profile: profile.data,
      roles: roles.data.map((r) => r.role),
      email: user.data.user?.email ?? "",
    };
  });

export const saveMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      full_name: z.string().trim().min(1).max(120),
      country: z.string().trim().max(100),
      bio: z.string().trim().max(2000),
    }),
  )
  .handler(async ({ data, context }) => {
    const { data: saved, error } = await context.supabase
      .from("profiles")
      .update({ full_name: data.full_name, country: data.country || null, bio: data.bio || null })
      .eq("id", context.userId)
      .select("id")
      .single();
    if (error || !saved) throw new Error("Your profile could not be saved. Please try again.");
    return { ok: true };
  });

// The target is always the validated caller, never a user id supplied by the browser.
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ confirm: z.literal("DELETE"), password: z.string().min(1).max(1024) }))
  .handler(async ({ data, context }) => {
    const { data: current, error: userError } = await context.supabase.auth.getUser();
    const email = current.user?.email;
    if (userError || !email) throw new Error("Please sign in again.");
    const { data: verified, error: passwordError } = await context.supabase.auth.signInWithPassword(
      { email, password: data.password },
    );
    if (passwordError || verified.user?.id !== context.userId)
      throw new Error("Your current password is incorrect.");
    const { removePrivateDocuments } = await import("./account.server");
    await removePrivateDocuments(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(context.userId);
    if (error) throw new Error("Your account could not be deleted. Please try again.");
    return { ok: true };
  });
