import axios from "axios";
import { AlertCircle, CheckCircle2, FileText, Loader2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../../lib/api";
import { UploadAllowance } from "./ai-allowance";
import { validationDetail, workspaceInputError, workspaceLimits } from "../../lib/workspace-validation";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const VALID_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const inputClass =
  "min-h-11 w-full rounded-lg border border-border bg-input-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-ring/20";

export function UploadPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const workspaceId = params.get("workspace");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [description, setDescription] = useState("");
  const [aiConsent, setAiConsent] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [workspaceLoading, setWorkspaceLoading] = useState(Boolean(workspaceId));
  const [workspaceReady, setWorkspaceReady] = useState(!workspaceId);

  useEffect(() => {
    const controller = new AbortController();
    setWorkspaceLoading(Boolean(workspaceId));
    setWorkspaceReady(!workspaceId);
    if (!workspaceId) return () => controller.abort();
    api
      .get(`/workspaces/${encodeURIComponent(workspaceId)}`, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        setTitle(response.data.title);
        setCompany(response.data.company || "");
        setDescription(response.data.description);
        setAiConsent(response.data.ai_consent);
        setWorkspaceReady(true);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("Could not load this saved job. Return to Target Jobs and choose it again.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setWorkspaceLoading(false);
      });
    return () => controller.abort();
  }, [workspaceId]);

  const validateFile = (selectedFile: File) => {
    setError("");
    const extension = selectedFile.name.toLowerCase().split(".").pop();
    if (!VALID_TYPES.includes(selectedFile.type) || !["pdf", "docx"].includes(extension || "")) {
      setError("Choose a valid PDF or DOCX resume.");
      return;
    }
    if (selectedFile.size > MAX_FILE_BYTES) {
      setError("Your resume must be 10 MB or smaller.");
      return;
    }
    setFile(selectedFile);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (workspaceLoading || !workspaceReady) return;
    setDragActive(false);
    const selectedFile = event.dataTransfer.files[0];
    if (selectedFile) validateFile(selectedFile);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) validateFile(selectedFile);
  };

  const removeFile = () => {
    setFile(null);
    setProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!file) {
      setError("Add your resume before creating the workspace.");
      return;
    }
    const fieldError = workspaceInputError(title, company, description);
    if (fieldError) {
      setError(fieldError);
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("job_role", title.trim());
    formData.append("company", company.trim());
    formData.append("job_description", description.trim());
    formData.append("ai_consent", String(aiConsent));
    if (workspaceId) formData.append("workspace_id", workspaceId);

    try {
      setUploading(true);
      setProgress(0);
      const response = await api.post("/resume/upload", formData, {
        onUploadProgress: (event) => {
          if (event.total) setProgress(Math.min(100, Math.floor((event.loaded * 100) / event.total)));
        },
      });
      navigate(`/analysis/${response.data.analysis_id}`);
    } catch (requestError) {
      if (axios.isAxiosError(requestError)) {
        const detail = requestError.response?.data?.detail;
        setError(validationDetail(detail, "We could not save this resume and target job."));
      } else {
        setError("We could not create this workspace.");
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">Add a target job</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">Create a job and attach your resume.</p>
        {workspaceId && (
          <p role="status" className="mt-3 rounded-lg bg-muted px-3.5 py-2 text-xs text-muted-foreground">
            {workspaceLoading
              ? "Loading saved job…"
              : workspaceReady
                ? "Using your saved target-job workspace. No duplicate job will be created."
                : "Saved job could not be loaded."}
          </p>
        )}
      </header>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div>
            <label htmlFor="job-title" className="mb-1.5 block text-sm font-medium text-foreground">
              Job title
            </label>
            <input
              id="job-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              minLength={workspaceLimits.titleMin}
              maxLength={workspaceLimits.titleMax}
              placeholder="Frontend Engineer"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="company" className="mb-1.5 block text-sm font-medium text-foreground">
              Company <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <input
              id="company"
              value={company}
              onChange={(event) => setCompany(event.target.value)}
              maxLength={workspaceLimits.companyMax}
              placeholder="Northline"
              className={inputClass}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-4">
              <label htmlFor="job-description" className="text-sm font-medium text-foreground">
                Job description
              </label>
              <span className="text-xs tabular-nums text-muted-foreground">
                {description.length.toLocaleString()} / 50,000
              </span>
            </div>
            <textarea
              id="job-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              required
              minLength={workspaceLimits.descriptionMin}
              maxLength={workspaceLimits.descriptionMax}
              rows={11}
              placeholder="Build accessible React interfaces and write automated tests."
              aria-describedby="job-description-help"
              className={`${inputClass} min-h-40 resize-y leading-relaxed`}
            />
            <p id="job-description-help" className="mt-2 text-xs text-muted-foreground">
              Include the complete description so SkillSync can distinguish required and preferred skills.
            </p>
          </div>
        </section>

        <section className="flex flex-col justify-between space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="space-y-5">
            <div>
              <h2 className="text-sm font-medium text-foreground">Resume</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                PDF or DOCX, up to 10 MB. Processing can use temporary disk space. Your workspace stores the filename and extracted text. Omit Aadhaar numbers, bank details, medical history and unnecessary referee details.
              </p>

              {!file ? (
                <div
                  onDragEnter={(event) => {
                    event.preventDefault();
                    setDragActive(true);
                  }}
                  onDragOver={(event) => event.preventDefault()}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  className={`mt-3 rounded-xl border border-dashed p-6 text-center transition-colors ${
                    dragActive ? "border-foreground bg-muted" : "border-border bg-muted/40"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx"
                    onChange={handleChange}
                    className="peer sr-only"
                    id="resume-file"
                  />
                  <Upload className="mx-auto size-6 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-3 text-sm font-medium text-foreground">Drop your resume here</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">or select a file from your device</p>
                  <label
                    htmlFor="resume-file"
                    className="button-press mt-4 inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring"
                  >
                    Choose resume
                  </label>
                </div>
              ) : (
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-muted p-4">
                  <FileText className="size-5 shrink-0 text-foreground" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={removeFile}
                    className="button-press flex size-10 items-center justify-center rounded-lg hover:bg-background"
                    aria-label="Remove selected resume"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-xl bg-muted p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <label htmlFor="ai-consent-toggle" className="block cursor-pointer text-sm font-semibold text-foreground">
                    External AI processing · {aiConsent ? "On" : "Off"}
                  </label>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    When enabled, analysis sends extracted resume text and the target job description to Groq. Turn this off for local comparison.
                  </p>
                </div>
                <input
                  id="ai-consent-toggle"
                  type="checkbox"
                  checked={aiConsent}
                  onChange={(event) => setAiConsent(event.target.checked)}
                  className="mt-1 size-4 shrink-0 cursor-pointer accent-foreground"
                />
              </div>
              {aiConsent && <UploadAllowance />}
            </div>

            {error && (
              <div
                className="flex gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
                role="alert"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {uploading && (
              <div>
                <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                  <span role="status">{progress === 100 ? "Upload complete. Processing resume…" : "Uploading resume…"}</span>
                  <span aria-hidden="true" className="tabular-nums">{progress}%</span>
                </div>
                <div role="progressbar" aria-label="Resume upload" aria-valuemin={0} aria-valuemax={100}
                  aria-valuenow={progress} className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="upload-progress-fill h-full origin-left rounded-full bg-primary" style={{ transform: `scaleX(${progress / 100})` }} />
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={uploading || workspaceLoading || !workspaceReady}
            className="button-press flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {uploading ? "Saving resume…" : workspaceId ? "Upload resume to saved job" : "Save and analyse"}
          </button>
        </section>
      </form>
    </main>
  );
}
