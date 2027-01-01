import { BrowserRouter as Router, Routes, Route, Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { ThemeProvider } from "./components/theme-provider";
import { AppShell } from "./components/navigation";
import { AuthProvider, useAuth } from "./auth-provider";
import { ProtectedRoute } from "./protected-route";
import { Fragment, lazy, Suspense, useEffect, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { RouteFocus } from "./components/route-focus";
import { LegalFooter } from "./components/legal-links";

const SITE_ORIGIN = "https://skillsync-akyrastudios.vercel.app";
const SEO_BY_PATH: Record<string, { title: string; description: string; indexable: boolean }> = {
  "/": {
    title: "SkillSync — Evidence-First Career Readiness",
    description: "Turn your resume and target role into an explainable career-readiness plan grounded in evidence.",
    indexable: true,
  },
  "/privacy-policy": {
    title: "Privacy Policy — SkillSync",
    description: "Read how SkillSync and Akyra Studios handle career data, AI processing, and user controls.",
    indexable: true,
  },
  "/terms": {
    title: "Terms & Conditions — SkillSync",
    description: "Review the terms for using SkillSync's evidence-first career workspace.",
    indexable: true,
  },
};

function SeoMeta() {
  const { pathname } = useLocation();
  useEffect(() => {
    const meta = SEO_BY_PATH[pathname] || {
      title: "SkillSync — Career Readiness Workspace",
      description: "SkillSync connects your resume, target role, evidence, and next actions in one workspace.",
      indexable: false,
    };
    const canonical = `${SITE_ORIGIN}${pathname === "/" ? "/" : pathname}`;
    document.title = meta.title;

    const setMeta = (attribute: "name" | "property", key: string, content: string) => {
      let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }
      element.content = content;
    };

    setMeta("name", "description", meta.description);
    setMeta("name", "robots", meta.indexable ? "index,follow" : "noindex,nofollow");
    setMeta("property", "og:title", meta.title);
    setMeta("property", "og:description", meta.description);
    setMeta("property", "og:url", canonical);
    setMeta("property", "og:type", "website");
    setMeta("property", "og:image", `${SITE_ORIGIN}/brand/skillsync-lockup-tagline.png`);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", meta.title);
    setMeta("name", "twitter:description", meta.description);
    setMeta("name", "twitter:image", `${SITE_ORIGIN}/brand/skillsync-lockup-tagline.png`);

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = canonical;
  }, [pathname]);
  return null;
}

const LandingPage = lazy(() => import("./components/landing-page").then((module) => ({ default: module.LandingPage })));
const LoginPage = lazy(() => import("./components/login-page").then((module) => ({ default: module.LoginPage })));
const SignupPage = lazy(() => import("./components/signup-page").then((module) => ({ default: module.SignupPage })));
const ForgotPasswordPage = lazy(() => import("./components/password-recovery-page").then((module) => ({ default: module.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import("./components/password-recovery-page").then((module) => ({ default: module.ResetPasswordPage })));
const UploadPage = lazy(() => import("./components/upload-page").then((module) => ({ default: module.UploadPage })));
const DashboardPage = lazy(() => import("./components/dashboard-page").then((module) => ({ default: module.DashboardPage })));
const AnalysisPage = lazy(() => import("./components/analysis-page").then((module) => ({ default: module.AnalysisPage })));
const GapReportPage = lazy(() => import("./components/gap-report-page").then((module) => ({ default: module.GapReportPage })));
const RoadmapPage = lazy(() => import("./components/roadmap-page").then((module) => ({ default: module.RoadmapPage })));
const ResumeStudioPage = lazy(() => import("./components/resume-studio-page").then((module) => ({ default: module.ResumeStudioPage })));
const CareerHubPage = lazy(() => import("./components/career-hub-page").then((module) => ({ default: module.CareerHubPage })));
const WorkspacesPage = lazy(() => import("./components/workspaces-page").then((module) => ({ default: module.WorkspacesPage })));
const CareerVaultPage = lazy(() => import("./components/career-vault-page").then((module) => ({ default: module.CareerVaultPage })));
const ApplicationPackagePage = lazy(() => import("./components/application-package-page").then((module) => ({ default: module.ApplicationPackagePage })));
const PrivacyPage = lazy(() => import("./components/privacy-page").then((module) => ({ default: module.PrivacyPage })));
const PrivacyPolicyPage = lazy(() => import("./components/privacy-policy-page").then((module) => ({ default: module.PrivacyPolicyPage })));
const TermsPage = lazy(() => import("./components/terms-page").then((module) => ({ default: module.TermsPage })));
const CareerGrowthPage = lazy(() => import("./components/career-growth-page").then((module) => ({ default: module.CareerGrowthPage })));
const PublicPassportPage = lazy(() => import("./components/public-passport-page").then((module) => ({ default: module.PublicPassportPage })));

function RecordRoute({ children, allowLatest = true }: { children: ReactNode; allowLatest?: boolean }) {
  const { id } = useParams();
  if (!(allowLatest && id === "latest") && (!id || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)))) {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold">Invalid link</h1>
        <Link className="mt-4 inline-block underline" to="/workspaces">Open target jobs</Link>
      </main>
    );
  }
  return <Fragment key={id}>{children}</Fragment>;
}

function RecoveryRedirect() {
  const { passwordRecovery } = useAuth();
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    // Supabase may send an expired email link to the Site URL instead of the requested path.
    if (pathname === "/" || pathname === "/reset-password") {
      const params = [new URLSearchParams(search), new URLSearchParams(hash.slice(1))];
      if (params.some(value => value.get("error_code") === "otp_expired")) {
        navigate("/forgot-password", { replace: true, state: { expiredLink: true } });
        return;
      }
    }
    if (passwordRecovery && pathname !== "/reset-password") navigate("/reset-password", { replace: true });
  }, [passwordRecovery, pathname, search, hash, navigate]);
  return null;
}

export default function App() {
  const protect = (page: ReactNode) => <ProtectedRoute>{page}</ProtectedRoute>;
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <SeoMeta />
          <RecoveryRedirect />
          <div className="min-h-screen bg-background">
            <a href="#main-content" onClick={() => document.getElementById("main-content")?.focus()} className="sr-only fixed left-4 top-2 z-[100] rounded-lg bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only">Skip to content</a>
            <AppShell>
            <div id="main-content" tabIndex={-1} className="flex-1">
            <RouteFocus />
            <Suspense fallback={<div className="flex min-h-[70vh] items-center justify-center" role="status"><Loader2 className="size-7 animate-spin text-primary" /><span className="sr-only">Loading page</span></div>}>
              <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/terms-and-conditions" element={<Navigate to="/terms" replace />} />
            <Route path="/dashboard" element={protect(<DashboardPage />)} />
            <Route path="/upload" element={protect(<UploadPage />)} />
            <Route path="/workspaces" element={protect(<WorkspacesPage />)} />
            
            {/* ✅ FIXED: Added routes with :id parameters */}
            <Route path="/analysis" element={protect(<AnalysisPage />)} />
            <Route path="/analysis/:id" element={protect(<RecordRoute><AnalysisPage /></RecordRoute>)} />
            
            <Route path="/gap-report" element={protect(<GapReportPage />)} />
            <Route path="/gap-report/:id" element={protect(<RecordRoute><GapReportPage /></RecordRoute>)} />
            
            <Route path="/roadmap" element={protect(<RoadmapPage />)} />
            <Route path="/roadmap/:id" element={protect(<RecordRoute><RoadmapPage /></RecordRoute>)} />
            <Route path="/resume-studio" element={protect(<ResumeStudioPage />)} />
            <Route path="/resume-studio/:id" element={protect(<RecordRoute><ResumeStudioPage /></RecordRoute>)} />
            <Route path="/career" element={protect(<CareerHubPage />)} />
            <Route path="/career/growth" element={protect(<CareerGrowthPage />)} />
            <Route path="/passport/:token" element={<PublicPassportPage />} />
            <Route path="/career/vault" element={protect(<CareerVaultPage />)} />
            <Route path="/career/package/:id" element={protect(<RecordRoute allowLatest={false}><ApplicationPackagePage /></RecordRoute>)} />
            <Route path="/privacy" element={protect(<PrivacyPage />)} />

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
            </div>
            <LegalFooter />
            </AppShell>
          </div>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}
