import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";

type Achievement = {
  id: number;
  title: string;
  statement: string;
  skills: string[];
  source_note: string;
  source_url: string | null;
  verification_status: string;
};

type Vault = {
  full_name: string | null;
  headline: string | null;
  location: string | null;
  email: string | null;
  phone: string | null;
  links: string[];
  role_preferences: string[];
  achievements: Achievement[];
};

const field =
  "mt-1.5 min-h-11 w-full rounded-lg border border-border bg-input-background px-3.5 text-sm text-foreground focus:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20";

export function CareerVaultPage() {
  const [vault, setVault] = useState<Vault | null>(null);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");

  const load = () => api.get<Vault>("/product/vault").then((response) => setVault(response.data));
  useEffect(() => {
    void load();
  }, []);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy("profile");
    const response = await api.put<Vault>("/product/vault", {
      full_name: data.get("full_name") || null,
      headline: data.get("headline") || null,
      location: data.get("location") || null,
      email: data.get("email") || null,
      phone: data.get("phone") || null,
      links: String(data.get("links") || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
      role_preferences: String(data.get("roles") || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    });
    setVault(response.data);
    setMessage("Career profile saved.");
    setBusy("");
  };

  const addAchievement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy("achievement");
    const response = await api.post<Vault>("/product/vault/achievements", {
      title: data.get("title"),
      statement: data.get("statement"),
      skills: String(data.get("skills") || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
      source_note: data.get("source_note"),
      source_url: data.get("source_url") || null,
    });
    setVault(response.data);
    form.reset();
    setMessage("Achievement added as user-attested evidence.");
    setBusy("");
  };

  const remove = async (id: number) => {
    await api.delete(`/product/vault/achievements/${id}`);
    await load();
  };

  if (!vault) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center" role="status">
        <Loader2 className="size-7 animate-spin text-foreground" />
        <span className="sr-only">Loading Evidence Vault</span>
      </main>
    );
  }

  const filteredAchievements = vault.achievements.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.statement.toLowerCase().includes(q) ||
      item.source_note.toLowerCase().includes(q) ||
      item.skills.some((s) => s.toLowerCase().includes(q))
    );
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/career"
        className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Career hub
      </Link>

      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">Evidence vault</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Reusable achievements with clear source notes, owned by you.
          </p>
        </div>
        <div className="w-full sm:w-64">
          <label className="sr-only" htmlFor="vault-search">
            Search evidence
          </label>
          <input
            id="vault-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search evidence…"
            className="min-h-10 w-full rounded-lg border border-border bg-card px-3.5 text-sm placeholder:text-muted-foreground focus:border-foreground focus-visible:outline-none"
          />
        </div>
      </header>

      {message && (
        <p aria-live="polite" className="mb-5 rounded-xl bg-muted px-4 py-3 text-sm text-foreground">
          {message}
        </p>
      )}

      {/* Achievement Bank matching Evidence vault.pdf */}
      <section className="mb-6 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-foreground">Your achievements</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Facts you can reuse across target jobs.</p>
          </div>
          <Link to="/career/growth?tab=assessments" className="text-xs font-medium text-foreground underline underline-offset-4">
            Open knowledge checks
          </Link>
        </div>

        {filteredAchievements.length ? (
          <div className="mt-4 divide-y divide-border">
            {filteredAchievements.map((item) => (
              <article key={item.id} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
                    <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                      {item.verification_status === "self_reported"
                        ? "User-attested"
                        : item.verification_status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{item.statement}</p>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {item.source_note}
                    {item.skills.length > 0 && ` · ${item.skills.join(", ")}`}
                  </p>
                </div>
                <button
                  onClick={() => remove(item.id)}
                  aria-label={`Delete ${item.title}`}
                  className="button-press flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">No achievements saved yet.</p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveProfile} className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-base font-semibold text-foreground">Career profile</h2>
          <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Full name
              <input name="full_name" className={field} defaultValue={vault.full_name || ""} />
            </label>
            <label className="text-sm font-medium">
              Email
              <input name="email" type="email" className={field} defaultValue={vault.email || ""} />
            </label>
            <label className="text-sm font-medium">
              Phone
              <input name="phone" type="tel" className={field} defaultValue={vault.phone || ""} />
            </label>
            <label className="text-sm font-medium">
              Location
              <input name="location" className={field} defaultValue={vault.location || ""} />
            </label>
          </div>
          <label className="mt-3.5 block text-sm font-medium">
            Professional headline
            <input name="headline" className={field} defaultValue={vault.headline || ""} />
          </label>
          <label className="mt-3.5 block text-sm font-medium">
            Links <span className="font-normal text-muted-foreground">(comma separated)</span>
            <input name="links" className={field} defaultValue={vault.links.join(", ")} />
          </label>
          <label className="mt-3.5 block text-sm font-medium">
            Target roles <span className="font-normal text-muted-foreground">(comma separated)</span>
            <input name="roles" className={field} defaultValue={vault.role_preferences.join(", ")} />
          </label>
          <button
            disabled={busy === "profile"}
            className="button-press mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {busy === "profile" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save profile
          </button>
        </form>

        <form onSubmit={addAchievement} className="rounded-2xl bg-muted p-5 sm:p-6">
          <h2 className="text-base font-semibold text-foreground">Add achievement</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Every entry needs a source note so later claims remain traceable.
          </p>
          <label className="mt-4 block text-sm font-medium">
            Title
            <input required minLength={2} name="title" className={field} />
          </label>
          <label className="mt-3.5 block text-sm font-medium">
            Factual achievement statement
            <textarea required minLength={10} name="statement" className={`${field} min-h-24 py-2.5`} />
          </label>
          <label className="mt-3.5 block text-sm font-medium">
            Skills
            <input name="skills" className={field} placeholder="React, accessibility, testing" />
          </label>
          <label className="mt-3.5 block text-sm font-medium">
            Where can you verify this?
            <input
              required
              minLength={3}
              name="source_note"
              className={field}
              placeholder="React component library · Project notes"
            />
          </label>
          <label className="mt-3.5 block text-sm font-medium">
            Optional source URL
            <input type="url" name="source_url" className={field} />
          </label>
          <button
            disabled={busy === "achievement"}
            className="button-press mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            <Plus className="size-4" /> Add evidence
          </button>
        </form>
      </div>
    </main>
  );
}
