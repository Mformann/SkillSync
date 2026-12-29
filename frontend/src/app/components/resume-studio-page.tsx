import axios from "axios";
import { AlertTriangle, ArrowLeft, Download, FilePlus2, Loader2, Printer, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../lib/api";
import { downloadBlob } from "../../lib/growth";

type Evidence = { id: string; text: string; requirement: string };
type Content = {
  basics: { name: string; email: string; phone: string; location: string; links: string[] };
  headline: string;
  summary: string;
  skills: string[];
  evidence: Evidence[];
};
type Warning = { code: string; severity: "high" | "medium"; message: string; evidence_id?: string };
type Version = {
  stale?: boolean;
  id: number;
  name: string;
  template: "classic" | "modern";
  content: Content;
  warnings: Warning[];
  created_at: string;
  updated_at: string;
};

const inputClass =
  "min-h-11 w-full rounded-lg border border-border bg-input-background px-3.5 py-2 text-sm text-foreground focus:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20";

export function ResumeStudioPage() {
  const { id } = useParams();
  const [resolvedId, setResolvedId] = useState<string | null>(id && id !== "latest" ? id : null);
  const [versions, setVersions] = useState<Version[]>([]);
  const [current, setCurrent] = useState<Version | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        let targetId = id && id !== "latest" ? id : null;
        if (!targetId) {
          const latest = await api.get<{ analysis_id: number }>("/resume/analysis/latest/explainable");
          if (!active) return;
          targetId = String(latest.data.analysis_id);
        }
        setResolvedId(targetId);
        let items = (await api.get<Version[]>(`/resume-studio/analyses/${targetId}/versions`)).data;
        if (!items.length) {
          items = [(await api.post<Version>(`/resume-studio/analyses/${targetId}/versions`, {})).data];
        }
        if (!active) return;
        setVersions(items);
        setCurrent(items[0]);
      } catch (requestError) {
        if (!active) return;
        const detail = axios.isAxiosError(requestError) ? requestError.response?.data?.detail : null;
        setError(typeof detail === "string" ? detail : "Open Resume Studio from a completed analysis.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  const patchContent = (patch: Partial<Content>) => {
    if (current) setCurrent({ ...current, content: { ...current.content, ...patch } });
  };
  const patchBasics = (key: keyof Content["basics"], value: string) => {
    if (current) patchContent({ basics: { ...current.content.basics, [key]: value } });
  };
  const save = async () => {
    if (!current) return;
    setSaving(true);
    setError("");
    try {
      const saved = (
        await api.patch<Version>(`/resume-studio/versions/${current.id}`, {
          name: current.name,
          template: current.template,
          content: current.content,
        })
      ).data;
      setCurrent(saved);
      setVersions((items) => items.map((item) => (item.id === saved.id ? saved : item)));
    } catch {
      setError("Your changes could not be saved.");
    } finally {
      setSaving(false);
    }
  };
  const createVersion = async () => {
    if (!resolvedId) return;
    setError("");
    try {
      const created = (await api.post<Version>(`/resume-studio/analyses/${resolvedId}/versions`, {})).data;
      setVersions((items) => [created, ...items]);
      setCurrent(created);
    } catch (requestError) {
      const detail = axios.isAxiosError(requestError) ? requestError.response?.data?.detail : null;
      setError(typeof detail === "string" ? detail : "A new version could not be created.");
    }
  };
  const download = async () => {
    if (!current) return;
    setError("");
    try {
      const response = await api.get<Blob>(`/resume-studio/versions/${current.id}/docx`, { responseType: "blob" });
      downloadBlob(response.data, `${current.name}.docx`);
    } catch {
      setError("Your draft could not be exported. Please try again.");
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center" role="status">
        <Loader2 className="size-7 animate-spin text-foreground" />
        <span className="sr-only">Loading Resume Studio</span>
      </main>
    );
  }
  if (error && !current) {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <AlertTriangle className="mx-auto size-10 text-destructive" />
        <h1 className="mt-4 text-xl font-semibold">Resume Studio unavailable</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        <Link
          className="button-press mt-6 inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-5 text-sm font-medium hover:bg-accent"
          to="/workspaces"
        >
          Target jobs
        </Link>
      </main>
    );
  }
  if (!current) return null;

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8">
      <div className="resume-studio-controls mb-6 flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          {resolvedId && (
            <Link
              to={`/analysis/${resolvedId}`}
              className="mb-2 inline-flex min-h-10 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-4" /> Analysis
            </Link>
          )}
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">Resume Studio</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tailor verified evidence, review claims, then export an ATS-readable draft.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={createVersion}
            className="button-press inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium hover:bg-accent"
          >
            <FilePlus2 className="size-4" /> New version
          </button>
          <button
            onClick={() => window.print()}
            className="button-press inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium hover:bg-accent"
          >
            <Printer className="size-4" /> Print / PDF
          </button>
          <button
            onClick={download}
            className="button-press inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium hover:bg-accent"
          >
            <Download className="size-4" /> Export reviewed draft
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="button-press inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save
          </button>
        </div>
      </div>

      {/* Mobile Edit / Preview Segmented Toggle */}
      <div className="resume-studio-controls mb-5 flex gap-2 xl:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("edit")}
          className={`min-h-10 rounded-lg px-4 text-sm font-medium transition-colors ${
            mobileTab === "edit"
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-card text-foreground"
          }`}
        >
          Edit
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("preview")}
          className={`min-h-10 rounded-lg px-4 text-sm font-medium transition-colors ${
            mobileTab === "preview"
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-card text-foreground"
          }`}
        >
          Preview
        </button>
      </div>

      {error && (
        <p role="alert" className="resume-studio-controls mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {current.stale && (
        <p role="status" className="resume-studio-controls mb-4 rounded-xl bg-muted p-4 text-sm text-foreground">
          This version is based on an older analysis. Your edits are preserved. Refresh the analysis, then choose New version to create an updated draft.
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(340px,0.78fr)_minmax(520px,1.22fr)]">
        <section
          className={`resume-studio-controls space-y-4 rounded-2xl border border-border bg-card p-5 ${
            mobileTab === "preview" ? "hidden xl:block" : ""
          }`}
          aria-label="Resume editor"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-foreground">
              Version name
              <input
                className={`${inputClass} mt-1.5`}
                value={current.name}
                onChange={(e) => setCurrent({ ...current, name: e.target.value })}
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              ATS-safe template
              <select
                className={`${inputClass} mt-1.5`}
                value={current.template}
                onChange={(e) => setCurrent({ ...current, template: e.target.value as Version["template"] })}
              >
                <option value="classic">Classic centered</option>
                <option value="modern">Modern left-aligned</option>
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {(["name", "email", "phone", "location"] as const).map((key) => (
              <label key={key} className="text-sm font-medium capitalize text-foreground">
                {key}
                <input
                  className={`${inputClass} mt-1.5`}
                  value={current.content.basics[key]}
                  onChange={(e) => patchBasics(key, e.target.value)}
                />
              </label>
            ))}
          </div>

          <label className="block text-sm font-medium text-foreground">
            Headline
            <input
              className={`${inputClass} mt-1.5`}
              value={current.content.headline}
              onChange={(e) => patchContent({ headline: e.target.value })}
            />
          </label>

          <label className="block text-sm font-medium text-foreground">
            Summary
            <textarea
              className={`${inputClass} mt-1.5 min-h-24 py-2.5`}
              value={current.content.summary}
              onChange={(e) => patchContent({ summary: e.target.value })}
            />
          </label>

          <label className="block text-sm font-medium text-foreground">
            Verified skills <span className="font-normal text-muted-foreground">(comma separated)</span>
            <textarea
              className={`${inputClass} mt-1.5 min-h-20 py-2.5`}
              value={current.content.skills.join(", ")}
              onChange={(e) =>
                patchContent({
                  skills: e.target.value
                    .split(",")
                    .map((item) => item.trim())
                    .filter(Boolean),
                })
              }
            />
          </label>

          <div>
            <h2 className="text-sm font-semibold text-foreground">Project evidence</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Edits are checked for numbers absent from the original evidence.
            </p>
            <div className="mt-3 space-y-3">
              {current.content.evidence.map((item, index) => (
                <label key={item.id} className="block text-sm">
                  <span className="text-xs font-medium text-muted-foreground">
                    {item.requirement || `Evidence ${index + 1}`}
                  </span>
                  <textarea
                    className={`${inputClass} mt-1 min-h-20 py-2.5`}
                    value={item.text}
                    onChange={(e) =>
                      patchContent({
                        evidence: current.content.evidence.map((entry) =>
                          entry.id === item.id ? { ...entry, text: e.target.value } : entry,
                        ),
                      })
                    }
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-muted p-4">
            <h2 className="text-sm font-semibold text-foreground">Review claims</h2>
            {current.warnings.length ? (
              <ul className="mt-2 space-y-1.5">
                {current.warnings.map((warning, index) => (
                  <li
                    key={`${warning.code}-${index}`}
                    className={warning.severity === "high" ? "text-xs text-destructive" : "text-xs text-amber-800 dark:text-amber-300"}
                  >
                    {warning.message}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Limited-analysis warning: review every claim before export.
              </p>
            )}
          </div>

          <label className="block text-sm font-medium text-foreground">
            Version history
            <select
              className={`${inputClass} mt-1.5`}
              value={current.id}
              onChange={(e) => setCurrent(versions.find((item) => item.id === Number(e.target.value)) || current)}
            >
              {versions.map((version) => (
                <option key={version.id} value={version.id}>
                  {version.name} · {new Date(version.updated_at).toLocaleDateString()}
                </option>
              ))}
            </select>
          </label>
        </section>

        <section
          className={`resume-print-sheet min-h-[920px] rounded-2xl border border-border bg-white px-10 py-10 text-zinc-900 ${
            current.template === "classic" ? "text-center" : "text-left"
          } ${mobileTab === "edit" ? "hidden xl:block" : ""}`}
          aria-label="Resume preview"
        >
          <header>
            <h2 className="text-2xl font-bold tracking-tight">{current.content.basics.name || "YOUR NAME"}</h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              {[current.content.basics.email, current.content.basics.phone, current.content.basics.location, ...current.content.basics.links]
                .filter(Boolean)
                .join(" | ")}
            </p>
            <p className="mt-2 font-semibold">{current.content.headline}</p>
          </header>
          <div className="mt-8 text-left">
            <ResumeSection title="Professional Summary">
              <p>{current.content.summary}</p>
            </ResumeSection>
            <ResumeSection title="Relevant Skills">
              <p>{current.content.skills.join(" • ")}</p>
            </ResumeSection>
            <ResumeSection title="Selected Evidence">
              <ul className="list-disc space-y-2 pl-5">
                {current.content.evidence.map((item) => (
                  <li key={item.id}>{item.text}</li>
                ))}
              </ul>
            </ResumeSection>
          </div>
        </section>
      </div>
    </main>
  );
}

function ResumeSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6">
      <h3 className="mb-2.5 border-b border-zinc-300 pb-1 text-xs font-bold uppercase tracking-widest text-zinc-800">
        {title}
      </h3>
      <div className="text-[11pt] leading-relaxed">{children}</div>
    </section>
  );
}
