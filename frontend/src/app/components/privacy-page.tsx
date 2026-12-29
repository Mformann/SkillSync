import { useState } from "react";
import { Download, Loader2, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { closureEmail } from "../../lib/beta-eligibility";
import { api } from "../../lib/api";

export function PrivacyPage() {
  const navigate = useNavigate();
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const download = async () => {
    setBusy("export");
    const response = await api.get("/product/privacy/export");
    const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "skillsync-data-export.json";
    anchor.click();
    URL.revokeObjectURL(url);
    setBusy("");
  };

  const remove = async () => {
    setBusy("delete");
    setError("");
    try {
      await api.post("/product/privacy/delete-app-data", { confirmation });
      navigate("/dashboard");
    } catch {
      setError("The confirmation phrase must match exactly.");
      setBusy("");
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6">
        <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">Privacy and data</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Control the information stored in your SkillSync workspace.
        </p>
      </header>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div>
            <h2 className="text-base font-semibold text-foreground">Export your data</h2>
            <p className="mt-1 text-xs text-muted-foreground">Download a copy of your app records.</p>

            <div className="mt-4 divide-y divide-border">
              <div className="py-3 first:pt-0">
                <p className="text-sm font-medium text-foreground">Included</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Target jobs, resumes, evidence, drafts and application notes
                </p>
              </div>
              <div className="py-3 last:pb-0">
                <p className="text-sm font-medium text-foreground">Format</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  A portable JSON archive of your workspace data
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <button
              onClick={download}
              disabled={Boolean(busy)}
              className="button-press inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent disabled:opacity-50"
            >
              {busy === "export" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              Request data export
            </button>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div>
            <h2 className="text-base font-semibold text-foreground">Delete app data</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              This removes SkillSync app records, not your identity account.
            </p>

            <div className="mt-4 divide-y divide-border">
              <div className="py-3 first:pt-0">
                <p className="text-sm font-medium text-foreground">Before you continue</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Export anything you want to keep. This action cannot be undone.
                </p>
              </div>
              <div className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">Confirmation</p>
                  <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    Required
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Type <strong className="text-foreground">DELETE MY SKILLSYNC DATA</strong> to continue
                </p>
              </div>
            </div>

            <label className="mt-3 block text-sm font-medium text-foreground">
              Confirmation phrase
              <input
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                placeholder="Type confirmation phrase"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-border bg-input-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground focus-visible:outline-none"
              />
            </label>
            {error && (
              <p role="alert" className="mt-2.5 text-sm text-destructive">
                {error}
              </p>
            )}
          </div>

          <div className="mt-5">
            <button
              onClick={remove}
              disabled={busy === "delete" || confirmation !== "DELETE MY SKILLSYNC DATA"}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-destructive px-4 text-sm font-medium text-destructive-foreground transition-opacity disabled:opacity-40"
            >
              {busy === "delete" ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              Delete app data
            </button>
          </div>
        </section>
      </div>

      <section className="mb-6 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="text-base font-semibold">Close account</h2>
        <p className="my-3 text-sm text-muted-foreground">Email Akyra Studios from your registered address. Support will verify your request, close your sign-in account, remove workspace data and confirm completion. You can export your data first.</p>
        <a className="font-medium underline" href={closureEmail}>Request account closure by email</a>
        <p className="mt-2 text-xs text-muted-foreground">mann@akyrastudios.com · Gota, Ahmedabad-382481. Never include a password or resume.</p>
      </section>
      <section className="rounded-2xl bg-muted p-5 sm:p-6">
        <h2 className="text-base font-semibold text-foreground">Privacy and legal</h2>
        <p className="mt-1 text-xs text-muted-foreground">Understand how your information is handled.</p>

        <div className="mt-4 divide-y divide-border">
          <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
            <div>
              <p className="text-sm font-medium text-foreground">Privacy policy</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Read about data collection and processing</p>
            </div>
            <Link
              to="/privacy-policy"
              className="button-press inline-flex min-h-9 shrink-0 items-center rounded-lg border border-border bg-card px-3.5 text-xs font-medium text-foreground hover:bg-accent"
            >
              View privacy policy
            </Link>
          </div>
          <div className="flex items-center justify-between gap-4 py-3 last:pb-0">
            <div>
              <p className="text-sm font-medium text-foreground">Terms of service</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Review the terms for using SkillSync</p>
            </div>
            <Link
              to="/terms"
              className="button-press inline-flex min-h-9 shrink-0 items-center rounded-lg border border-border bg-card px-3.5 text-xs font-medium text-foreground hover:bg-accent"
            >
              View terms
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
