import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import {
  GrowthCard,
  GrowthFeedback,
  ResourceFeedback,
  growthButton,
  growthField,
  growthSecondary,
  useGrowthAction,
  useGrowthResource,
} from "./growth-ui";
import type { SkillAttempt } from "./skill-assessments-panel";

type Evidence = {
  id: number;
  title: string;
  description: string;
  skills: string[];
  url: string | null;
  verification_status: string;
};

type Share = {
  id: number;
  expires_at: string;
  revoked: boolean;
  created_at: string;
  snapshot: { evidence: Evidence[]; assessments: { skill: string; score: number }[] };
};

export function GrowthPassportPanel() {
  const access = useGrowthResource<{ can_publish: boolean }>("/growth/passport/access");
  const options = useGrowthResource<{ evidence: Evidence[]; assessments: SkillAttempt[] }>(
    access.data?.can_publish ? "/growth/passport/options" : null,
  );
  const shares = useGrowthResource<Share[]>("/growth/passport/shares");
  const action = useGrowthAction();
  const [evidenceIds, setEvidenceIds] = useState<number[]>([]);
  const [assessmentIds, setAssessmentIds] = useState<number[]>([]);
  const [days, setDays] = useState(7);
  const [consent, setConsent] = useState(false);
  const [link, setLink] = useState("");

  const toggle = (ids: number[], id: number) =>
    ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id];

  const create = (event: FormEvent) => {
    event.preventDefault();
    void action.run(async () => {
      const response = await api.post<{ path: string }>("/growth/passport/shares", {
        evidence_ids: evidenceIds,
        assessment_ids: assessmentIds,
        expires_in_days: days,
        sharing_consent: consent,
      });
      setLink(`${window.location.origin}${response.data.path}`);
      shares.reload();
      action.setMessage(
        "Passport link created. Copy it now; the secret link is not stored in recoverable form. You can revoke it below.",
      );
    });
  };

  const selectedEvidence = options.data?.evidence.filter((e) => evidenceIds.includes(e.id)) || [];
  const selectedAssessments = options.data?.assessments.filter((a) => assessmentIds.includes(a.id)) || [];

  return (
    <div className="space-y-6">
      <ResourceFeedback resource={access} />
      {access.data && !access.data.can_publish && (
        <GrowthCard
          title="Skills Passport pilot"
          description="Only invited testers can create public links or post reviews during beta. You can still keep projects private, take skill checks and revoke existing links."
        >
          <div className="flex flex-wrap gap-3">
            <Link className={growthSecondary} to="/career">Manage project evidence</Link>
            <Link className={growthSecondary} to="/career/growth?tab=assessments">Take a skill check</Link>
          </div>
        </GrowthCard>
      )}
      {access.data?.can_publish && <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <GrowthCard
          title="Sharing settings"
          description="Choose exactly what to share. The published snapshot includes your Career Vault name and headline, selected project descriptions/links, and selected assessment scores—not your email, phone, private contact notes, raw resume, or interview answers."
        >
          <ResourceFeedback resource={options} />
          {options.data && (
            <form onSubmit={create} className="space-y-5">
              <fieldset>
                <legend className="text-sm font-medium text-foreground">Project evidence · self-reported</legend>
                <div className="mt-2.5 space-y-2">
                  {options.data.evidence.map((evidence) => (
                    <label
                      key={evidence.id}
                      className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border p-3.5 hover:bg-muted/40"
                    >
                      <input
                        className="mt-1 size-4 accent-foreground"
                        type="checkbox"
                        checked={evidenceIds.includes(evidence.id)}
                        onChange={() => setEvidenceIds((ids) => toggle(ids, evidence.id))}
                      />
                      <span>
                        <span className="block text-sm font-medium text-foreground">{evidence.title}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {evidence.skills.join(", ")} · User-attested
                        </span>
                        <span className="mt-1.5 block text-xs text-muted-foreground">{evidence.description}</span>
                      </span>
                    </label>
                  ))}
                  {!options.data.evidence.length && (
                    <p className="text-sm text-muted-foreground">Add project evidence in Career Hub before sharing it.</p>
                  )}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-sm font-medium text-foreground">Knowledge checks · unproctored</legend>
                <div className="mt-2.5 space-y-2">
                  {options.data.assessments.map((attempt) => (
                    <label
                      key={attempt.id}
                      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-border p-3.5 text-sm hover:bg-muted/40"
                    >
                      <input
                        className="size-4 accent-foreground"
                        type="checkbox"
                        checked={assessmentIds.includes(attempt.id)}
                        onChange={() => setAssessmentIds((ids) => toggle(ids, attempt.id))}
                      />
                      <span>
                        {attempt.skill} · {attempt.score}% ·{" "}
                        {new Date(attempt.submitted_at || attempt.created_at).toLocaleDateString()} · Unproctored
                      </span>
                    </label>
                  ))}
                  {!options.data.assessments.length && (
                    <p className="text-sm text-muted-foreground">Complete a knowledge check to include its result.</p>
                  )}
                </div>
              </fieldset>

              <label className="block max-w-xs text-sm font-medium text-foreground">
                Link expiry
                <select className={growthField} value={days} onChange={(e) => setDays(Number(e.target.value))}>
                  {[1, 7, 14, 30].map((day) => (
                    <option key={day} value={day}>
                      {day} {day === 1 ? "day" : "days"}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex min-h-11 items-start gap-3 text-xs leading-relaxed text-muted-foreground">
                <input
                  className="mt-0.5 size-4 accent-foreground"
                  required
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                <span>
                  I agree to share this selected snapshot with anyone who has the link. You can revoke the link later.
                  Existing copies may persist.
                </span>
              </label>

              <button
                className={growthButton}
                disabled={action.busy || !consent || (!evidenceIds.length && !assessmentIds.length)}
              >
                Create sharing link
              </button>
            </form>
          )}

          {link && (
            <div className="mt-5 rounded-xl bg-muted p-4">
              <label className="block text-sm font-medium text-foreground">
                Your sharing link
                <input readOnly className={growthField} value={link} onFocus={(e) => e.target.select()} />
              </label>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <a href={link} target="_blank" rel="noopener noreferrer" className={growthSecondary}>
                  Preview passport
                </a>
                <button
                  type="button"
                  className={growthSecondary}
                  onClick={() =>
                    void action.run(async () => {
                      await navigator.clipboard.writeText(link);
                      action.setMessage("Link copied. Share it only with people you choose.");
                    })
                  }
                >
                  Copy link
                </button>
              </div>
              <p className="mt-2.5 text-xs text-muted-foreground">
                If copying is unavailable, select the link above and copy it manually.
              </p>
            </div>
          )}
        </GrowthCard>

        {/* Live Snapshot Preview Card */}
        <GrowthCard
          variant="muted"
          title="Public snapshot preview"
          description="Preview exactly what a recipient will see before you share it."
        >
          <div className="divide-y divide-border">
            {selectedEvidence.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 py-3 first:pt-0">
                <div>
                  <p className="text-sm font-medium text-foreground">{item.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
                </div>
                <span className="shrink-0 rounded bg-card px-2 py-0.5 text-xs font-medium text-foreground">
                  User-attested
                </span>
              </div>
            ))}
            {selectedAssessments.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 py-3 first:pt-0">
                <div>
                  <p className="text-sm font-medium text-foreground">{item.skill}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.score}% · Unproctored knowledge check</p>
                </div>
                <span className="shrink-0 rounded bg-card px-2 py-0.5 text-xs font-medium text-foreground">
                  Included
                </span>
              </div>
            ))}
            {!selectedEvidence.length && !selectedAssessments.length && (
              <p className="py-3 text-xs text-muted-foreground">
                Select evidence or knowledge checks on the left to preview your snapshot.
              </p>
            )}
          </div>
        </GrowthCard>
      </div>}

      <GrowthFeedback {...action} />
      {(access.data?.can_publish || shares.loading || shares.error || !!shares.data?.length) && <GrowthCard
        title="Manage shared snapshots"
        description="Links expire automatically. Revoking a link also removes public access to its reviews."
      >
        <ResourceFeedback resource={shares} />
        <div className="space-y-3">
          {shares.data?.map((share) => (
            <article
              key={share.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-border p-4 sm:flex-row"
            >
              <div>
                <p className="text-sm font-medium text-foreground">
                  Passport #{share.id} ·{" "}
                  {share.revoked ? "Revoked" : new Date(share.expires_at) <= new Date() ? "Expired" : "Active"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {share.snapshot.evidence.length} {share.snapshot.evidence.length === 1 ? "project" : "projects"} ·{" "}
                  {share.snapshot.assessments.length} {share.snapshot.assessments.length === 1 ? "check" : "checks"} ·{" "}
                  {new Date(share.expires_at) <= new Date() ? "Expired" : "Expires"}{" "}
                  {new Date(share.expires_at).toLocaleDateString()}
                </p>
              </div>
              <button
                type="button"
                className={`${growthSecondary} shrink-0 self-start text-destructive`}
                disabled={action.busy || share.revoked}
                onClick={() => {
                  if (window.confirm("Revoke this passport link? Anyone using it will lose access.")) {
                    void action.run(async () => {
                      await api.delete(`/growth/passport/shares/${share.id}`);
                      setLink("");
                      shares.reload();
                      action.setMessage("Sharing link revoked. Previously copied information cannot be recalled.");
                    });
                  }
                }}
              >
                Revoke link
              </button>
            </article>
          ))}
          {shares.data && !shares.data.length && (
            <p className="text-sm text-muted-foreground">
              No sharing links yet. Your evidence remains private until you create one.
            </p>
          )}
        </div>
      </GrowthCard>}
    </div>
  );
}
