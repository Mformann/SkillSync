import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Moon,
  Sun,
  LayoutDashboard,
  BriefcaseBusiness,
  TrendingUp,
  BookOpen,
  FileText,
  Compass,
  FolderCheck,
  Sparkles,
  Shield,
  Menu,
  X,
  LogOut,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "../auth-provider";
import { supabase } from "../../lib/supabase";
import { BrandLogo } from "./brand-logo";
import { hasBetaDeclaration } from "../../lib/beta-eligibility";

const LegalMenu = lazy(() => import("./legal-menu"));
const CareerReminderBell = lazy(() => import("./career-reminder-bell").then(module => ({ default: module.CareerReminderBell })));

type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  match: (pathname: string) => boolean;
};

const workspaceLinks: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, match: (p) => p === "/dashboard" },
  { to: "/workspaces", label: "Target jobs", icon: BriefcaseBusiness, match: (p) => p.startsWith("/workspaces") || p.startsWith("/upload") },
  { to: "/analysis", label: "Analysis", icon: TrendingUp, match: (p) => p.startsWith("/analysis") || p.startsWith("/gap-report") },
  { to: "/roadmap", label: "Learning plan", icon: BookOpen, match: (p) => p.startsWith("/roadmap") },
  { to: "/resume-studio", label: "Resume Studio", icon: FileText, match: (p) => p.startsWith("/resume-studio") },
];

const careerLinks: NavItem[] = [
  { to: "/career", label: "Career hub", icon: Compass, match: (p) => p === "/career" || p.startsWith("/career/package") },
  { to: "/career/vault", label: "Vault", icon: FolderCheck, match: (p) => p.startsWith("/career/vault") },
  { to: "/career/growth", label: "Growth tools", icon: Sparkles, match: (p) => p.startsWith("/career/growth") },
  { to: "/privacy", label: "Privacy", icon: Shield, match: (p) => p === "/privacy" },
];

const allNavLinks = [...workspaceLinks, ...careerLinks];

function SidebarLink({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      aria-current={isActive ? "page" : undefined}
      className={`hover-forward flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isActive
          ? "bg-sidebar-accent font-semibold text-sidebar-foreground"
          : "font-normal text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
      }`}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
    </Link>
  );
}

function ThemeToggle({ theme, toggleTheme }: { theme: string | undefined; toggleTheme: () => void }) {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="button-press flex size-10 items-center justify-center bg-transparent text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}

const AUTH_ROUTES = new Set(["/login", "/signup", "/forgot-password", "/reset-password"]);
const PUBLIC_MARKETING_ROUTES = new Set(["/", "/privacy-policy", "/terms"]);

export function AppShell({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [mobileMenuOpen]);

  const logout = async () => {
    setLogoutBusy(true);
    setLogoutError("");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      navigate("/login", { replace: true });
    } catch {
      setLogoutError("We couldn't sign you out. Check your connection and try again.");
    } finally {
      setLogoutBusy(false);
    }
  };

  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");
  const isLoggedIn = Boolean(session);
  const isAuthPage = AUTH_ROUTES.has(location.pathname);
  const isPublicMarketingPage = PUBLIC_MARKETING_ROUTES.has(location.pathname);
  const isPublicPassport = location.pathname.startsWith("/passport/");
  const useWorkspaceShell = isLoggedIn && !isAuthPage && !isPublicMarketingPage && !isPublicPassport;

  const userDisplayName =
    (session?.user?.user_metadata?.full_name as string | undefined)?.trim() ||
    session?.user?.email ||
    "Account";

  // Standalone Auth Pages render their own centered BrandLogo
  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="fixed right-4 top-4 z-40">
          <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
        </div>
        {children}
      </div>
    );
  }

  // Public Passport standalone page
  if (isPublicPassport) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border/70 bg-background">
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
            <Link
              to={isLoggedIn ? "/dashboard" : "/"}
              aria-label="SkillSync home"
              className="inline-flex min-h-11 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BrandLogo />
            </Link>
            <div className="flex items-center gap-3">
              {isLoggedIn && (
                <Link to="/career/growth?tab=passport" className="text-sm text-muted-foreground hover:text-foreground">
                  {userDisplayName} · Account
                </Link>
              )}
              <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
            </div>
          </div>
        </header>
        {children}
      </div>
    );
  }

  // Authenticated Workspace Shell (Desktop Sidebar + Mobile Header)
  if (useWorkspaceShell) {
    return (
      <div className="min-h-screen bg-background text-foreground lg:flex">
        {/* Desktop Sidebar */}
        <aside
          aria-label="Workspace navigation"
          className="hidden w-[228px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:sticky lg:top-0 lg:flex lg:h-screen"
        >
          <div className="flex h-16 items-center px-5">
            <Link
              to="/dashboard"
              aria-label="SkillSync home"
              className="inline-flex min-h-11 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BrandLogo />
            </Link>
          </div>

          <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-3">
            <div>
              <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Workspace
              </p>
              <div className="space-y-0.5">
                {workspaceLinks.map((item) => (
                  <SidebarLink key={item.to} item={item} isActive={item.match(location.pathname)} />
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Career
              </p>
              <div className="space-y-0.5">
                {careerLinks.map((item) => (
                  <SidebarLink key={item.to} item={item} isActive={item.match(location.pathname)} />
                ))}
              </div>
            </div>
          </nav>

          <div className="border-t border-sidebar-border p-3">
            <Suspense fallback={<span className="inline-block size-11" />}><LegalMenu /></Suspense>
            <button
              type="button"
              onClick={logout}
              disabled={logoutBusy}
              className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            >
              <LogOut className="size-4 shrink-0" aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <nav className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur lg:static lg:border-0 lg:bg-background lg:backdrop-blur-none">
            <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:h-14 lg:justify-end lg:px-8">
              <Link
                to="/dashboard"
                aria-label="SkillSync home"
                className="inline-flex lg:hidden min-h-11 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <BrandLogo />
              </Link>
              <div className="flex items-center gap-2 lg:gap-3">
                <span className="hidden text-sm text-muted-foreground lg:inline">{userDisplayName}</span>
                <span className="hidden text-muted-foreground/50 lg:inline" aria-hidden="true">·</span>
                <Link to="/privacy" className="hidden text-sm text-muted-foreground hover:text-foreground lg:inline">Account</Link>
                {session && hasBetaDeclaration(session) && (
                  <Suspense fallback={<span className="size-10" />}><CareerReminderBell /></Suspense>
                )}
                <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="button-press lg:hidden inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Toggle menu"
                  aria-expanded={mobileMenuOpen}
                  aria-controls="mobile-navigation"
                  ref={menuButton}
                >
                  <span className="hidden sm:inline">Menu</span>
                  {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
                </button>
              </div>
            </div>

            {logoutError && (
              <p role="alert" className="lg:hidden border-t border-destructive/30 px-4 py-3 text-sm text-destructive">
                {logoutError}
              </p>
            )}

            <div
              id="mobile-navigation"
              hidden={!mobileMenuOpen}
              className="mobile-navigation max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-border bg-card lg:hidden"
            >
              <div className="space-y-1 px-4 py-3">
                {allNavLinks.map((item) => (
                  <SidebarLink key={item.to} item={item} isActive={item.match(location.pathname)} />
                ))}
                <Suspense fallback={<span className="inline-block size-11" />}><LegalMenu /></Suspense>
                <button
                  type="button"
                  onClick={logout}
                  disabled={logoutBusy}
                  className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-destructive hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                >
                  <LogOut className="size-4" />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          </nav>

          {logoutError && (
            <p role="alert" className="hidden border-b border-destructive/30 px-8 py-3 text-sm text-destructive lg:block">
              {logoutError}
            </p>
          )}

          {children}
        </div>
      </div>
    );
  }

  // Public Header (Landing, Privacy Policy, Terms)
  const isLanding = location.pathname === "/";
  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="sticky top-0 z-50 w-full bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            aria-label="SkillSync home"
            className="inline-flex min-h-11 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BrandLogo />
          </Link>

          <div className="flex items-center gap-3 sm:gap-5">
            {isLanding && (
              <div className="hidden items-center gap-6 md:flex">
                <a
                  href="#how-it-works"
                  className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  How it works
                </a>
                <a
                  href="#tools"
                  className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Explore tools
                </a>
              </div>
            )}
            {isLoggedIn ? (
              <Link
                to="/dashboard"
                className="button-press inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Open workspace
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex min-h-10 items-center px-2 text-sm font-medium text-foreground transition-colors hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  className="button-press inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Get started
                </Link>
              </>
            )}
            <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          </div>
        </div>
      </nav>
      {children}
    </div>
  );
}

export function Navigation() {
  return null;
}
