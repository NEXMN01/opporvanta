import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { auth } from "@/integrations/firebase/client";
import { getFirebaseRoles } from "@/lib/firebase-account";

interface AuthState {
  session: { user: User } | null;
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
  const [session, setSession] = useState<AuthState["session"]>(null);
  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState<string[]>([]);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      const next = currentUser ? { user: currentUser } : null;
      setSession(next);
      setLoading(false);
      void router.invalidate();
      if (currentUser) void queryClient.invalidateQueries();
      else queryClient.clear();
    });
    return unsubscribe;
  }, [router, queryClient]);

  const userId = session?.user.uid;
  useEffect(() => {
    let active = true;
    setRoles([]);
    if (!userId || !session) return;
    void getFirebaseRoles(session.user).then((next) => {
      if (active) setRoles(next);
    });
    return () => {
      active = false;
    };
  }, [session, userId]);

  return (
    <AuthContext.Provider
      value={{ session, loading, roles, recovery: false, hasRole: (r) => roles.includes(r) }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
