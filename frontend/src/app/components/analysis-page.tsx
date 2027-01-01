import axios from "axios";
import { AlertCircle, ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../../lib/api";
import { AiAllowanceNotice, type AiAllowance } from "./ai-allowance";

type MatchStatus =
  | "strong_match"
  | "partial_match"
  | "transferable"
  | "poorly_demonstrated"
  | "missing_evidence"
  | "missing_skill";

type Requirement = {
  name: string;
  category: string;
  priority: "required" | "preferred";
  importance: number;
  rationale: string;
};

type RequirementMatch = {
  requirement_name: string;
  status: MatchStatus;
  evidence_quotes: string[];
  explanation: string;
  confidence: number;
  recommended_action: string;
};

type ExplainableResponse = {
  ai_allowance?: AiAllowance | null;
  analysis_id: number;
  workspace_id: number | null;
  status: string;
  stale?: boolean;
  provider: string | null;
  model: string | null;
  prompt_version: string | null;
  fallback_reason: string | null;
  notice?: string | null;
  context: {
    job_title: string | null;
    company: string | null;
    resume_filename: string | null;
  };
  scores: {
    overall: number;
    required: number;
    preferred: number;
    evidence_confidence: number;
    status_counts: Record<MatchStatus, number>;
    formula_version: string;
  } | null;
  result: {
    summary: string;
    candidate_positioning: string;
    requirements: Requirement[];
    matches: RequirementMatch[];
    strengths: { title: string; evidence: string; why_relevant: string }[];
    resume_risks: {
      title: string;
      severity: "high" | "medium" | "low";
      explanation: string;
      recommended_action: string;
    }[];
  } | null;
};

const statusMeta: Record<MatchStatus, { label: string; classes: string }> = {
  strong_match: { label: "Strong match", classes: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300" },
  partial_match: { label: "Partial match", classes: "bg-muted text-foreground" },
  transferable: { label: "Transferable", classes: "bg-muted text-foreground" },
  poorly_demonstrated: { label: "Needs clearer evidence", classes: "bg-amber-500/10 text-amber-800 dark:text-amber-300" },
  missing_evidence: { label: "Gap", classes: "bg-amber-500/10 text-amber-800 dark:text-amber-300" },
  missing_skill: { label: "Gap", classes: "bg-destructive/10 text-destructive" },
};

export function AnalysisPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<ExplainableResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "required" | "gaps">("all");

  const targetId = id && id !== "latest" ? Number(id) : null;
  const [currentAnalysisId, setCurrentAnalysisId] = useState<number | null>(targetId);
  const controller = useRef<AbortController | null>(null);

  const acceptResponse = useCallback(async (initial: ExplainableResponse, signal: AbortSignal) => {
    if (signal.aborted) return;
    const polling = new AbortController();
    const abort = () => polling.abort();
    signal.addEventListener("abort", abort, { once: true });
    const timer = window.setTimeout(abort, 45_000);
    const stopped = new Promise<never>((_, reject) => {
      polling.signal.addEventListener("abort", () => reject(new Error("Status polling stopped.")), { once: true });
    });
    const poll = async () => {
      let response = initial;
      let delay = 1000;
      while (!polling.signal.aborted) {
        setData(response);
        setCurrentAnalysisId(response.analysis_id);
        if (response.status !== "processing") return;
        await new Promise<void>((resolve, reject) => {
          const stop = () => {
            window.clearTimeout(pause);
            reject(new DOMException("Aborted", "AbortError"));
          };
          const pause = window.setTimeout(() => {
            polling.signal.removeEventListener("abort", stop);
            resolve();
          }, delay);
          polling.signal.addEventListener("abort", stop, { once: true });
        });
        if (polling.signal.aborted) return;
        response = (
          await api.get<ExplainableResponse>(`/resume/analysis/${response.analysis_id}/explainable`, {
            signal: polling.signal,
          })
        ).data;
        delay = Math.min(3000, delay * 1.5);
      }
    };
    try {
      await Promise.race([poll(), stopped]);
    } finally {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      polling.abort();
    }
  }, []);

  const runAnalysis = useCallback(
    async (aid: number, force = false) => {
      controller.current?.abort();
      const request = new AbortController();
      controller.current = request;
      setRunning(true);
      setError("");
      try {
        const response = await api.post<ExplainableResponse>(
          `/resume/analysis/${aid}/run`,
          null,
          { params: { force }, signal: request.signal },
        );
        if (!request.signal.aborted) await acceptResponse(response.data, request.signal);
      } catch (requestError) {
        if (request.signal.aborted) return;
        const detail = axios.isAxiosError(requestError) ? requestError.response?.data?.detail : null;
        setError(
          typeof detail === "string"
            ? detail
            : "The analysis could not be completed. Reload to check its status before retrying.",
        );
      } finally {
        if (!request.signal.aborted) setRunning(false);
      }
    },
    [acceptResponse],
  );

  useEffect(() => {
    const request = new AbortController();
    controller.current = request;
    const endpoint = targetId
      ? `/resume/analysis/${targetId}/explainable`
      : `/resume/analysis/latest/explainable`;

    setLoading(true);
    setData(null);
    setError("");
    setRunning(false);
    void api
      .get<ExplainableResponse>(endpoint, { signal: request.signal })
      .then(async (response) => {
        if (request.signal.aborted) return;
        setData(response.data);
        setCurrentAnalysisId(response.data.analysis_id);
        if (response.data.status === "pending") {
          setLoading(false);
          await runAnalysis(response.data.analysis_id);
        } else {
          await acceptResponse(response.data, request.signal);
        }
      })
      .catch((requestError) => {
        if (request.signal.aborted) return;
        if (axios.isAxiosError(requestError) && requestError.response?.status === 404) {
          setError("Upload a resume and target job to see your first explainable skill analysis.");
        } else {
          const detail = axios.isAxiosError(requestError) ? requestError.response?.data?.detail : null;
          setError(typeof detail === "string" ? detail : "This analysis could not be loaded. Reload to check its status.");
        }
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });
    return () => {
      request.abort();
      controller.current?.abort();
    };
  }, [targetId, runAnalysis, acceptResponse]);

  const matches = useMemo(() => {
    if (!data?.result) return [];
    const requirements = new Map(data.result.requirements.map((item) => [item.name.toLowerCase(), item]));
    return data.result.matches
      .map((match) => ({ match, requirement: requirements.get(match.requirement_name.toLowerCase()) }))
      .filter((item) => {
        if (filter === "required") return item.requirement?.priority === "required";
        if (filter === "gaps") return item.match.status !== "strong_match";
        return true;
      });
  }, [data, filter]);

  const counts = useMemo(() => {
    if (!data?.result) return { reqMatched: 0, reqTotal: 0, prefMatched: 0, prefTotal: 0 };
    const requirements = new Map(data.result.requirements.map((item) => [item.name.toLowerCase(), item]));
    let reqMatched = 0;
    let reqTotal = 0;
    let prefMatched = 0;
    let prefTotal = 0;
    for (const m of data.result.matches) {
      const req = requirements.get(m.requirement_name.toLowerCase());
      const isStrong = m.status === "strong_match" || m.status === "partial_match";
      if (req?.priority === "preferred") {
        prefTotal += 1;
        if (isStrong) prefMatched += 1;
      } else {
        reqTotal += 1;
        if (isStrong) reqMatched += 1;
      }
    }
    return { reqMatched, reqTotal, prefMatched, prefTotal };
  }, [data]);

  if (loading || (running && !data?.result)) {
    return (
      <main className="flex min-h-[75vh] items-center justify-center px-4" role="status">
        <div className="max-w-md text-center">
          <Loader2 className="mx-auto size-7 animate-spin text-foreground" />
          <h1 className="mt-4 text-xl font-semibold">Comparing evidence to requirements</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Extracting job requirements and checking what your resume demonstrates.
          </p>
        </div>
      </main>
    );
  }

  if (error || !data?.result || !data.scores) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center px-4">
        <div className="max-w-md text-center">
          <AlertCircle className="mx-auto size-10 text-destructive" />
          <h1 className="mt-4 text-xl font-semibold">Analysis unavailable</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {error ||
              data?.notice ||
              (data?.stale
                ? "Your job, resume, or processing preferences changed. Run the current analysis to refresh this result."
                : "No explainable result is available yet. Retry explicitly to start a new run.")}
          </p>
          <AiAllowanceNotice allowance={data?.ai_allowance} />
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/upload"
              className="button-press inline-flex min-h-11 items-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Upload Resume &amp; Job
            </Link>
            <Link
              to="/workspaces"
              className="button-press inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-5 text-sm font-medium hover:bg-accent"
            >
              Target jobs
            </Link>
            {currentAnalysisId && (
              <button
                onClick={() => runAnalysis(currentAnalysisId, true)}
                disabled={running}
                className="button-press inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-medium hover:bg-accent"
              >
                <RefreshCw className="size-4" /> {data?.stale ? "Run current analysis" : "Retry Analysis"}
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  const { result, scores } = data;
  const isFallback = data.provider !== "groq";
  const analysisId = currentAnalysisId || data.analysis_id;
  const headingTitle = data.context.job_title
    ? data.context.company
      ? `${data.context.job_title} at ${data.context.company}`
      : data.context.job_title
    : "Job match analysis";

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6">
        <button
          onClick={() => navigate(-1)}
          className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back
        </button>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">{headingTitle}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {data.context.resume_filename || "Your resume"} ·{" "}
              {isFallback ? "Local keyword comparison" : `Analyzed with ${data.model}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {Boolean(analysisId) && (
              <Link
                to={`/resume-studio/${analysisId}`}
                className="button-press inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Open Resume Studio
              </Link>
            )}
            {Boolean(analysisId) && (
              <Link
                to={`/gap-report/${analysisId}`}
                className="button-press inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                Gap report
              </Link>
            )}
            <button
              onClick={() => {
                if (!currentAnalysisId) return;
                if (!isFallback && data.ai_allowance?.remaining === 0 &&
                    !window.confirm("You have no AI attempts left. Replace this report with a local keyword comparison?")) return;
                void runAnalysis(currentAnalysisId, true);
              }}
              disabled={running}
              className="button-press inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent disabled:opacity-60"
            >
              {running ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
              Re-run analysis
            </button>
          </div>
        </div>
        <AiAllowanceNotice allowance={data.ai_allowance} />
      </header>

      {data.status === "failed" && (
        <p role="alert" className="mb-6 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          The latest run was interrupted. This is your previous result for the current inputs. Choose Re-run analysis to try again.
        </p>
      )}

      {isFallback && (
        <section className="mb-6 rounded-2xl bg-muted p-4 text-sm">
          <p className="font-medium text-foreground">Limited comparison mode</p>
          <p className="mt-1 text-muted-foreground">
            This result uses a local keyword comparison.
            {!data.ai_allowance && " You can enable external AI processing in Target jobs."}
          </p>
          {data.fallback_reason && <p className="mt-1.5 text-xs text-muted-foreground">Reason: {data.fallback_reason}</p>}
        </section>
      )}

      {/* Compact Metric Strip */}
      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Match scores">
        <div className="rounded-2xl bg-muted p-5">
          <p className="text-xs font-medium text-muted-foreground">Overall</p>
          <p className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">{scores.overall}%</p>
        </div>
        <div className="rounded-2xl bg-muted p-5">
          <p className="text-xs font-medium text-muted-foreground">Required</p>
          <p className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
            {counts.reqTotal > 0 ? `${counts.reqMatched} of ${counts.reqTotal}` : `${scores.required}%`}
          </p>
        </div>
        <div className="rounded-2xl bg-muted p-5">
          <p className="text-xs font-medium text-muted-foreground">Preferred</p>
          <p className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
            {counts.prefTotal > 0 ? `${counts.prefMatched} of ${counts.prefTotal}` : `${scores.preferred}%`}
          </p>
        </div>
        <div className="rounded-2xl bg-muted p-5">
          <p className="text-xs font-medium text-muted-foreground">Evidence confidence</p>
          <p className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
            {scores.evidence_confidence}%
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        {/* Primary: Requirements & evidence */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Requirements &amp; evidence</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">Review the source text for each requirement.</p>
            </div>
            <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Filter requirements">
              {(["all", "required", "gaps"] as const).map((value) => (
                <button
                  key={value}
                  onClick={() => setFilter(value)}
                  aria-pressed={filter === value}
                  className={`min-h-9 rounded-md px-3 text-xs font-medium capitalize transition-colors ${
                    filter === value ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 divide-y divide-border">
            {matches.map(({ match, requirement }) => (
              <article key={match.requirement_name} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground">{match.requirement_name}</h3>
                    <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${statusMeta[match.status].classes}`}>
                      {statusMeta[match.status].label}
                    </span>
                    {requirement && (
                      <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground capitalize">
                        {requirement.priority}
                      </span>
                    )}
                  </div>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {Math.round(match.confidence * 100)}% confidence
                  </span>
                </div>

                {match.evidence_quotes.length > 0 ? (
                  <div className="mt-2 space-y-1">
                    {match.evidence_quotes.map((quote) => (
                      <blockquote key={quote} className="text-sm text-muted-foreground">
                        “{quote}”
                      </blockquote>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">
                    No supporting passage found. Add genuine experience when available.
                  </p>
                )}

                <p className="mt-2 text-xs text-muted-foreground">{match.explanation}</p>
                {match.recommended_action && (
                  <p className="mt-1.5 text-xs text-foreground">
                    <span className="font-medium">Next:</span> {match.recommended_action}
                  </p>
                )}
              </article>
            ))}

            {matches.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">No requirements match this filter.</p>
            )}
          </div>

          {Boolean(analysisId) && (
            <div className="mt-6 flex flex-wrap gap-3 border-t border-border pt-5">
              <Link
                to={`/roadmap/${analysisId}`}
                className="button-press inline-flex min-h-10 items-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                Open learning plan
              </Link>
            </div>
          )}
        </section>

        {/* Secondary Sidebar Cards */}
        <aside className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-foreground">Match by requirement</h2>
            <div className="mt-4 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="text-foreground">Required</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {counts.reqTotal > 0 ? `${counts.reqMatched} of ${counts.reqTotal}` : `${scores.required}%`}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${scores.required}%` }} />
                </div>
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="text-foreground">Preferred</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {counts.prefTotal > 0 ? `${counts.prefMatched} of ${counts.prefTotal}` : `${scores.preferred}%`}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${scores.preferred}%` }} />
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl bg-muted p-5 sm:p-6">
            <h2 className="text-base font-semibold text-foreground">Candidate positioning</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{result.candidate_positioning}</p>
            <p className="mt-2 text-sm leading-relaxed text-foreground">{result.summary}</p>
          </section>

          <section className="rounded-2xl bg-muted p-5 sm:p-6">
            <h2 className="text-base font-semibold text-foreground">Resume risks</h2>
            <div className="mt-3 space-y-3">
              {result.resume_risks.map((risk) => (
                <div key={risk.title} className="border-b border-border pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-medium text-foreground">{risk.title}</h3>
                    <span className="rounded bg-card px-2 py-0.5 text-xs capitalize text-muted-foreground">
                      {risk.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{risk.explanation}</p>
                  <p className="mt-1 text-xs text-foreground">{risk.recommended_action}</p>
                </div>
              ))}
              {result.resume_risks.length === 0 && (
                <p className="text-sm text-muted-foreground">No additional resume risks were identified.</p>
              )}
            </div>
          </section>

          <section className="rounded-2xl bg-muted p-5 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">How scoring works</p>
            <p className="mt-1 leading-relaxed">
              Required items receive 1.5× weight. Formula: {scores.formula_version}.
            </p>
          </section>
        </aside>
      </div>
    </main>
  );
}
