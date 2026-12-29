import { useSearchParams, Link } from "react-router-dom";
import { Award, CalendarDays, BriefcaseBusiness, MessagesSquare, Share2, Users } from "lucide-react";
import { ResourceFeedback, growthField, growthSecondary, useGrowthResource } from "./growth-ui";
import { SkillAssessmentsPanel } from "./skill-assessments-panel";
import { GrowthPlannerPanel, type GrowthWorkspace } from "./growth-planner-panel";
import { GrowthJobsPanel } from "./growth-jobs-panel";
import { GrowthContactsPanel } from "./growth-contacts-panel";
import { GrowthInterviewPanel } from "./growth-interview-panel";
import { GrowthPassportPanel } from "./growth-passport-panel";
import { usePagedList } from "../../lib/paged-list";

const tabs = [
  { id: "assessments", label: "Skill checks", icon: Award },
  { id: "planner", label: "Weekly planner", icon: CalendarDays },
  { id: "jobs", label: "Find & capture jobs", icon: BriefcaseBusiness },
  { id: "interview", label: "Interview practice", icon: MessagesSquare },
  { id: "passport", label: "Skills passport", icon: Share2 },
  { id: "contacts", label: "Contacts & reminders", icon: Users },
];

export function CareerGrowthPage() {
  const [params, setParams] = useSearchParams();
  const workspaces = usePagedList<GrowthWorkspace>("/workspaces", "id");
  const selectedId = params.get("workspace");
  const selected = useGrowthResource<GrowthWorkspace>(
    selectedId && workspaces.data && !workspaces.data.some((w) => String(w.id) === selectedId)
      ? `/workspaces/${encodeURIComponent(selectedId)}`
      : null,
  );
  const tab = tabs.some((t) => t.id === params.get("tab")) ? params.get("tab")! : "assessments";
  const workspace = selectedId
    ? workspaces.data?.find((w) => String(w.id) === selectedId) || selected.data
    : workspaces.data?.[0];
  const needsWorkspace = ["planner", "interview", "contacts"].includes(tab);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">Growth tools</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Choose what you want to work on next.
          </p>
        </div>
        <Link to="/career" className={`${growthSecondary} shrink-0 self-start`}>
          Career hub
        </Link>
      </header>

      <nav aria-label="Career Growth sections" className="mb-6 flex flex-wrap gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <Link
            key={id}
            to={`?tab=${id}${workspace ? `&workspace=${workspace.id}` : ""}`}
            aria-current={tab === id ? "page" : undefined}
            className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              tab === id
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card text-foreground hover:bg-accent"
            }`}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>

      {needsWorkspace && (
        <div className="mb-6 rounded-2xl border border-border bg-card p-4 sm:p-5">
          <label className="block max-w-xl text-sm font-medium text-foreground">
            Target-job workspace
            <select
              className={growthField}
              value={workspace?.id || ""}
              onChange={(e) => setParams({ tab, workspace: e.target.value })}
            >
              <option value="" disabled>
                Select a target job
              </option>
              {workspaces.data?.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.title}
                  {w.company ? ` · ${w.company}` : ""}
                </option>
              ))}
              {selected.data && !workspaces.data?.some((w) => w.id === selected.data!.id) && (
                <option value={selected.data.id}>{selected.data.title}</option>
              )}
            </select>
          </label>
          <ResourceFeedback resource={workspaces} />
          <ResourceFeedback resource={selected} />
          {workspaces.hasMore && (
            <button
              type="button"
              disabled={workspaces.loading}
              onClick={workspaces.loadMore}
              className={`${growthSecondary} mt-3`}
            >
              Load more target jobs
            </button>
          )}
          {selected.data && !workspaces.data?.some((w) => w.id === selected.data!.id) && (
            <p className="mt-2 text-xs text-muted-foreground">Opened the target job from your link.</p>
          )}
          {workspaces.data && !workspaces.data.length && (
            <Link to="/upload" className={`${growthSecondary} mt-3`}>
              Create a target job
            </Link>
          )}
        </div>
      )}

      {tab === "assessments" && <SkillAssessmentsPanel />}
      {tab === "planner" && <GrowthPlannerPanel key={workspace?.id} workspace={workspace} />}
      {tab === "jobs" && <GrowthJobsPanel onSaved={workspaces.reload} />}
      {tab === "interview" && <GrowthInterviewPanel key={workspace?.id} workspace={workspace} />}
      {tab === "passport" && <GrowthPassportPanel />}
      {tab === "contacts" && <GrowthContactsPanel key={workspace?.id} workspace={workspace} />}
    </main>
  );
}
