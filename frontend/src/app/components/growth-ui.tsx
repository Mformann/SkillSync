import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Check, Loader2 } from "lucide-react";
import axios from "axios";
import { api } from "../../lib/api";
import { growthError } from "../../lib/growth";

export const growthField =
  "mt-1.5 min-h-11 w-full rounded-lg border border-border bg-input-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20";
export const growthButton =
  "button-press inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";
export const growthSecondary =
  "button-press inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

export function useGrowthResource<T>(url: string | null) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(url));
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    setData(undefined);
    setError("");
    setLoading(Boolean(url));
    if (!url) return () => controller.abort();
    api
      .get<T>(url, { signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setData(response.data);
      })
      .catch((err) => {
        if (!controller.signal.aborted && !axios.isCancel(err)) setError(growthError(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [url, version]);
  return { data, error, loading, reload, setData };
}

export function useGrowthAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
    } catch (err) {
      setError(growthError(err));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, message, setMessage, run };
}

export function GrowthCard({
  title,
  description,
  variant = "primary",
  children,
}: {
  title: string;
  description?: string;
  variant?: "primary" | "muted";
  children: ReactNode;
}) {
  const surface = variant === "muted" ? "bg-muted" : "border border-border bg-card";
  return (
    <section className={`min-w-0 rounded-2xl p-5 sm:p-6 ${surface}`}>
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      {description && <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted-foreground">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function GrowthFeedback({ busy, error, message }: { busy?: boolean; error?: string; message?: string }) {
  return (
    <>
      {busy && (
        <p role="status" className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Working…
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mt-4 flex items-start gap-2 rounded-lg bg-muted p-3 text-sm text-foreground">
          <Check aria-hidden="true" className="confirmation-check mt-0.5 size-4 shrink-0" />
          <span>{message}</span>
        </p>
      )}
    </>
  );
}

export function ResourceFeedback({ resource }: { resource: { loading: boolean; error: string; reload: () => void } }) {
  return (
    <>
      <GrowthFeedback busy={resource.loading} error={resource.error} />
      {resource.error && (
        <button type="button" className={`${growthSecondary} mt-3`} onClick={resource.reload}>
          Try again
        </button>
      )}
    </>
  );
}
