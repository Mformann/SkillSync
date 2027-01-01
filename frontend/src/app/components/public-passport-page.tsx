import axios from "axios";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { api, API_BASE_URL } from "../../lib/api";
import { externalUrl, growthError } from "../../lib/growth";
import { BetaEligibility } from "./beta-eligibility";
import { hasBetaDeclaration } from "../../lib/beta-eligibility";
import { useAuth } from "../auth-provider";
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

type Review = {
  evidence_id: number;
  reviewer_name: string;
  relationship: string;
  clarity: number;
  relevance: number;
  reproducibility: number;
  comments: string;
  status: string;
};

type Passport = {
  name: string | null;
  headline: string | null;
  disclaimer: string;
  expires_at: string;
  evidence: { id: number; title: string; description: string; skills: string[]; url: string | null }[];
  assessments: { skill: string; score: number; assessed_at: string; scope: string }[];
  reviews: Review[];
};

export function PublicPassportPage() {
  const { token } = useParams();
  const { session } = useAuth();
  const location = useLocation();
  const [data, setData] = useState<Passport | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const [evidenceId, setEvidenceId] = useState("");
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [comments, setComments] = useState("");
  const [ratings, setRatings] = useState({ clarity: 3, relevance: 3, reproducibility: 3 });
  const [reviewed, setReviewed] = useState(false);
  const action = useGrowthAction();
  const eligible = session && hasBetaDeclaration(session);
  const access = useGrowthResource<{ can_publish: boolean }>(
    eligible && data?.evidence.length ? "/growth/passport/access" : null,
  );

  useEffect(() => {
    const metas = ["robots", "referrer"].map((metaName) => {
      const node = document.createElement("meta");
      node.name = metaName;
      node.content = metaName === "robots" ? "noindex, nofollow" : "no-referrer";
      document.head.appendChild(node);
      return node;
    });
    return () => metas.forEach((node) => node.remove());
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setData(null);
    axios
      .get<Passport>(`${API_BASE_URL}/growth/public/passport/${encodeURIComponent(token || "")}`, {
        signal: controller.signal,
        timeout: 15000,
      })
      .then((response) => {
        if (!controller.signal.aborted) setData(response.data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(growthError(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, version]);

  const submitReview = (event: FormEvent) => {
    event.preventDefault();
    void action.run(async () => {
      await api.post(`/growth/public/passport/${encodeURIComponent(token || "")}/reviews`, {
        evidence_id: Number(evidenceId),
        reviewer_name: name,
        relationship,
        ...ratings,
        comments,
        reviewed_evidence: reviewed,
      });
      setVersion((v) => v + 1);
      action.setMessage(
        "Your account-based review was saved. Your name, relationship, ratings, and comments are visible to anyone with this link.",
      );
    });
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <header className="mb-6">
        <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">
          {data?.name || "Skills Passport"}
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Skills passport · Published snapshot
          {data ? ` · Expires ${new Date(data.expires_at).toLocaleDateString()}` : ""}
        </p>
      </header>

      <GrowthFeedback busy={loading} error={error} />
      {error && (
        <button
          type="button"
          className={`${growthSecondary} mt-3`}
          onClick={() => setVersion((v) => v + 1)}
        >
          Try again
        </button>
      )}

      {data && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-foreground">{data.headline || "Selected snapshot"}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Shared by {data.name || "Owner"} · This snapshot contains only the evidence selected by its owner.
            </p>

            <div className="mt-4 divide-y divide-border">
              {data.evidence.map((e) => (
                <article key={e.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">{e.title}</h3>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{e.description}</p>
                      {e.skills.length > 0 && (
                        <p className="mt-1 text-xs text-muted-foreground">{e.skills.join(", ")}</p>
                      )}
                      {externalUrl(e.url) && (
                        <a
                          href={externalUrl(e.url)}
                          className={`${growthSecondary} mt-3`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View supporting evidence
                        </a>
                      )}
                    </div>
                    <span className="shrink-0 rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
                      User-attested
                    </span>
                  </div>

                  {data.reviews.filter((r) => r.evidence_id === e.id).length > 0 && (
                    <div className="mt-3 space-y-2">
                      {data.reviews
                        .filter((r) => r.evidence_id === e.id)
                        .map((review, index) => (
                          <div key={index} className="rounded-xl bg-muted p-4">
                            <p className="text-sm font-medium text-foreground">
                              {review.reviewer_name} · {review.relationship}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Account-based review · Identity/expertise not verified
                            </p>
                            <p className="mt-1.5 text-xs text-foreground">
                              Clarity {review.clarity}/5 · Relevance {review.relevance}/5 · Reproducibility{" "}
                              {review.reproducibility}/5
                            </p>
                            <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{review.comments}</p>
                          </div>
                        ))}
                    </div>
                  )}
                </article>
              ))}

              {data.assessments.map((assessment, index) => (
                <article key={`assessment-${index}`} className="flex items-start justify-between gap-3 py-4 first:pt-0 last:pb-0">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{assessment.skill}</h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {assessment.score}% · Knowledge check · {assessment.scope} ·{" "}
                      {new Date(assessment.assessed_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
                    Assessment
                  </span>
                </article>
              ))}

              {!data.evidence.length && !data.assessments.length && (
                <p className="py-3 text-sm text-muted-foreground">No items were selected for this snapshot.</p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-foreground">About this passport</h2>
            <p className="mt-1 text-xs text-muted-foreground">{data.disclaimer}</p>
            <div className="mt-4 divide-y divide-border text-sm">
              <div className="py-2.5 first:pt-0">
                <p className="font-medium text-foreground">Published by</p>
                <p className="text-xs text-muted-foreground">{data.name || "Owner"}</p>
              </div>
              <div className="py-2.5">
                <p className="font-medium text-foreground">Link expires</p>
                <p className="text-xs text-muted-foreground">{new Date(data.expires_at).toLocaleDateString()}</p>
              </div>
              <div className="py-2.5 last:pb-0">
                <p className="font-medium text-foreground">Privacy</p>
                <p className="text-xs text-muted-foreground">Only selected identity fields and evidence are shown</p>
              </div>
            </div>
          </section>

          {!!data.evidence.length && (
            <GrowthCard
              title="Review published evidence"
              description="Only invited testers can publish reviews during beta. You cannot review your own work."
            >
              <ResourceFeedback resource={access} />
              {!session && (
                <Link to="/login" state={{ from: location.pathname + location.search }} className={growthSecondary}>
                  Sign in with an invited account
                </Link>
              )}
              {session && !eligible && <BetaEligibility />}
              {eligible && access.data && !access.data.can_publish && (
                <p className="text-sm text-muted-foreground">This account has view-only access.</p>
              )}
              {eligible && access.data?.can_publish && (
                <form onSubmit={submitReview} className="space-y-4">
                  <label className="block text-sm font-medium">
                    Evidence reviewed
                    <select
                      required
                      className={growthField}
                      value={evidenceId}
                      onChange={(e) => setEvidenceId(e.target.value)}
                    >
                      <option value="">Select published evidence</option>
                      {data.evidence.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-medium">
                      Your public display name
                      <input
                        required
                        minLength={2}
                        maxLength={160}
                        className={growthField}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </label>
                    <label className="text-sm font-medium">
                      Your relationship to the candidate
                      <input
                        required
                        minLength={2}
                        maxLength={160}
                        className={growthField}
                        value={relationship}
                        onChange={(e) => setRelationship(e.target.value)}
                        placeholder="Former teammate, mentor, no prior relationship…"
                      />
                    </label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    {(["clarity", "relevance", "reproducibility"] as const).map((rating) => (
                      <label key={rating} className="text-sm font-medium capitalize">
                        {rating}
                        <select
                          className={growthField}
                          value={ratings[rating]}
                          onChange={(e) => setRatings((r) => ({ ...r, [rating]: Number(e.target.value) }))}
                        >
                          {[1, 2, 3, 4, 5].map((value) => (
                            <option key={value} value={value}>
                              {value}/5
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                  <label className="block text-sm font-medium">
                    Public review comments
                    <textarea
                      required
                      minLength={20}
                      maxLength={2000}
                      className={`${growthField} min-h-28`}
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                    />
                  </label>
                  <label className="flex min-h-11 items-start gap-3 text-sm">
                    <input
                      required
                      type="checkbox"
                      className="mt-1 size-4 accent-foreground"
                      checked={reviewed}
                      onChange={(e) => setReviewed(e.target.checked)}
                    />
                    <span>
                      I reviewed this evidence and agree that my review details will be published to anyone with the link.
                    </span>
                  </label>
                  <button className={growthButton} disabled={action.busy || !reviewed || !evidenceId}>
                    Publish account-based review
                  </button>
                </form>
              )}
              <GrowthFeedback {...action} />
            </GrowthCard>
          )}
        </div>
      )}
    </main>
  );
}
