import axios from "axios";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../../lib/api";

type GapReportData = {
  analysis_id?: number;
  status?: string;
  notice?: string | null;
  summaryCards?: { label: string; value: string | number | null }[];
  gapAnalysis?: { skill: string; current: number; target: number; priority: string }[];
  strengthsVsGaps?: {
    strengths?: { skill: string; level: string; evidence: string[] }[];
    gaps?: { skill: string; impact: string; action: string }[];
  };
  targetRoles?: { title: string; matchScore: number; missingSkills: string[] }[];
};

export function GapReportPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<GapReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const fetchGapReport = async () => {
      try {
        setLoading(true);
        setError("");
        const endpoint = id ? `/resume/gap-report/${id}` : `/resume/gap-report/latest`;
        const response = await api.get<GapReportData>(endpoint, { signal: controller.signal });
        if (active) setData(response.data);
      } catch (err: unknown) {
        if (!active || axios.isCancel(err)) return;
        setError(
          axios.isAxiosError(err) && err.response?.status === 404
            ? "No gap report is available yet. Please upload a resume first."
            : "We couldn't load the gap report. Please try again or check your connection.",
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchGapReport();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id]);

  if (loading) {
    return (
      <main className="flex h-[80vh] items-center justify-center" role="status" aria-label="Loading gap report">
        <Loader2 className="size-8 animate-spin text-foreground" />
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="flex h-[80vh] flex-col items-center justify-center gap-3 px-4 text-center">
        <AlertTriangle className="size-10 text-amber-600" />
        <h1 className="text-xl font-semibold">No Gap Report Found</h1>
        <p className="max-w-md text-sm text-muted-foreground">{error}</p>
        <button
          onClick={() => navigate("/upload")}
          className="button-press mt-2 min-h-11 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground"
        >
          Upload Resume
        </button>
      </main>
    );
  }

  if (data.status && !data.status.startsWith("completed")) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Your gap report</h1>
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          {data.notice || "Run a current job analysis to see its requirements and gaps."}
        </p>
        <Link
          to={`/analysis/${data.analysis_id || id || "latest"}`}
          className="button-press mt-6 inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-5 text-sm font-medium hover:bg-accent"
        >
          Open analysis
        </Link>
      </main>
    );
  }

  const summaryCards = data.summaryCards || [];
  const gapAnalysis = data.gapAnalysis || [];
  const strengths = data.strengthsVsGaps?.strengths || [];
  const gaps = data.strengthsVsGaps?.gaps || [];
  const targetRoles = data.targetRoles || [];
  const analysisId = data.analysis_id || id || "latest";

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6">
        <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">Your gap report</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Detailed review of missing evidence and suggested next steps.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Link
            to={`/roadmap/${analysisId}`}
            className="button-press inline-flex min-h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Open learning plan
          </Link>
          <Link
            to={`/analysis/${analysisId}`}
            className="button-press inline-flex min-h-10 items-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Back to analysis
          </Link>
        </div>
      </header>

      {/* Priority gaps soft gray banner matching Gap report.pdf */}
      <section className="mb-6 rounded-2xl bg-muted p-5 sm:p-6">
        <h2 className="text-base font-semibold text-foreground">Priority gaps</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          A gap means no supporting passage was found, not that you lack the skill.
        </p>
        {gaps.length > 0 ? (
          <div className="mt-4 divide-y divide-border">
            {gaps.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-semibold text-foreground">{item.skill}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.action}</p>
                </div>
                <span className="shrink-0 rounded-md bg-card px-2.5 py-1 text-xs font-medium text-foreground">
                  {item.impact || "Needs evidence"}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">No critical evidence gaps were flagged.</p>
        )}
        <div className="mt-4">
          <Link
            to="/career/vault"
            className="button-press inline-flex min-h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Add evidence
          </Link>
        </div>
      </section>

      {/* Summary Cards */}
      {summaryCards.length > 0 && (
        <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaryCards.map((card, idx) => (
            <div key={idx} className="rounded-2xl border border-border bg-card p-5">
              <p className="text-xs font-medium text-muted-foreground">{card.label}</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                {card.value ?? "Unavailable"}
              </p>
            </div>
          ))}
        </section>
      )}

      {/* Main 2-column Bento */}
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-base font-semibold text-foreground">What the job asks for</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Bars show evidence classifications for this job, not measured skill proficiency.
          </p>
          {gapAnalysis.length > 0 ? (
            <div className="mt-4 h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gapAnalysis} layout="vertical" margin={{ left: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis dataKey="skill" type="category" width={100} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                  <Tooltip
                    cursor={{ fill: "transparent" }}
                    contentStyle={{
                      borderRadius: "8px",
                      backgroundColor: "var(--card)",
                      color: "var(--card-foreground)",
                      borderColor: "var(--border)",
                    }}
                  />
                  <Bar dataKey="current" name="Evidence match" stackId="a" fill="var(--chart-1)" radius={[4, 0, 0, 4]} />
                  <Bar dataKey="target" name="Evidence to improve" stackId="a" fill="var(--chart-3)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">No chart breakdown returned for this run.</p>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-base font-semibold text-foreground">Target Roles</h2>
          <p className="mt-1 text-xs text-muted-foreground">Alignment against your current target role snapshot.</p>
          <div className="mt-4 space-y-3">
            {targetRoles.map((role, idx) => (
              <div key={idx} className="rounded-xl bg-muted p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-foreground">{role.title}</h3>
                  <span className="rounded-md bg-card px-2 py-0.5 text-xs font-semibold tabular-nums text-foreground">
                    {role.matchScore}% Match
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Missing: {role.missingSkills?.join(", ") || "None"}
                </p>
              </div>
            ))}
            {targetRoles.length === 0 && (
              <p className="text-sm text-muted-foreground">No target role breakdown available.</p>
            )}
          </div>
          <div className="mt-4">
            <Link
              to={`/roadmap/${analysisId}`}
              className="button-press inline-flex min-h-10 items-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-accent"
            >
              View tasks
            </Link>
          </div>
        </section>
      </div>

      {/* Resume Evidence vs Requirements to Improve */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-base font-semibold text-foreground">Resume Evidence</h2>
          <div className="mt-4 divide-y divide-border">
            {strengths.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-medium text-foreground">{item.skill}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.evidence?.join(" · ")}</p>
                </div>
                <span className="shrink-0 rounded-md bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                  {item.level}
                </span>
              </div>
            ))}
            {strengths.length === 0 && (
              <p className="text-sm text-muted-foreground">No verified evidence items listed.</p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-base font-semibold text-foreground">Requirements to Improve</h2>
          <div className="mt-4 divide-y divide-border">
            {gaps.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-medium text-foreground">{item.skill}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.action}</p>
                </div>
                <span className="shrink-0 rounded-md bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-800 dark:text-amber-300">
                  {item.impact}
                </span>
              </div>
            ))}
            {gaps.length === 0 && (
              <p className="text-sm text-muted-foreground">All tracked requirements have supporting evidence.</p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
