import type { Session } from "@supabase/supabase-js";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api } from "../lib/api";
import { supabase } from "../lib/supabase";

type AuthState = {
  session: Session | null;
  loading: boolean;
  error: string;
  passwordRecovery: boolean;
  clearPasswordRecovery: () => void;
};

const AuthContext = createContext<AuthState>({ session: null, loading: true, error: "", passwordRecovery: false, clearPasswordRecovery: () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  useEffect(() => {
    let active = true;
    let authVersion = 0;
    let previousSession: Session | null = null;
    // A free Render instance may sleep between visits. Start waking it while
    // the user is still on the public/auth screen so the first workspace read
    // is less likely to become a 30-second timeout after sign-in.
    void api.get("/health", { timeout: 8_000 }).catch(() => undefined);
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      authVersion += 1;
      setSession(nextSession);
      setLoading(false);
      setError("");
      // Supabase also emits SIGNED_IN when the same session regains focus.
      if (event === "PASSWORD_RECOVERY") setPasswordRecovery(!!nextSession);
      else if (!nextSession || previousSession?.user.id !== nextSession.user.id ||
        (event === "SIGNED_IN" && previousSession.access_token !== nextSession.access_token)) {
        setPasswordRecovery(false);
      }
      previousSession = nextSession;
    });
    const versionAtStart = authVersion;
    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active || authVersion !== versionAtStart) return;
      setSession(sessionError ? null : data.session);
      setError(sessionError ? "We couldn't restore your session. Please sign in again." : "");
      setLoading(false);
    }).catch(() => {
      if (!active || authVersion !== versionAtStart) return;
      setSession(null);
      setError("We couldn't restore your session. Please sign in again.");
      setLoading(false);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(() => ({ session, loading, error, passwordRecovery, clearPasswordRecovery: () => setPasswordRecovery(false) }), [session, loading, error, passwordRecovery]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
