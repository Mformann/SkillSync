import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { authErrorMessage } from "../../lib/auth-navigation";
import { useAuth } from "../auth-provider";
import { AuthFeedback } from "./auth-feedback";
import { PasswordInput } from "./password-input";
import { BrandLogo } from "./brand-logo";

const buttonClass =
  "button-press flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";

function RecoveryShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-[380px]">
        <div className="mb-10 flex justify-center">
          <Link to="/" aria-label="SkillSync home" className="inline-flex min-h-11 items-center">
            <BrandLogo />
          </Link>
        </div>

        <header className="mb-6">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-foreground">{title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
        </header>

        {children}

        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>Already have an account?</span>
          <Link to="/login" className="font-medium text-foreground hover:underline">
            Sign in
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

export function ForgotPasswordPage() {
  const { state } = useLocation();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(state?.expiredLink === true
    ? "This email link has expired or was already used. Enter your email to get a new reset link."
    : "");
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetError) throw resetError;
      setSent(true);
    } catch (cause) {
      setError(authErrorMessage(cause, "We couldn't send the reset link. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <RecoveryShell title="Reset your password" description="Enter your email and we’ll send a reset link.">
      <AuthFeedback message={error} error />
      {sent ? (
        <>
          <AuthFeedback message="If an account exists for that email, a reset link has been sent. Check your inbox and spam folder. Open the newest link only once." />
          <button
            type="button"
            className="min-h-11 text-sm font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground"
            onClick={() => setSent(false)}
          >
            Use another email
          </button>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="recovery-email" className="mb-1.5 block text-sm font-medium text-foreground">
              Email
            </label>
            <input
              id="recovery-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="maya@example.com"
              required
              disabled={busy}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="min-h-11 w-full rounded-lg border border-border bg-input-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
          </div>
          <button type="submit" disabled={busy} className={buttonClass}>
            {busy && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
            {busy ? "Sending link…" : "Send reset link"}
          </button>
        </form>
      )}
    </RecoveryShell>
  );
}

export function ResetPasswordPage() {
  const { session, loading, passwordRecovery, clearPasswordRecovery } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (password !== confirmation) {
      setError("Your passwords don't match. Please enter them again.");
      return;
    }
    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setPassword("");
      setConfirmation("");
      setComplete(true);
      try {
        const { error: signOutError } = await supabase.auth.signOut({ scope: "global" });
        if (signOutError) throw signOutError;
      } catch {
        setError("Your password was updated, but sign-out could not be completed. Please log out before signing in again.");
      } finally {
        clearPasswordRecovery();
      }
    } catch (cause) {
      setError(authErrorMessage(cause, "We couldn't update your password. Request a new reset link and try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <RecoveryShell title="Choose a new password" description="Create a password for your SkillSync account.">
      <AuthFeedback message={error} error />
      {loading ? (
        <p role="status" className="text-sm text-muted-foreground">
          Checking your reset link…
        </p>
      ) : complete ? (
        <AuthFeedback message="Your password has been updated. Sign in again with your new password." />
      ) : !session || !passwordRecovery ? (
        <>
          <p role="alert" className="mb-5 text-sm text-destructive">
            This reset link is missing or has expired. Request a new link to continue.
          </p>
          <Link to="/forgot-password" className={buttonClass}>
            Request a new reset link
          </Link>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="new-password" className="mb-1.5 block text-sm font-medium text-foreground">
              New password
            </label>
            <PasswordInput
              id="new-password"
              name="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              minLength={8}
              required
              disabled={busy}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-describedby="reset-password-help"
            />
            <p id="reset-password-help" className="mt-1.5 text-xs text-muted-foreground">
              Use at least 8 characters.
            </p>
          </div>
          <div>
            <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-medium text-foreground">
              Confirm new password
            </label>
            <PasswordInput
              id="confirm-password"
              name="confirmation"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              minLength={8}
              required
              disabled={busy}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
            />
          </div>
          <button type="submit" disabled={busy} className={buttonClass}>
            {busy && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
            {busy ? "Updating password…" : "Update password"}
          </button>
        </form>
      )}
    </RecoveryShell>
  );
}
