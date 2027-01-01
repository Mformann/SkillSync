import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { formatAllowanceTime } from "./ai-allowance";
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
import type { GrowthWorkspace } from "./growth-planner-panel";

type Question = { id: string; question: string; requirement: string; parent_id?: string };
type PracticeAllowance = { limit: number; remaining: number; resets_at: string };
type Feedback = {
  mode: string;
  overall: number | null;
  feedback: string[];
  follow_up: string;
  relevance?: number;
  reasoning?: number;
  evidence?: number;
};
type Session = {
  id: number;
  questions: Question[];
  answers: Record<string, string>;
  scores: Record<string, Feedback>;
};

export function GrowthInterviewPanel({ workspace }: { workspace?: GrowthWorkspace }) {
  const resource = useGrowthResource<{ sessions: Session[] }>(workspace ? `/career/workspaces/${workspace.id}` : null);
  const allowance = useGrowthResource<PracticeAllowance>(workspace ? "/growth/interviews/allowance" : null);
  const exhausted = allowance.data?.remaining === 0;
  const action = useGrowthAction();
  const [active, setActive] = useState<Session | null>(null);
  const [questionId, setQuestionId] = useState("");
  const [answer, setAnswer] = useState("");
  const [consent, setConsent] = useState(false);
  const [latestFeedback, setLatestFeedback] = useState<Feedback | null>(null);

  const questions = active?.questions.filter((q) => !(q.id in active.answers)) || [];
  const question = questions.find((q) => q.id === questionId) || questions[0];

  const start = () =>
    action.run(async () => {
      const response = await api.post<Session>(`/career/workspaces/${workspace?.id}/interview-sessions`);
      setActive(response.data);
      setQuestionId(response.data.questions[0]?.id || "");
      setAnswer("");
      setLatestFeedback(null);
      resource.reload();
    });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void action.run(async () => {
      if (!question || !active) return;
      const response = await api.post<{ feedback: Feedback; follow_up: Question; allowance: PracticeAllowance }>(
        `/growth/interviews/${active.id}/turn`,
        { question_id: question.id, answer, ai_consent: consent },
      );
      const { feedback, follow_up } = response.data;
      allowance.setData(response.data.allowance);
      setLatestFeedback(feedback);
      setActive({
        ...active,
        questions: [...active.questions, follow_up],
        answers: { ...active.answers, [question.id]: answer },
        scores: { ...active.scores, [question.id]: feedback },
      });
      setQuestionId(follow_up.id);
      setAnswer("");
      resource.reload();
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <GrowthCard
        title="Practice conversation"
        description="Guided practice can continue without a semantic score. Answer a job-grounded question, then respond to a contextual follow-up."
      >
        {!workspace?.latest_analysis_id && (
          <p className="mb-4 text-sm text-muted-foreground">Complete a target-job analysis before starting practice.</p>
        )}
        <button
          type="button"
          className={growthButton}
          disabled={action.busy || !workspace?.latest_analysis_id || allowance.loading || exhausted}
          onClick={start}
        >
          Start new practice session
        </button>
        {allowance.data && (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground" role="status">
            <span className="font-medium tabular-nums text-foreground">
              {allowance.data.remaining} of {allowance.data.limit} answers left today.
            </span>{" "}
            Guided practice and AI coaching share this limit across all jobs. Resets on {formatAllowanceTime(allowance.data.resets_at)}.
          </p>
        )}
        {allowance.error && <p role="status" className="mt-3 text-xs text-muted-foreground">We couldn’t check today’s practice limit.</p>}
        {(exhausted || allowance.error) && (
          <button type="button" className={`${growthSecondary} mt-3`} onClick={allowance.reload}>Check availability</button>
        )}
        <GrowthFeedback {...action} />

        {active && question && (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm font-medium">
              Question
              <select
                className={growthField}
                value={question.id}
                onChange={(e) => {
                  setQuestionId(e.target.value);
                  setAnswer("");
                }}
              >
                {questions.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.parent_id ? "Follow-up: " : ""}
                    {q.question}
                  </option>
                ))}
              </select>
            </label>

            <p className="rounded-xl bg-muted p-4 text-sm leading-relaxed text-foreground">{question.question}</p>

            <label className="block text-sm font-medium">
              Your answer
              <textarea
                required
                minLength={20}
                maxLength={8000}
                placeholder="Type your answer here…"
                className={`${growthField} min-h-40 py-2.5`}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
              />
            </label>

            <button className={growthButton} disabled={action.busy || allowance.loading || exhausted || answer.trim().length < 20}>
              Save answer and get follow-up
            </button>
          </form>
        )}

        {latestFeedback && (
          <div className="mt-6 rounded-xl bg-muted p-5">
            <h3 className="text-sm font-semibold text-foreground">
              {latestFeedback.mode === "ai_coaching"
                ? `AI coaching estimate: ${latestFeedback.overall}%`
                : "Guided practice · no semantic score"}
            </h3>
            {latestFeedback.relevance != null && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Relevance {latestFeedback.relevance}% · Reasoning {latestFeedback.reasoning}% · Evidence{" "}
                {latestFeedback.evidence}%
              </p>
            )}
            <ul className="mt-3 space-y-1.5 text-sm text-foreground">
              {latestFeedback.feedback.map((message, i) => (
                <li key={i}>{message}</li>
              ))}
            </ul>
          </div>
        )}

        {active && active.questions.some((q) => q.id in active.answers) && (
          <div className="mt-6 space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Saved conversation</h3>
            {active.questions
              .filter((q) => q.id in active.answers)
              .map((q) => (
                <details key={q.id} className="rounded-xl border border-border p-4">
                  <summary className="cursor-pointer text-sm font-medium text-foreground">{q.question}</summary>
                  <p className="mt-2.5 whitespace-pre-wrap text-sm text-muted-foreground">{active.answers[q.id]}</p>
                  {active.scores[q.id]?.feedback.map((f, i) => (
                    <p key={i} className="mt-2 text-xs text-muted-foreground">
                      {f}
                    </p>
                  ))}
                </details>
              ))}
          </div>
        )}
      </GrowthCard>

      <div className="space-y-6">
        <GrowthCard
          variant="muted"
          title="Coaching settings"
          description="You control when external coaching is used."
        >
          <div className="divide-y divide-border text-sm">
            <label className="flex cursor-pointer items-start justify-between gap-3 py-3 first:pt-0">
              <span>
                <span className="block font-medium text-foreground">AI coaching · {consent ? "On" : "Off"}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Send this answer, the question and the role to Groq. Follow-ups use a general prompt to keep earlier answers private.
                </span>
              </span>
              <input
                className="mt-1 size-4 shrink-0 accent-foreground"
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
            </label>
            <div className="flex items-start justify-between gap-3 py-3">
              <div>
                <p className="font-medium text-foreground">Guided feedback</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {exhausted ? "Review saved answers until your daily limit resets." : "Continue practising without a semantic score."}
                </p>
              </div>
              <span className="rounded bg-card px-2 py-0.5 text-xs font-medium text-foreground">{exhausted ? "Paused" : "Available"}</span>
            </div>
            <div className="flex items-start justify-between gap-3 py-3 last:pb-0">
              <div>
                <p className="font-medium text-foreground">Session notes</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Saved privately to this target job.</p>
              </div>
              <span className="rounded bg-card px-2 py-0.5 text-xs font-medium text-foreground">Private</span>
            </div>
          </div>
        </GrowthCard>

        <GrowthCard title="Resume previous practice">
          <ResourceFeedback resource={resource} />
          <div className="space-y-3">
            {resource.data?.sessions.map((session) => (
              <div key={session.id} className="rounded-xl border border-border p-4">
                <p className="text-sm font-medium text-foreground">
                  Session #{session.id} · {Object.keys(session.answers).length} answers saved
                </p>
                <button
                  type="button"
                  className={`${growthSecondary} mt-3`}
                  disabled={action.busy}
                  onClick={() => {
                    setActive(session);
                    setQuestionId(session.questions.find((q) => !(q.id in session.answers))?.id || "");
                    setAnswer("");
                    setLatestFeedback(null);
                  }}
                >
                  Resume conversation
                </button>
              </div>
            ))}
            {resource.data && !resource.data.sessions.length && (
              <p className="text-sm text-muted-foreground">Your saved sessions will appear here.</p>
            )}
          </div>
          <Link className={`${growthSecondary} mt-4`} to="/career">
            Back to Career Hub
          </Link>
        </GrowthCard>
      </div>
    </div>
  );
}
