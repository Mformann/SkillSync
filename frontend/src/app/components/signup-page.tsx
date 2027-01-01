import { Link, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { PasswordInput } from "./password-input";
import { AuthFeedback } from "./auth-feedback";
import { authErrorMessage } from "../../lib/auth-navigation";
import { BrandLogo } from "./brand-logo";

import { BetaDeclaration } from "./beta-eligibility";
import { betaTermsVersion } from "../../lib/beta-eligibility";

function isDuplicateSignup(error: unknown) {
  if (!error || typeof error !== "object") return false;
  if ("code" in error && error.code) {
    return error.code === "user_already_exists" || error.code === "email_exists";
  }
  // Older Auth responses may only include a message.
  return "message" in error && error.message === "User already registered";
}

export function SignupPage() {
  const navigate = useNavigate();
  const [adult, setAdult] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [duplicate, setDuplicate] = useState<{ email: string; message: string } | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const emailKey = email.trim().toLowerCase();
  const duplicateMessage = duplicate?.email === emailKey ? duplicate.message : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adult || isLoading || duplicateMessage) return;
    setIsLoading(true);
    setError("");

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: name.trim(),
            adult_beta_terms: betaTermsVersion,
          },
        },
      });

      if (signUpError) throw signUpError;

      if (data.session) {
        navigate("/dashboard", { replace: true });
      } else if (data.user?.identities?.length === 0) {
        // Supabase can mask a repeat signup as a successful response with no identities.
        setDuplicate({ email: emailKey, message: "This email may already be registered." });
      } else if (data.user) {
        setConfirmationSent(true);
      } else {
        setError("We couldn't confirm your signup. Please try again.");
      }
    } catch (err: unknown) {
      if (isDuplicateSignup(err)) {
        setDuplicate({ email: emailKey, message: "This email is already registered." });
      } else {
        setError(authErrorMessage(err, "We couldn't create your account. Please try again."));
      }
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

        {confirmationSent ? (
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-foreground">Check your inbox</h1>
            <p role="status" className="mt-2 text-sm leading-6 text-muted-foreground">
              Check your inbox: we sent a confirmation link to{" "}
              <span className="font-medium text-foreground">{email.trim() || "your email"}</span>. Open it to finish
              creating your account.
            </p>
            <Link
              to="/login"
              className="button-press mt-6 flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Return to sign in
            </Link>
          </div>
        ) : (
          <>
            <header className="mb-6">
              <h1 className="text-2xl font-semibold tracking-[-0.02em] text-foreground">Create your account</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">The SkillSync beta is free for adults aged 18 or older. No payment details required.</p>
            </header>

            <AuthFeedback message={error} error />

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-foreground">
                  Full Name
                </label>
                <input
                  id="name"
                  type="text"
                  name="name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-border bg-input-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-ring/20"
                  placeholder="Maya Chen"
                  required
                  disabled={isLoading}
                />
              </div>

              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-foreground">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  aria-invalid={duplicateMessage ? true : undefined}
                  aria-describedby={duplicateMessage ? "signup-email-error" : undefined}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  className="min-h-11 w-full rounded-lg border border-border bg-input-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-ring/20"
                  placeholder="maya@example.com"
                  required
                  disabled={isLoading}
                />
                {duplicateMessage && (
                  <div id="signup-email-error" className="mt-2">
                    <AuthFeedback message={duplicateMessage} error />
                    <div className="flex flex-wrap gap-4 text-sm font-medium underline-offset-4">
                      <Link to="/login" className="underline">Sign in</Link>
                      <Link to="/forgot-password" className="underline">Reset password</Link>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-foreground">
                  Password
                </label>
                <PasswordInput
                  id="password"
                  name="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  required
                  minLength={8}
                  disabled={isLoading}
                />
              </div>

              <BetaDeclaration checked={adult} onChange={setAdult} />
              <button
                type="submit"
                disabled={isLoading || !adult || Boolean(duplicateMessage)}
                className="button-press mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Creating account…
                  </>
                ) : (
                  "Create Account"
                )}
              </button>
            </form>
          </>
        )}

        {!duplicateMessage && (
          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>Already have an account?</span>
            <Link to="/login" className="font-medium text-foreground hover:underline">
              Sign in
            </Link>
          </div>
        )}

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
