import { Link, useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../auth-provider";
import { PasswordInput } from "./password-input";
import { AuthFeedback } from "./auth-feedback";
import { authErrorMessage, postLoginPath } from "../../lib/auth-navigation";
import { BrandLogo } from "./brand-logo";

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { session, loading, error: sessionError, passwordRecovery } = useAuth();
  const destination = postLoginPath(location.state);

  useEffect(() => {
    if (!loading && session) {
      navigate(passwordRecovery ? "/reset-password" : destination, { replace: true });
    }
  }, [session, loading, passwordRecovery, destination, navigate]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) throw signInError;
      if (!data.session) throw new Error("Sign-in did not create a session. Please try again.");
    } catch (err: unknown) {
      setError(authErrorMessage(err, "We couldn't sign you in. Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-[380px]">
        <div className="mb-10 flex justify-center">
          <Link to="/" aria-label="SkillSync home" className="inline-flex min-h-11 items-center">
            <BrandLogo />
          </Link>
        </div>

        <header className="mb-6">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-foreground">Welcome back</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Sign in to continue your SkillSync work.</p>
        </header>

        <AuthFeedback message={error || sessionError} error />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-foreground">
              Email
            </label>
            <input
              id="email"
              type="email"
              name="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-border bg-input-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-ring/20"
              placeholder="maya@example.com"
              required
              disabled={isLoading}
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-foreground">
              Password
            </label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              placeholder="••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="button-press mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Signing in…
              </>
            ) : (
              "Log in"
            )}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link to="/forgot-password" className="hover:text-foreground">
            Forgot password?
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/signup" className="hover:text-foreground">
            Create an account
          </Link>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Link to="/privacy-policy" className="hover:text-foreground">
            Privacy policy
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/terms" className="hover:text-foreground">
            Terms &amp; conditions
          </Link>
        </div>
      </div>
    </main>
  );
}
