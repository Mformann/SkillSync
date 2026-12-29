import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Scale, ShieldCheck, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

export type LegalSection = {
  id: string;
  title: string;
  content: ReactNode;
};

type LegalPageProps = {
  kind: "privacy" | "terms";
  eyebrow: string;
  title: string;
  summary: string;
  effectiveDate: string;
  sections: LegalSection[];
};

const pageMeta: Record<
  LegalPageProps["kind"],
  {
    icon: LucideIcon;
    note: string;
    alternatePath: string;
    alternateLabel: string;
  }
> = {
  privacy: {
    icon: ShieldCheck,
    note: "A plain-language explanation of what SkillSync processes, why it is used, and the choices available to you.",
    alternatePath: "/terms",
    alternateLabel: "Read the terms & conditions",
  },
  terms: {
    icon: Scale,
    note: "The ground rules for using SkillSync, including important limits around AI-generated career guidance.",
    alternatePath: "/privacy-policy",
    alternateLabel: "Read the privacy policy",
  },
};

export function LegalPage({ kind, eyebrow, title, summary, effectiveDate, sections }: LegalPageProps) {
  const meta = pageMeta[kind];
  const Icon = meta.icon;

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-background text-foreground">
      <header className="border-b border-border bg-background">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <Link
            to="/"
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to SkillSync
          </Link>

          <div className="mt-6 grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-md bg-muted px-3 py-1.5 text-xs font-medium text-foreground">
                <Icon className="size-3.5" aria-hidden="true" />
                {eyebrow}
              </div>
              <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.03em] sm:text-4xl lg:text-5xl">
                {title}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">{summary}</p>
            </div>

            <aside className="rounded-2xl bg-muted p-5">
              <p className="text-sm font-medium text-foreground">{meta.note}</p>
              <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
                Effective {effectiveDate}
              </p>
            </aside>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14 lg:px-8 lg:py-12">
        <aside className="lg:sticky lg:top-20 lg:h-fit">
          <nav aria-label={`${title} table of contents`} className="rounded-2xl border border-border bg-card p-3.5">
            <h2 className="px-3 pb-2 text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              On this page
            </h2>
            <ol className="space-y-0.5">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span>{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <article className="min-w-0 max-w-3xl">
          <div className="rounded-2xl bg-muted p-5 text-sm leading-6 text-muted-foreground">
            SkillSync is operated by <strong className="font-semibold text-foreground">Akyra Studios</strong>, Gota, Ahmedabad-382481. For
            privacy questions, support, or concerns about these terms, contact{" "}
            <a
              href="mailto:mann@akyrastudios.com"
              className="font-medium text-foreground underline underline-offset-4"
            >
              mann@akyrastudios.com
            </a>
            .
          </div>

          <div className="mt-8 divide-y divide-border">
            {sections.map((section, index) => (
              <section
                key={section.id}
                id={section.id}
                aria-labelledby={`${section.id}-heading`}
                className="scroll-mt-24 py-8 first:pt-0"
              >
                <div className="flex items-start gap-4">
                  <span className="mt-1 inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-muted font-mono text-xs font-medium text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <h2 id={`${section.id}-heading`} className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                      {section.title}
                    </h2>
                    <div className="mt-3 space-y-3 text-sm leading-7 text-muted-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:ml-5 [&_ul]:list-disc [&_ul]:space-y-1.5">
                      {section.content}
                    </div>
                  </div>
                </div>
              </section>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-border bg-card p-6">
            <p className="text-xs font-medium text-muted-foreground">Keep reading</p>
            <h2 className="text-xl font-semibold text-foreground">Privacy and responsible use work together.</h2>
            <Link
              to={meta.alternatePath}
              className="button-press mt-1 inline-flex min-h-10 w-fit items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              {meta.alternateLabel}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </article>
      </div>
    </main>
  );
}
