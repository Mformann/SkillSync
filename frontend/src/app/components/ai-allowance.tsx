import { useGrowthResource } from "./growth-ui";

export type AiAllowance = {
  configured: boolean;
  limit: number;
  remaining: number;
  next_return_at: string | null;
};

export function formatAllowanceTime(value: string) {
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function AiAllowanceNotice({ allowance }: { allowance?: AiAllowance | null }) {
  if (!allowance) return null;
  return (
    <p role="status" className="mt-3 text-xs leading-relaxed text-muted-foreground">
      {!allowance.configured ? "External AI is unavailable. You can still run a local comparison." : (
        <>
          <span className="font-medium tabular-nums text-foreground">
            {allowance.remaining} of {allowance.limit} AI attempts left
          </span>. {allowance.next_return_at
            ? `One attempt renews on ${formatAllowanceTime(allowance.next_return_at)}.`
            : "Each attempt becomes available again after 24 hours."}
          {allowance.remaining === 0
            ? " New comparisons use local keywords until an attempt is available."
            : " Attempts count even if the AI service fails. Cached results are free."}
        </>
      )}
    </p>
  );
}

export function UploadAllowance() {
  const usage = useGrowthResource<AiAllowance>("/resume/ai-allowance");
  if (usage.error) {
    return <p className="mt-3 text-xs text-muted-foreground">We couldn’t check your remaining AI attempts. Local comparison is still available.</p>;
  }
  return <AiAllowanceNotice allowance={usage.data} />;
}
