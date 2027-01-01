import { useEffect, useState } from "react";
import { ArrowLeft, Check, Clipboard, Loader2, RefreshCw, Save, ShieldAlert } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../lib/api";
import axios from "axios";

type Package = {
  stale?: boolean;
  id: number;
  content: Record<"cover_letter" | "recruiter_outreach" | "follow_up", string>;
  source_map: Record<string, { type: string; quote: string; source_note?: string }>;
  warnings: { severity: string; message: string }[];
};

const labels = {
  cover_letter: "Cover letter",
  recruiter_outreach: "Recruiter outreach",
  follow_up: "Follow-up message",
};

const tabLabels: Record<keyof Package["content"], string> = {
  cover_letter: "Cover letter",
  recruiter_outreach: "Recruiter outreach",
  follow_up: "Follow-up",
};

export function ApplicationPackagePage() {
  const { id } = useParams();
  return <WorkspacePackage key={id} id={id!} />;
}

function WorkspacePackage({ id }: { id: string }) {
  const [item, setItem] = useState<Package | null>(null);
  const [activeKey, setActiveKey] = useState<keyof Package["content"]>("cover_letter");
  const [loading, setLoading] = useState(true);
  const [canCreate, setCanCreate] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  const create = async () => {
    setBusy("generate");
    setError("");
    try {
      const response = await api.post<Package>(`/product/workspaces/${id}/package`);
      setItem(response.data);
    } catch (requestError) {
      const detail = axios.isAxiosError(requestError) ? requestError.response?.data?.detail : null;
      setError(typeof detail === "string" ? detail : "The package could not be generated.");
    } finally {
      setBusy("");
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<Package>(`/product/workspaces/${id}/package`, { signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setItem(response.data);
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        if (axios.isAxiosError(requestError) && requestError.response?.status === 404) setCanCreate(true);
        else setError("The package could not be loaded. Your saved work has not been replaced.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  const save = async () => {
    if (!item) return;
    setBusy("save");
    setError("");
    try {
      const response = await api.patch<Package>(`/product/packages/${item.id}`, { content: item.content });
      setItem(response.data);
    } catch {
      setError("Your changes could not be saved. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const copy = async (key: keyof Package["content"]) => {
    if (!item) return;
    setError("");
    try {
      await navigator.clipboard.writeText(item.content[key]);
      setCopied(key);
      setTimeout(() => setCopied(""), 1800);
    } catch {
      setError("Copy was unavailable. Select the draft text and copy it manually.");
    }
  };

  if (!item && canCreate && !loading) {
    return (
      <main className="mx-auto max-w-xl px-5 py-12 sm:py-20">
        <Link to="/career" className="mb-4 inline-flex min-h-10 items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" /> Career hub
        </Link>
        <h1 className="text-3xl font-semibold tracking-[-0.03em]">Application package</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Use your latest job analysis and Career Vault achievements to draft a cover letter, a recruiter message
          and a follow-up. You can edit all three before sharing them. Nothing is sent automatically.
        </p>
        {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
        <button
          type="button"
          onClick={() => void create()}
          disabled={Boolean(busy)}
          className="button-press mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
        >
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {busy ? "Creating drafts…" : "Create application package"}
        </button>
        <p className="mt-2 text-xs text-muted-foreground">Included for every target job during beta.</p>
      </main>
    );
  }

  if (error && !item) {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold">Application package unavailable</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        <Link
          to="/workspaces"
          className="mt-6 inline-flex min-h-10 items-center rounded-lg border border-border bg-card px-5 text-sm font-medium"
        >
          Target jobs
        </Link>
      </main>
    );
  }

  if (loading || !item) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center" role="status">
        <Loader2 className="size-7 animate-spin text-foreground" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/career"
        className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Career hub
      </Link>

      <header className="mb-6">
        <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">Application package</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Review every claim before sending. Regeneration always returns to grounded source evidence.
        </p>

        <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Package sections">
          {(Object.keys(tabLabels) as (keyof Package["content"])[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeKey === key}
              onClick={() => setActiveKey(key)}
              className={`min-h-10 rounded-lg px-4 text-sm font-medium transition-colors ${
                activeKey === key
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-foreground hover:bg-accent"
              }`}
            >
              {tabLabels[key]}
            </button>
          ))}
        </div>
      </header>

      {error && (
        <p role="alert" className="mb-5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {item.stale && (
        <p role="status" className="mb-5 rounded-xl bg-muted p-4 text-sm text-foreground">
          This package is based on an older analysis. Your edits are preserved. Refresh the analysis, then choose Regenerate when you are ready to replace this draft.
        </p>
      )}
      {item.warnings.length > 0 && (
        <div className="mb-5 rounded-xl bg-muted p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <ShieldAlert className="size-4 text-amber-600" /> Claim review
          </h2>
          {item.warnings.map((warning) => (
            <p key={warning.message} className="mt-1.5 text-xs text-muted-foreground">
              {warning.message}
            </p>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        {/* Primary Editor Card */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-foreground">{labels[activeKey]}</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Editable draft · Owned by you</p>
            </div>
            <button
              type="button"
              onClick={() => copy(activeKey)}
              className="button-press inline-flex min-h-10 min-w-20 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-medium hover:bg-accent"
            >
              {copied === activeKey ? <Check aria-hidden="true" className="confirmation-check size-3.5" /> : <Clipboard aria-hidden="true" className="size-3.5" />}
              <span aria-live="polite">{copied === activeKey ? "Copied" : "Copy"}</span>
            </button>
          </div>

          <label className="mt-4 block text-sm font-medium text-foreground">
            Draft
            <textarea
              aria-label={labels[activeKey]}
              className="mt-1.5 min-h-64 w-full rounded-lg border border-border bg-input-background p-4 text-sm leading-relaxed text-foreground focus:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
              value={item.content[activeKey]}
              onChange={(event) =>
                setItem({ ...item, content: { ...item.content, [activeKey]: event.target.value } })
              }
            />
          </label>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={save}
              disabled={Boolean(busy)}
              className="button-press inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              <Save className="size-4" /> Save changes
            </button>
          </div>
        </section>

        {/* Secondary Review Card (Soft Gray) */}
        <aside className="h-fit rounded-2xl bg-muted p-5 sm:p-6 lg:sticky lg:top-8">
          <h2 className="text-base font-semibold text-foreground">Source &amp; review</h2>
          <p className="mt-1 text-xs text-muted-foreground">Check the draft before sharing it.</p>

          <div className="mt-4 divide-y divide-border">
            {Object.entries(item.source_map).map(([key, source]) => (
              <div key={key} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold capitalize text-foreground">
                    {source.type.replace("_", " ")}
                  </p>
                  <span className="rounded bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    Source
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{source.quote}</p>
                {source.source_note && (
                  <p className="mt-1 text-[11px] text-muted-foreground">{source.source_note}</p>
                )}
              </div>
            ))}
            {Object.keys(item.source_map).length === 0 && (
              <p className="py-3 text-xs text-muted-foreground">No external source entries attached.</p>
            )}
          </div>

          <div className="mt-5 border-t border-border pt-4">
            <p className="text-xs font-semibold text-foreground">Regenerate draft</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Confirm before replacing any edits.</p>
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Replace all application package drafts with newly generated text?")) void create();
              }}
              disabled={Boolean(busy)}
              className="button-press mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              <RefreshCw className="size-4" /> Regenerate
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}
