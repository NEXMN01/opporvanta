import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

interface AuthState {
  session: Session | null;
  loading: boolean;
  roles: string[];
  recovery: boolean;
  hasRole: (role: string) => boolean;
}
const AuthContext = createContext<AuthState>({
  session: null,
  loading: true,
  roles: [],
  recovery: false,
  hasRole: () => false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovery, setRecovery] = useState(false);
  const [roles, setRoles] = useState<string[]>([]);

  useEffect(() => {
    const recoveryHash =
      new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "PASSWORD_RECOVERY" || (event === "INITIAL_SESSION" && recoveryHash && s))
        setRecovery(true);
      if (event === "SIGNED_OUT") setRecovery(false);
      setLoading(false);
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    void supabase.auth.getSession().then(({ data: d }) => {
      setSession(d.session);
      if (recoveryHash && d.session) setRecovery(true);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  const userId = session?.user.id;
  useEffect(() => {
    let active = true;
    setRoles([]);
    if (!userId) return;
    void supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .limit(6)
      .then(({ data }) => {
        if (active) setRoles((data ?? []).map((r) => r.role));
      });
    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <AuthContext.Provider
      value={{ session, loading, roles, recovery, hasRole: (r) => roles.includes(r) }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
