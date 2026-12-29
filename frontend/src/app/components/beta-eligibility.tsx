import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { betaTermsVersion } from "../../lib/beta-eligibility";

export function BetaDeclaration({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <input type="checkbox" required checked={checked} onChange={event => onChange(event.target.checked)} />
      I am 18 or older and accept the SkillSync beta terms.
    </label>
  );
}

export function BetaEligibility() {
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (!checked || busy) return;
    setBusy(true);
    setError("");
    try {
      const updated = await supabase.auth.updateUser({ data: { adult_beta_terms: betaTermsVersion } });
      if (updated.error) throw updated.error;
      const refreshed = await supabase.auth.refreshSession();
      if (refreshed.error || !refreshed.data.session) throw new Error();
    } catch {
      setError("We couldn’t confirm your eligibility. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section aria-label="Beta eligibility" className="mx-auto max-w-md space-y-4 px-5 py-12">
      <h1 className="text-2xl font-semibold">Confirm beta eligibility</h1>
      <p>The SkillSync beta is for adults aged 18 or older. Read the <Link className="underline" to="/terms">beta terms</Link> and <Link className="underline" to="/privacy-policy">privacy policy</Link>.</p>
      <form onSubmit={confirm} className="space-y-4">
        <BetaDeclaration checked={checked} onChange={setChecked} />
        <button disabled={!checked || busy} className="rounded-lg bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">Continue to career tools</button>
        {error && <p role="alert">{error}</p>}
      </form>
      <Link className="inline-block underline" to="/privacy">Export data or close your account</Link>
    </section>
  );
}
