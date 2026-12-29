import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../auth-provider";

const linkClass =
  "rounded-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function LegalNotice({ action }: { action: "signing up" | "logging in" }) {
  return (
    <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">
      By {action}, you agree to our{" "}
      <Link to="/terms" className={linkClass}>
        Terms &amp; conditions
      </Link>{" "}
      and acknowledge our{" "}
      <Link to="/privacy-policy" className={linkClass}>
        Privacy policy
      </Link>
      .
    </p>
  );
}

export function LegalFooter() {
  const { pathname } = useLocation();
  const { session } = useAuth();
  if (
    session || ["/", "/login", "/signup", "/forgot-password", "/reset-password"].includes(pathname) ||
    pathname.startsWith("/passport/")
  ) {
    return null;
  }
  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-sm sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <p className="text-muted-foreground">SkillSync · Operated by Akyra Studios</p>
        <nav aria-label="Legal and support" className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <Link to="/privacy-policy" className={`${linkClass} inline-flex min-h-11 items-center`}>
            Privacy policy
          </Link>
          <Link to="/terms" className={`${linkClass} inline-flex min-h-11 items-center`}>
            Terms &amp; conditions
          </Link>
          <a href="mailto:mann@akyrastudios.com" className={`${linkClass} inline-flex min-h-11 items-center`}>
            Contact Akyra Studios
          </a>
        </nav>
      </div>
    </footer>
  );
}
