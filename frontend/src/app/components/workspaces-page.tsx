import { ArrowRight, Building2, FileText, Loader2, MapPin, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { usePagedList } from "../../lib/paged-list";

type Workspace = {
  id: number;
  title: string;
  company: string | null;
  location: string | null;
  description: string;
  updated_at: string;
  resumes: { id: number; filename: string; size_bytes: number; created_at: string }[];
  latest_analysis_id: number | null;
  resume_count: number;
};

export function WorkspacesPage() {
  const list = usePagedList<Workspace>("/workspaces", "id");
  const { loading, error } = list;
  const workspaces = list.data || [];

  if (loading && !list.data) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center" role="status">
        <Loader2 className="size-7 animate-spin text-foreground" />
        <span className="sr-only">Loading target jobs</span>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">Target jobs</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Keep each opportunity, resume, and analysis together.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/upload"
            className="button-press inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="size-4" /> New target job
          </Link>
          <Link
            to="/career/growth?tab=jobs"
            className="button-press inline-flex min-h-10 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Import job link
          </Link>
        </div>
      </header>

      {error && (
        <div className="mb-6 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive" role="alert">
          {error}
          <button
            type="button"
            className="ml-3 min-h-9 rounded-lg border border-border bg-card px-3 text-foreground"
            onClick={list.hasMore ? list.loadMore : list.reload}
          >
            Try again
          </button>
        </div>
      )}

      {!error && workspaces.length === 0 && (
        <section className="rounded-2xl bg-muted p-10 text-center sm:p-14">
          <h2 className="text-lg font-semibold text-foreground">Create your first target job</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Add a job description and resume to create a focused workspace for that opportunity.
          </p>
          <Link
            to="/upload"
            className="button-press mt-5 inline-flex min-h-10 items-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground"
          >
            Get started
          </Link>
        </section>
      )}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {workspaces.map((workspace) => (
          <article key={workspace.id} className="flex flex-col rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-semibold text-foreground">{workspace.title}</h2>
              <span className="shrink-0 rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                {workspace.resume_count} {workspace.resume_count === 1 ? "resume" : "resumes"}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {workspace.company && (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="size-3.5" aria-hidden="true" /> {workspace.company}
                </span>
              )}
              {workspace.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5" aria-hidden="true" /> {workspace.location}
                </span>
              )}
            </div>

            <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
              {workspace.description}
            </p>

            {workspace.resumes[0] && (
              <p className="mt-4 flex items-center gap-2 truncate border-t border-border pt-3 text-xs text-muted-foreground">
                <FileText className="size-3.5 shrink-0 text-foreground" aria-hidden="true" />
                <span className="truncate">{workspace.resumes[0].filename}</span>
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {workspace.latest_analysis_id ? (
                <Link
                  to={`/analysis/${workspace.latest_analysis_id}`}
                  className="button-press inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                >
                  Open analysis <ArrowRight className="size-4" />
                </Link>
              ) : (
                <Link
                  to={`/upload?workspace=${workspace.id}`}
                  className="button-press inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Attach resume
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>

      {list.hasMore && (
        <button
          type="button"
          onClick={list.loadMore}
          disabled={loading}
          className="button-press mt-6 min-h-10 rounded-lg border border-border bg-card px-5 text-sm font-medium hover:bg-accent disabled:opacity-50"
        >
          {loading ? "Loading target jobs…" : "Load more target jobs"}
        </button>
      )}
      <p role="status" className="sr-only">
        {workspaces.length} target jobs loaded.
      </p>
    </main>
  );
}
