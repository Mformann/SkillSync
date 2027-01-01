import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BookOpen, Check, FileText, FolderCheck, Instagram, MessagesSquare } from "lucide-react";
import { BrandLogo } from "./brand-logo";
import landscapeSmall from "../../assets/hero-landscape-640.webp";
import landscapeLarge from "../../assets/hero-landscape-1280.webp";

const overviewSteps = [
  {
    code: "01",
    title: "Understand your fit",
    description: "See your experience against real requirements.",
  },
  {
    code: "02",
    title: "Focus your growth",
    description: "Turn gaps into a practical plan.",
  },
  {
    code: "03",
    title: "Show your work",
    description: "Bring your strongest evidence forward.",
  },
];

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

function JourneyProgressStrip() {
  const reduceMotion = useReducedMotion();
  const [activeStep, setActiveStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    if (!reduceMotion || !barRef.current) return;
    barRef.current.style.width = `${((activeStep + 1) / overviewSteps.length) * 100}%`;
  }, [reduceMotion, activeStep]);

  useEffect(() => {
    if (reduceMotion || paused) return;

    let rafId = 0;
    let lastTime = performance.now();
    const cycleMs = 9000;

    const tick = (now: number) => {
      const delta = now - lastTime;
      lastTime = now;
      const next = (progressRef.current + (delta / cycleMs) * 100) % 100;
      progressRef.current = next;
      if (barRef.current) {
        barRef.current.style.width = `${next}%`;
      }
      const nextStep = Math.min(overviewSteps.length - 1, Math.floor((next / 100) * overviewSteps.length));
      setActiveStep((prev) => (prev === nextStep ? prev : nextStep));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [paused, reduceMotion]);

  const selectStep = (index: number) => {
    const startPct = (index / overviewSteps.length) * 100 + 2;
    progressRef.current = reduceMotion ? ((index + 1) / overviewSteps.length) * 100 : startPct;
    if (barRef.current) {
      barRef.current.style.width = `${progressRef.current}%`;
    }
    setActiveStep(index);
  };

  return (
    <section
      className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8"
      aria-label="Application to opportunity overview"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <p className="mb-4 text-[10px] font-medium uppercase leading-4 tracking-[0.14em] text-muted-foreground">
        From application
        <br />
        to opportunity
      </p>

      <div className="relative h-[2px] w-full overflow-hidden bg-border">
        <div
          ref={barRef}
          className="h-full bg-foreground"
          style={{ width: reduceMotion ? `${((activeStep + 1) / overviewSteps.length) * 100}%` : "0%" }}
        />
      </div>

      <div className="grid items-start gap-6 pt-5 sm:grid-cols-3">
        {overviewSteps.map((step, index) => {
          const isActive = activeStep === index;
          return (
            <button
              key={step.code}
              type="button"
              onClick={() => selectStep(index)}
              aria-current={isActive ? "step" : undefined}
              className="group flex w-full cursor-pointer flex-col items-start justify-start self-start text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <p className="text-sm font-semibold text-foreground">
                {step.code} / {step.title}
              </p>
              <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{step.description}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}

const howItWorksCards = [
  {
    step: "01",
    to: "/upload",
    eyebrow: "TARGET JOB",
    cardTitle: "Frontend Engineer",
    cardMeta: "Resume attached",
    badge: "Ready to analyze",
    badgeTone: "dark" as const,
    title: "Add your target role",
    description: "Bring a job description and your resume together in one place.",
  },
  {
    step: "02",
    to: "/analysis",
    eyebrow: "REQUIREMENT MATCH",
    cardTitle: "Accessible interfaces",
    cardMeta: "Evidence found",
    badge: "Strong match",
    badgeTone: "green" as const,
    title: "See where you stand",
    description: "Understand which requirements are supported and where evidence is missing.",
  },
  {
    step: "03",
    to: "/roadmap",
    eyebrow: "YOUR LEARNING PLAN",
    cardTitle: "Build testing confidence",
    cardMeta: "3 tasks · 5 hours remaining",
    badge: null,
    badgeTone: "neutral" as const,
    title: "Take the next step",
    description: "Create a focused plan and put your best evidence to work.",
  },
];

const journeyTools = [
  {
    title: "Learning plan",
    description: "Turn the skills you want to build into a manageable plan.",
    to: "/roadmap",
    icon: BookOpen,
  },
  {
    title: "Resume Studio",
    description: "Bring relevant experience to the forefront of your resume.",
    to: "/resume-studio",
    icon: FileText,
  },
  {
    title: "Evidence vault",
    description: "Keep the work and achievements behind your skills together.",
    to: "/career/vault",
    icon: FolderCheck,
  },
  {
    title: "Interview practice",
    description: "Prepare to speak clearly about the experience you bring.",
    to: "/career/growth?tab=interview",
    icon: MessagesSquare,
  },
];

const iridescentDust = [
  { left: "11%", top: "48%", size: 1.5, color: "#c7d2fe", delay: "0s", duration: "2.8s" },
  { left: "16%", top: "66%", size: 2, color: "#ffffff", delay: "0.9s", duration: "3.1s" },
  { left: "21%", top: "38%", size: 1.5, color: "#bae6fd", delay: "0.4s", duration: "2.5s" },
  { left: "26%", top: "74%", size: 2, color: "#e0e7ff", delay: "1.6s", duration: "3.4s" },
  { left: "31%", top: "55%", size: 1.5, color: "#ffffff", delay: "0.2s", duration: "2.7s" },
  { left: "36%", top: "34%", size: 1.5, color: "#ddd6fe", delay: "1.3s", duration: "3.0s" },
  { left: "40%", top: "78%", size: 2, color: "#bae6fd", delay: "2.0s", duration: "3.3s" },
  { left: "44%", top: "46%", size: 1.5, color: "#ffffff", delay: "0.6s", duration: "2.4s" },
  { left: "48%", top: "64%", size: 2, color: "#c7d2fe", delay: "1.1s", duration: "2.9s" },
  { left: "52%", top: "82%", size: 1.5, color: "#ffffff", delay: "1.8s", duration: "2.6s" },
  { left: "56%", top: "42%", size: 2, color: "#ddd6fe", delay: "0.5s", duration: "3.2s" },
  { left: "61%", top: "70%", size: 1.5, color: "#bae6fd", delay: "1.4s", duration: "2.7s" },
  { left: "65%", top: "52%", size: 2, color: "#ffffff", delay: "2.2s", duration: "3.5s" },
  { left: "70%", top: "38%", size: 1.5, color: "#c7d2fe", delay: "0.8s", duration: "2.5s" },
  { left: "74%", top: "76%", size: 2, color: "#e0e7ff", delay: "1.7s", duration: "3.1s" },
  { left: "79%", top: "58%", size: 1.5, color: "#ffffff", delay: "0.3s", duration: "2.8s" },
  { left: "84%", top: "46%", size: 2, color: "#bae6fd", delay: "1.5s", duration: "3.4s" },
  { left: "88%", top: "68%", size: 1.5, color: "#ddd6fe", delay: "2.1s", duration: "2.9s" },
  { left: "23%", top: "84%", size: 1.5, color: "#ffffff", delay: "1.0s", duration: "2.3s" },
  { left: "38%", top: "60%", size: 1.5, color: "#c7d2fe", delay: "0.7s", duration: "2.6s" },
  { left: "54%", top: "56%", size: 2, color: "#ffffff", delay: "1.9s", duration: "3.0s" },
  { left: "68%", top: "82%", size: 1.5, color: "#bae6fd", delay: "0.1s", duration: "2.7s" },
] as const;

function ClosingAuraCta() {
  const reduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const auraParallaxRef = useRef<HTMLDivElement>(null);
  const dustMaskRef = useRef<HTMLDivElement>(null);
  const [sectionHovered, setSectionHovered] = useState(false);
  const [ctaFocused, setCtaFocused] = useState(false);

  const handleMouseMove = (event: MouseEvent<HTMLElement>) => {
    if (reduceMotion || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const normX = (x / rect.width - 0.5) * 2;
    const normY = (y / rect.height - 0.5) * 2;

    if (spotlightRef.current) {
      spotlightRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    }
    if (auraParallaxRef.current) {
      auraParallaxRef.current.style.transform = `translate3d(${normX * 24}px, ${normY * 16}px, 0)`;
    }
    if (dustMaskRef.current) {
      const mask = `radial-gradient(240px circle at ${x}px ${y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 45%, transparent 78%)`;
      dustMaskRef.current.style.maskImage = mask;
      dustMaskRef.current.style.webkitMaskImage = mask;
    }
  };

  const handleMouseLeave = () => {
    setSectionHovered(false);
    if (auraParallaxRef.current) {
      auraParallaxRef.current.style.transform = "translate3d(0px, 0px, 0)";
    }
  };

  const auraBoosted = sectionHovered || ctaFocused;

  return (
    <section
      ref={sectionRef}
      onMouseEnter={() => setSectionHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden py-24 text-center sm:py-28"
      aria-labelledby="closing-cta-heading"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Parallax Ambient Orbs */}
        <div
          ref={auraParallaxRef}
          className={`absolute inset-0 transition-all duration-700 ease-out ${
            auraBoosted ? "scale-105 opacity-100" : "scale-100 opacity-65"
          }`}
        >
          <div className="absolute -bottom-24 left-[12%] h-80 w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.38)_0%,rgba(59,130,246,0.2)_45%,transparent_72%)] blur-3xl animate-[gemini-drift-a_11s_ease-in-out_infinite] dark:bg-[radial-gradient(circle,rgba(56,189,248,0.32)_0%,rgba(59,130,246,0.18)_45%,transparent_72%)]" />
          <div className="absolute -bottom-20 right-[10%] h-80 w-[36rem] rounded-full bg-[radial-gradient(circle,rgba(168,85,247,0.36)_0%,rgba(99,102,241,0.22)_45%,transparent_72%)] blur-3xl animate-[gemini-drift-b_14s_ease-in-out_infinite] dark:bg-[radial-gradient(circle,rgba(168,85,247,0.3)_0%,rgba(99,102,241,0.2)_45%,transparent_72%)]" />
          <div className="absolute -bottom-28 left-1/2 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(129,140,248,0.38)_0%,rgba(244,114,182,0.18)_48%,transparent_74%)] blur-3xl animate-[gemini-drift-c_17s_ease-in-out_infinite] dark:bg-[radial-gradient(circle,rgba(129,140,248,0.28)_0%,rgba(244,114,182,0.16)_48%,transparent_74%)]" />
        </div>

        {/* Cursor-Revealed Iridescent Micro-Dust */}
        {!reduceMotion && (
          <div
            ref={dustMaskRef}
            className={`absolute inset-0 transition-opacity duration-500 ${
              sectionHovered ? "opacity-95" : ctaFocused ? "opacity-55" : "opacity-0"
            }`}
            style={{
              maskImage: "radial-gradient(240px circle at 50% 65%, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 45%, transparent 78%)",
              WebkitMaskImage:
                "radial-gradient(240px circle at 50% 65%, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 45%, transparent 78%)",
            }}
          >
            <div
              className="absolute inset-0 opacity-35 dark:opacity-25"
              style={{
                backgroundImage: "radial-gradient(rgba(99, 102, 241, 0.45) 0.75px, transparent 0.75px)",
                backgroundSize: "18px 18px",
              }}
            />
            {iridescentDust.map((speck, idx) => (
              <span
                key={idx}
                className="absolute rounded-full animate-[gemini-twinkle_2.8s_ease-in-out_infinite]"
                style={{
                  left: speck.left,
                  top: speck.top,
                  width: speck.size,
                  height: speck.size,
                  backgroundColor: speck.color,
                  boxShadow: `0 0 6px 1px ${speck.color}`,
                  animationDelay: speck.delay,
                  animationDuration: speck.duration,
                }}
              />
            ))}
          </div>
        )}

        {/* Interactive Cursor Spotlight */}
        {!reduceMotion && (
          <div
            ref={spotlightRef}
            className={`absolute left-0 top-0 rounded-full blur-3xl transition-opacity duration-500 ${
              ctaFocused
                ? "h-96 w-96 opacity-90 bg-[radial-gradient(circle,rgba(99,102,241,0.44)_0%,rgba(56,189,248,0.3)_38%,rgba(192,132,252,0.22)_62%,transparent_75%)]"
                : sectionHovered
                  ? "h-80 w-80 opacity-75 bg-[radial-gradient(circle,rgba(99,102,241,0.34)_0%,rgba(56,189,248,0.24)_42%,rgba(244,114,182,0.16)_65%,transparent_75%)]"
                  : "h-80 w-80 opacity-0 bg-[radial-gradient(circle,rgba(99,102,241,0.28)_0%,transparent_70%)]"
            }`}
            style={{ transform: "translate3d(50vw, 50%, 0) translate(-50%, -50%)" }}
          />
        )}

        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-background to-transparent" />
      </div>

      <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Make your next move
        </p>
        <h2
          id="closing-cta-heading"
          className="mt-4 text-3xl font-medium leading-[1.08] tracking-[-0.04em] text-foreground sm:text-5xl"
        >
          Your experience has a story.
          <br />
          Make it count.
        </h2>
        <p className="mt-4 text-sm text-muted-foreground sm:text-base">
          Start with what you know. Find a clearer path to what’s next.
        </p>
        <div className="mt-8">
          <Link
            to="/signup"
            onMouseEnter={() => setCtaFocused(true)}
            onMouseLeave={() => setCtaFocused(false)}
            onFocus={() => setCtaFocused(true)}
            onBlur={() => setCtaFocused(false)}
            className="group button-press relative inline-flex min-h-11 items-center justify-center gap-1.5 overflow-hidden rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-all duration-300 hover:bg-primary/90 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -translate-x-full bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.28)_50%,transparent_75%)] transition-transform duration-700 ease-out group-hover:translate-x-full group-focus-visible:translate-x-full"
            />
            <span className="relative">Get started</span>
            <ArrowUpRight
              className="relative size-4 transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:rotate-45 group-focus-visible:translate-x-0.5 group-focus-visible:rotate-45"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function LandingPage() {
  return (
    <main className="bg-background text-foreground">
      {/* 1. Hero + Framed Landscape Preview */}
      <section className="mx-auto max-w-5xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20" aria-labelledby="hero-heading">
        <div className="max-w-2xl">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Your next move, made clear
          </p>
          <h1
            id="hero-heading"
            className="mt-4 text-4xl font-medium leading-[1.06] tracking-[-0.04em] text-foreground sm:text-5xl lg:text-[3.5rem]"
          >
            Make your next move with evidence.
          </h1>
          <p className="mt-4 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">
            Understand how your resume matches a real job, identify the gaps, and take a useful next step.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/signup"
              className="button-press inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Join beta
            </Link>
            <a
              href="#how-it-works"
              className="group relative isolate inline-flex min-h-11 items-center justify-center gap-1.5 overflow-hidden rounded-full border border-border bg-card px-5 py-2.5 text-sm font-medium text-foreground transition-colors duration-300 hover:border-primary hover:text-primary-foreground focus-visible:border-primary focus-visible:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 -z-10 origin-left scale-x-0 bg-primary transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
              />
              <span>See how it works</span>
              <ArrowUpRight
                className="size-4 transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:rotate-45 group-focus-visible:translate-x-0.5 group-focus-visible:rotate-45"
                aria-hidden="true"
              />
            </a>
          </div>

          <p className="mt-4 text-xs text-muted-foreground">Built for the career you’re working toward.</p>
        </div>

        {/* Framed Landscape Showcase */}
        <div className="relative mt-10 overflow-hidden rounded-[20px] border border-border/60 p-5 sm:p-10 lg:p-14">
          <picture>
            <source type="image/webp" srcSet={`${landscapeSmall} 640w, ${landscapeLarge} 1280w`}
              sizes="(max-width: 1024px) 100vw, 1024px" />
            <img src="/images/hero-landscape.jpg" alt="Misty green mountain valley"
              className="absolute inset-0 h-full w-full object-cover object-center opacity-90" />
          </picture>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-white/30 via-white/10 to-black/20 dark:from-black/50 dark:via-black/30 dark:to-black/60"
          />

          <div className="relative mx-auto max-w-lg rounded-2xl border border-white/70 bg-white/95 p-5 shadow-2xl backdrop-blur-md dark:border-zinc-700/70 dark:bg-zinc-900/95 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Your analysis
                </p>
                <p className="mt-1 text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                  Frontend Engineer
                </p>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold tabular-nums tracking-tight text-foreground sm:text-xl">
                  78 / 100
                </p>
                <p className="text-[11px] text-muted-foreground">Readiness</p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-border bg-background p-4">
              <div className="flex items-center justify-between gap-2 pb-3">
                <p className="text-xs font-semibold text-foreground">Requirement &amp; evidence</p>
                <span className="text-xs text-muted-foreground">Northline</span>
              </div>

              <div className="divide-y divide-border">
                <div className="flex items-center justify-between gap-3 py-3 first:pt-1">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground">Accessible React interfaces</p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      Keyboard navigation for a React component library
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    Strong match
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 py-3 last:pb-1">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground">Automated testing</p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      No supporting passage found
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                    Opportunity
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-emerald-50/75 px-4 py-3 dark:bg-emerald-950/40">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <ArrowUpRight className="size-3.5 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
                A clearer next step
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Build a focused learning plan for testing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 3-Step Animated Progress Strip */}
      <JourneyProgressStrip />

      {/* 3. How It Works */}
      <section
        id="how-it-works"
        className="mx-auto max-w-5xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
        aria-labelledby="how-heading"
      >
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">How it works</p>
        <div className="mt-3 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <h2
            id="how-heading"
            className="text-3xl font-medium tracking-[-0.035em] text-foreground sm:text-4xl"
          >
            Clarity for every career move.
          </h2>
          <p className="max-w-xs text-xs leading-5 text-muted-foreground">
            A simple path from the experience you have to the role you want.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {howItWorksCards.map((card) => (
            <Link
              key={card.step}
              to={card.to}
              className="group flex flex-col justify-between rounded-2xl bg-muted p-6 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>{card.step}</span>
                <ArrowUpRight
                  className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>

              <div className="my-8 rounded-xl border border-border/70 bg-card p-4 shadow-xs">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {card.eyebrow}
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">{card.cardTitle}</p>
                {card.badge ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        card.badgeTone === "green"
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-primary text-primary-foreground"
                      }`}
                    >
                      {card.badge}
                    </span>
                    {card.badgeTone === "green" && (
                      <span className="text-[11px] text-muted-foreground">{card.cardMeta}</span>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">{card.cardMeta}</p>
                )}
                {card.badgeTone === "dark" && (
                  <p className="mt-2 text-[11px] text-muted-foreground">{card.cardMeta}</p>
                )}
              </div>

              <div>
                <h3 className="text-base font-semibold text-foreground">{card.title}</h3>
                <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{card.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Full-Bleed Atmospheric Gradient Section */}
      <section
        className="relative overflow-hidden bg-[radial-gradient(ellipse_at_top_left,_#e0e7ff_0%,_#a5b4fc_35%,_#818cf8_65%,_#fde68a_100%)] py-20 dark:bg-[radial-gradient(ellipse_at_top_left,_#1e1b4b_0%,_#312e81_50%,_#18181b_100%)] sm:py-24"
        aria-labelledby="evidence-heading"
      >
        <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14 lg:px-8">
          {/* Frosted Skill Evidence Card */}
          <div className="rounded-2xl border border-white/70 bg-white/95 p-6 shadow-xl backdrop-blur-md dark:border-zinc-700/70 dark:bg-zinc-900/95">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Skill evidence
            </p>
            <h3 className="mt-1 text-lg font-semibold text-foreground">Your experience, connected.</h3>

            <div className="mt-4 rounded-xl bg-muted p-4 dark:bg-zinc-800/80">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Accessible React interfaces
              </p>
              <blockquote className="mt-2 text-sm font-medium leading-relaxed text-foreground">
                “Built keyboard navigation for a React component library.”
              </blockquote>
              <p className="mt-2 text-[11px] text-muted-foreground">From your resume</p>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-muted-foreground">Requirement supported</span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                Strong match
              </span>
            </div>
          </div>

          {/* Right Copy */}
          <div className="text-foreground">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/75">
              Evidence, not guesswork
            </p>
            <h2
              id="evidence-heading"
              className="mt-3 text-3xl font-medium leading-tight tracking-[-0.035em] sm:text-4xl"
            >
              Know what’s working. See what’s next.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-foreground/80">
              SkillSync connects the details in your resume to the requirements in a real job, so you can make
              decisions with context.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm font-medium text-foreground">
              {[
                "See the evidence behind each match",
                "Spot gaps worth your attention",
                "Build on the experience you already have",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <Check className="size-4 shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 5. Tools for the whole journey */}
      <section
        id="tools"
        className="mx-auto max-w-5xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
        aria-labelledby="tools-heading"
      >
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          More than a match
        </p>
        <h2
          id="tools-heading"
          className="mt-3 text-3xl font-medium tracking-[-0.035em] text-foreground sm:text-4xl"
        >
          Tools for the whole journey.
        </h2>
        <p className="mt-2.5 text-sm text-muted-foreground">
          Move from insight to action, with your work organized in one place.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {journeyTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.title}
                to={tool.to}
                className="group flex min-h-[172px] flex-col justify-between rounded-2xl bg-muted p-5 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-center justify-between">
                  <Icon className="size-6 text-foreground" aria-hidden="true" />
                  <ArrowUpRight
                    className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-6">
                  <h3 className="text-sm font-semibold text-foreground">{tool.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{tool.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 6. Closing CTA with interactive Gemini-style flowing gradient aura */}
      <ClosingAuraCta />

      {/* 7. Dark Editorial Footer */}
      <footer role="contentinfo" className="relative overflow-hidden rounded-t-[20px] bg-[#0B0B0C] text-zinc-100">
        <div className="relative z-10 mx-auto max-w-5xl px-4 pb-10 pt-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <Link to="/" aria-label="SkillSync home" className="inline-flex min-h-10 items-center">
                <BrandLogo className="!text-white" />
              </Link>
              <p className="mt-3 max-w-[210px] text-xs leading-5 text-zinc-400">
                A clearer path from experience to opportunity.
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Explore</p>
              <ul className="mt-3 space-y-2 text-xs text-zinc-300">
                <li>
                  <a href="#how-it-works" className="hover:text-white">
                    How it works
                  </a>
                </li>
                <li>
                  <a href="#tools" className="hover:text-white">
                    Career tools
                  </a>
                </li>
                <li>
                  <Link to="/signup" className="hover:text-white">
                    Get started
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Account</p>
              <ul className="mt-3 space-y-2 text-xs text-zinc-300">
                <li>
                  <Link to="/login" className="hover:text-white">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link to="/signup" className="hover:text-white">
                    Create account
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Legal</p>
              <ul className="mt-3 space-y-2 text-xs text-zinc-300">
                <li>
                  <Link to="/privacy-policy" className="hover:text-white">
                    Privacy policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-white">
                    Terms of service
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <p
            aria-hidden="true"
            className="pointer-events-none mt-10 select-none text-4xl font-semibold leading-none tracking-[-0.04em] text-white/[0.04] sm:text-6xl"
          >
            Make your next move with evidence.
          </p>

          <div className="mt-6 flex flex-col justify-between gap-3 border-t border-white/10 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
            <p>© SkillSync. Make your next move with evidence.</p>
            <div className="flex items-center gap-5 text-zinc-300">
              <a
                href="https://www.instagram.com/skillsync.ai/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 hover:text-white focus-visible:outline-white"
              >
                <Instagram className="size-4" aria-hidden="true" />
                Instagram
              </a>
              <a href="mailto:mann@akyrastudios.com" className="inline-flex min-h-10 items-center hover:text-white focus-visible:outline-white">
                Contact Us
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
