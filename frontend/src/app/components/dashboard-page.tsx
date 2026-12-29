import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, Loader2, LogOut } from "lucide-react";
import type { ScorePoint } from "./score-history-chart";
import axios from "axios";
import { supabase } from "../../lib/supabase";
import { api } from "../../lib/api";
import { nextCursor } from "../../lib/paged-list";

const ScoreHistoryChart = lazy(() => import("./score-history-chart"));

interface UserProfile {
  id: string;
  email: string;
  name: string;
}

interface ResumeData {
  id: number;
  filename: string;
  created_at: string;
  score: number | null;
  status: string;
  completed: boolean;
}

interface Goal {
  id: string;
  text: string;
  completed: boolean;
  progress: number;
}

interface GrowthSkill {
  name: string;
  status: "possessed" | "in_progress" | "gap" | "completed";
  progress: number;
  category?: string;
  priority?: string;
  estimatedHours?: number;
  taskId?: number;
}

export function DashboardPage() {
  const navigate = useNavigate();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [resumes, setResumes] = useState<ResumeData[]>([]);
  const [historyCursor, setHistoryCursor] = useState<number | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const historyRequest = useRef<AbortController | null>(null);
  useEffect(() => () => historyRequest.current?.abort(), []);
  const [chartData, setChartData] = useState<ScorePoint[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [analysisNotice, setAnalysisNotice] = useState("");
  const [latestAnalysisId, setLatestAnalysisId] = useState<number | null>(null);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [loadingHint, setLoadingHint] = useState("");

  const [targetJobRole, setTargetJobRole] = useState<string>("");
  const [targetCompany, setTargetCompany] = useState<string>("");
  const [growthSkills, setGrowthSkills] = useState<GrowthSkill[]>([]);
  const [growthFilter, setGrowthFilter] = useState<"all" | "in_progress" | "gaps" | "possessed">("all");

  const [stats, setStats] = useState([
    { label: "Latest Score", value: "0" },
    { label: "Total Resumes", value: "0" },
    { label: "Avg Score", value: "0" },
    { label: "Analysis Done", value: "0" },
  ]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const slowLoadTimer = window.setTimeout(() => {
      setLoadingHint("The free API is waking up. Your workspace will appear as soon as it is ready.");
    }, 6_000);
    const fetchData = async () => {
      try {
        setLoading(true);
        setLoadError("");
        setLoadingHint("");

        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
          navigate("/login");
          return;
        }
        const supabaseUser = session.user;
        if (!active) return;

        if (supabaseUser) {
          setUser({
            id: supabaseUser.id,
            email: supabaseUser.email || "",
            name: supabaseUser.user_metadata?.full_name || supabaseUser.email || "User",
          });
        }

        const { data: summary } = await api.get("/dashboard/summary", { signal: controller.signal });
        if (!active) return;
        let resumeList: ResumeData[] = summary.recentHistory;
        let cursor: number | null = summary.historyCursor;
        // Vercel and Render can roll out independently.
        if (!Array.isArray(resumeList)) {
          const history = await api.get("/resume/all", { signal: controller.signal, params: { limit: 5 } });
          if (!active) return;
          resumeList = history.data;
          cursor = nextCursor(history.headers);
        }
        setResumes(resumeList);
        setHistoryCursor(cursor);

        setChartData([]);
        setGoals([]);
        setGrowthSkills([]);
        setAnalysisNotice("");
        if (!resumeList.length) return;
        setLatestAnalysisId(summary.analysis_id);
        setAnalysisNotice(summary.notice || "");
        setStats((previous) =>
          previous.map((decoration) => {
            const item = summary.stats.find((stat: { label: string }) => stat.label === decoration.label);
            return { ...decoration, value: item?.value == null ? "Unavailable" : String(item.value) };
          }),
        );
        setChartData(
          summary.progressData.map((point: { date: string; score: number }) => ({
            date: new Date(point.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
            score: point.score,
          })),
        );
        setGoals(
          summary.weeklyGoals.map((goal: { id: string; goal: string; progress: number; completed: boolean }) => ({
            id: goal.id,
            text: goal.goal,
            progress: goal.progress,
            completed: goal.completed,
          })),
        );

        setLoading(false);
        try {
          const explainableRes = await api.get("/resume/analysis/latest/explainable", { signal: controller.signal });
          if (!active) return;
          const exp = explainableRes.data;
          const planRes = exp?.result
            ? await api.get(`/learning/plans/by-analysis/${exp.analysis_id}`, { signal: controller.signal }).catch(() => null)
            : null;
          if (!active) return;
          const taskMap = new Map<string, { progress: number; status: string; estimatedHours: number; taskId: number }>();
          if (planRes?.data?.tasks && !planRes.data.stale && planRes.data.analysis_id === exp.analysis_id) {
            for (const task of planRes.data.tasks) {
              taskMap.set(task.skill.toLowerCase(), {
                progress: task.progress || 0,
                status: task.status,
                estimatedHours: task.estimated_hours,
                taskId: task.id,
              });
            }
          }

          if (exp?.result && !exp.stale) {
            setTargetJobRole(exp.context?.job_title || exp.result.summary || "Target Role");
            setTargetCompany(exp.context?.company || "");

            const requirements = new Map<string, { category?: string; priority?: string }>(
              exp.result.requirements.map((r: any) => [r.name.toLowerCase(), r]),
            );
            const skillList: GrowthSkill[] = [];

            for (const match of exp.result.matches) {
              const req = requirements.get(match.requirement_name.toLowerCase());
              const skillLower = match.requirement_name.toLowerCase();
              const planTask = taskMap.get(skillLower);
              const isPossessed = match.status === "strong_match";

              let status: GrowthSkill["status"] = isPossessed ? "possessed" : "gap";
              let progress = isPossessed ? 100 : 0;

              if (planTask) {
                if (planTask.progress === 100 || planTask.status === "completed") {
                  status = "completed";
                  progress = 100;
                } else if (planTask.progress > 0) {
                  status = "in_progress";
                  progress = planTask.progress;
                }
              }

              skillList.push({
                name: match.requirement_name,
                status,
                progress,
                category: req?.category || "technical_skill",
                priority: req?.priority || "required",
                estimatedHours: planTask?.estimatedHours,
                taskId: planTask?.taskId,
              });
            }

            setGrowthSkills(skillList);
          }
        } catch {
          // Core resume data remains usable when optional growth data is unavailable.
        }
      } catch (error) {
        if (!active || axios.isCancel(error)) return;
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          setLoadError(
            "Your session couldn't be verified by the API. Retry, or sign in again. If this continues, check the backend Supabase configuration.",
          );
        } else {
          setLoadError("We couldn't load your dashboard. Check your connection and that the API is running, then retry.");
        }
      } finally {
        window.clearTimeout(slowLoadTimer);
        if (active) setLoading(false);
      }
    };

    fetchData();
    return () => {
      active = false;
      window.clearTimeout(slowLoadTimer);
      controller.abort();
    };
  }, [navigate, retryCount]);

  const loadMoreHistory = async () => {
    if (!historyCursor || historyLoading) return;
    const controller = new AbortController();
    historyRequest.current = controller;
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const response = await api.get<ResumeData[]>("/resume/all", {
        params: { limit: 5, before_id: historyCursor },
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setResumes((previous) => [...previous, ...response.data.filter((item) => !previous.some((row) => row.id === item.id))]);
      setHistoryCursor(nextCursor(response.headers));
    } catch {
      if (!controller.signal.aborted) setHistoryError("Could not load more resume history. Please try again.");
    } finally {
      if (!controller.signal.aborted) setHistoryLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      navigate("/login", { replace: true });
    } catch {
      setLoadError("We couldn't sign you out. Check your connection and try again.");
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-[75vh] flex-col items-center justify-center px-6 text-center" role="status" aria-live="polite">
        <Loader2 className="size-7 animate-spin text-foreground" aria-hidden="true" />
        <p className="mt-4 text-sm text-muted-foreground">{loadingHint || "Loading your dashboard"}</p>
        <span className="sr-only">Loading dashboard</span>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12">
        <section className="rounded-2xl border border-border bg-card p-6">
          <h1 className="mb-2 text-2xl font-semibold">Dashboard unavailable</h1>
          <p role="alert" className="text-sm text-destructive">
            {loadError}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="button-press min-h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="button-press min-h-10 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-accent"
            >
              Sign in again
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (resumes.length === 0) {
    return (
      <main className="flex min-h-[75vh] flex-col items-center justify-center px-4 text-center">
        <div className="max-w-md">
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">Welcome, {user?.name}!</h1>
          <p className="mt-2.5 text-sm text-muted-foreground">
            Upload your first resume and target job description to activate SkillSync.
          </p>
          <Link
            to="/upload"
            className="button-press mt-6 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Upload Your First Resume
          </Link>
        </div>
      </main>
    );
  }

  const possessedCount = growthSkills.filter((s) => s.status === "possessed" || s.status === "completed").length;
  const inProgressCount = growthSkills.filter((s) => s.status === "in_progress").length;
  const gapCount = growthSkills.filter((s) => s.status === "gap").length;
  const totalSkillsCount = growthSkills.length;

  const filteredGrowthSkills = growthSkills.filter((skill) => {
    if (growthFilter === "in_progress") return skill.status === "in_progress";
    if (growthFilter === "gaps") return skill.status === "gap";
    if (growthFilter === "possessed") return skill.status === "possessed" || skill.status === "completed";
    return true;
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">
            Welcome back, {user?.name.split(" ")[0]}!
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Track your skill growth and career readiness.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/upload"
            className="button-press inline-flex min-h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Add target job
          </Link>
          <button
            onClick={handleLogout}
            className="button-press inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent lg:hidden"
          >
            <LogOut className="size-4" />
            <span>Log out</span>
          </button>
        </div>
      </header>

      {analysisNotice && (
        <p role="status" className="mb-6 rounded-xl bg-muted px-4 py-3 text-sm text-foreground">
          {analysisNotice}{" "}
          {latestAnalysisId && (
            <Link to={`/analysis/${latestAnalysisId}`} className="font-medium underline underline-offset-4">
              Open analysis
            </Link>
          )}
        </p>
      )}

      {/* Stats Grid */}
      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Workspace metrics">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl bg-muted p-5">
            <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
            <p className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">{stat.value}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-6">
          {/* Skill Growth Tracker */}
          {growthSkills.length > 0 && (
            <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Skill Growth Tracker</h2>
                  {targetJobRole && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {targetJobRole} {targetCompany ? `· ${targetCompany}` : ""}
                    </p>
                  )}
                </div>
                <Link to="/roadmap" className="text-xs font-medium text-foreground underline underline-offset-4">
                  Open Learning Roadmap
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-muted p-3">
                  <p className="text-xs text-muted-foreground">Possessed</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                    {possessedCount} <span className="text-xs font-normal text-muted-foreground">/ {totalSkillsCount}</span>
                  </p>
                </div>
                <div className="rounded-xl bg-muted p-3">
                  <p className="text-xs text-muted-foreground">In Learning</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">{inProgressCount}</p>
                </div>
                <div className="rounded-xl bg-muted p-3">
                  <p className="text-xs text-muted-foreground">Gaps Left</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">{gapCount}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5 border-b border-border pb-3 text-xs">
                <button
                  aria-pressed={growthFilter === "all"}
                  onClick={() => setGrowthFilter("all")}
                  className={`min-h-9 rounded-lg px-3 font-medium transition-colors ${
                    growthFilter === "all"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All Skills ({totalSkillsCount})
                </button>
                <button
                  aria-pressed={growthFilter === "in_progress"}
                  onClick={() => setGrowthFilter("in_progress")}
                  className={`min-h-9 rounded-lg px-3 font-medium transition-colors ${
                    growthFilter === "in_progress"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  In Progress ({inProgressCount})
                </button>
                <button
                  aria-pressed={growthFilter === "gaps"}
                  onClick={() => setGrowthFilter("gaps")}
                  className={`min-h-9 rounded-lg px-3 font-medium transition-colors ${
                    growthFilter === "gaps"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Remaining Gaps ({gapCount})
                </button>
                <button
                  aria-pressed={growthFilter === "possessed"}
                  onClick={() => setGrowthFilter("possessed")}
                  className={`min-h-9 rounded-lg px-3 font-medium transition-colors ${
                    growthFilter === "possessed"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Possessed ({possessedCount})
                </button>
              </div>

              <div className="mt-4 divide-y divide-border">
                {filteredGrowthSkills.map((skill) => {
                  const isDone = skill.status === "possessed" || skill.status === "completed";
                  const isInProgress = skill.status === "in_progress";

                  return (
                    <div
                      key={skill.name}
                      className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-foreground">{skill.name}</span>
                          {skill.priority === "required" && (
                            <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                              Required
                            </span>
                          )}
                        </div>
                        <p className="text-xs capitalize text-muted-foreground">
                          {skill.category ? skill.category.replace("_", " ") : "Skill"}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-center">
                        {isInProgress ? (
                          <div className="w-28 text-right">
                            <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
                              <span>Progress</span>
                              <span className="font-medium tabular-nums text-foreground">{skill.progress}%</span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                              <div className="h-full rounded-full bg-primary" style={{ width: `${skill.progress}%` }} />
                            </div>
                          </div>
                        ) : isDone ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                            <Check className="size-3.5" />
                            {skill.status === "completed" ? "Learning task complete" : "Resume evidence"}
                          </span>
                        ) : (
                          <Link
                            to="/roadmap"
                            className="button-press inline-flex min-h-9 items-center rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                          >
                            Start Task
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Score History */}
          <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-foreground">Score History</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Most recent 50 scored analyses across your target jobs.
            </p>
            {chartData.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                Complete a current job analysis to see scored history.
              </p>
            ) : (
              <div className="mt-4 h-[240px] w-full">
                <Suspense fallback={null}>
                  <ScoreHistoryChart data={chartData} />
                </Suspense>
              </div>
            )}
          </section>

          {/* Quick Actions */}
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { title: "Upload New Resume", description: "Analyze your latest resume", to: "/upload" },
              { title: "View Analysis", description: "Check your skill breakdown", to: "/analysis" },
              { title: "Learning Roadmap", description: "Follow your personalized path", to: "/roadmap" },
            ].map((action) => (
              <Link
                key={action.title}
                to={action.to}
                className="hover-lift group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition-colors hover:bg-muted/60"
              >
                <div>
                  <h3 className="text-sm font-semibold text-foreground">{action.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{action.description}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-foreground">
                  Open <ArrowRight className="size-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Right Column */}
        <aside className="space-y-6">
          <section className="rounded-2xl bg-muted p-5 sm:p-6">
            <h2 className="text-base font-semibold text-foreground">Weekly Focus Goals</h2>
            <div className="mt-4 space-y-4">
              {goals.map((goal) => (
                <div key={goal.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className={goal.completed ? "text-muted-foreground line-through" : "font-medium text-foreground"}>
                      {goal.text}
                    </span>
                    <span className="tabular-nums text-muted-foreground">{goal.progress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-card">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${goal.progress}%` }} />
                  </div>
                </div>
              ))}
              {goals.length === 0 && <p className="text-sm text-muted-foreground">No goals set yet.</p>}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-foreground">Resume Activity</h2>
            <div className="mt-4 divide-y divide-border">
              {resumes.length > 0 ? (
                resumes.map((activity, index) => (
                  <div key={activity.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{activity.filename}</p>
                      <p className="text-xs text-muted-foreground">{new Date(activity.created_at).toLocaleDateString()}</p>
                    </div>
                    {index === 0 && (
                      <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                        Latest
                      </span>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No recent activity.</p>
              )}
            </div>
            {historyError && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {historyError}
              </p>
            )}
            {historyCursor && (
              <button
                type="button"
                disabled={historyLoading}
                onClick={loadMoreHistory}
                className="button-press mt-4 min-h-10 w-full rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-accent"
              >
                {historyLoading ? "Loading history…" : "Load more resume history"}
              </button>
            )}
            <p role="status" className="sr-only">
              {resumes.length} resume records loaded.
            </p>
          </section>
        </aside>
      </div>
    </main>
  );
}
