import Link from "next/link";

import { BenchmarkSection } from "@/components/benchmark-section";
import { HeroChart } from "@/components/hero-chart";
import { LandingNavbar } from "@/components/landing-navbar";
import { SITE_URL } from "@/lib/site";

/* ─── Structured Data (SEO) ─── */

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "ForecastMe",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  description:
    "Demand forecasting software for ecommerce brands. Upload data, map columns automatically, and get actionable forecast insights.",
};

const organizationLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "ForecastMe",
  url: SITE_URL,
  logo: `${SITE_URL}/opengraph-image`,
  description:
    "Free demand forecasting for ecommerce: upload sales data, auto-map columns with AI, and get 30-day forecasts with confidence bands and inventory risk signals.",
};

const faqLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "What data format does ForecastMe accept?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "ForecastMe accepts CSV files with columns for date, product identifier (SKU/ASIN), and quantity sold. Additional columns like price, promotions, and stock levels are optional and auto-detected.",
      },
    },
    {
      "@type": "Question",
      name: "Does ForecastMe require a GPU?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "No. ForecastMe runs statistical forecasting models entirely on CPU. There are no GPU costs, no Python dependencies, and no infrastructure to manage.",
      },
    },
    {
      "@type": "Question",
      name: "How accurate are the forecasts?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "ForecastMe uses a Holt-Winters exponential smoothing ensemble that captures trend, seasonality, and level shifts. Accuracy depends on your data quality, but the model includes confidence bands so you can see the range of likely outcomes.",
      },
    },
    {
      "@type": "Question",
      name: "Is ForecastMe free to use?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. The free tier supports up to 50,000 rows, 30-day forecast horizons, and 4 forecast runs per month. Paid plans add higher limits, daily refresh cycles, and integrations.",
      },
    },
    {
      "@type": "Question",
      name: "How does AI column mapping work?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "When you upload a CSV, ForecastMe sends your column headers and a few sample rows to an AI model that identifies which columns map to date, SKU, quantity, and other fields. If AI is unavailable, a heuristic fallback handles the mapping automatically.",
      },
    },
    {
      "@type": "Question",
      name: "Do I need to be a data scientist?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "No. ForecastMe is designed for operators and business users. Upload a CSV, review auto-mapped columns, and run forecasts — no statistical knowledge required.",
      },
    },
    {
      "@type": "Question",
      name: "Do I need Jupyter notebooks or Python?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "No. Everything runs in your browser. There is no local setup, no command line, and no dependencies to install.",
      },
    },
    {
      "@type": "Question",
      name: "What makes this different from Excel?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "ForecastMe provides AI-powered column mapping, Holt-Winters statistical models, confidence bands, anomaly detection, and trend analysis — all automatic. Excel requires manual formula setup and has no built-in forecasting intelligence.",
      },
    },
    {
      "@type": "Question",
      name: "Is my data secure?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Data is stored in-memory only for your active session with a 30-minute TTL. Nothing is persisted to disk or shared with other users.",
      },
    },
  ],
};

/* ─── Data ─── */

const features = [
  {
    tag: "MAPPING",
    title: "AI column detection",
    body: "Headers and sample rows are analyzed to auto-map date, SKU, quantity, and business drivers. Confidence scores surface ambiguity before you commit.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="5" height="18" rx="1.5" />
        <rect x="10" y="3" width="5" height="18" rx="1.5" />
        <rect x="17" y="3" width="4" height="18" rx="1.5" />
        <circle cx="19" cy="5" r="2.5" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    tag: "COMPUTE",
    title: "CPU-only inference",
    body: "Holt-Winters ensemble runs in under 3 seconds on standard hardware. Zero GPU cost. Zero Python. Pure TypeScript statistical engine.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 2L4.5 13H12L11 22L19.5 11H12L13 2Z" />
      </svg>
    ),
  },
  {
    tag: "SIGNALS",
    title: "Actionable risk signals",
    body: "Trend direction, demand volatility, anomaly flags, and inventory coverage days — all computed automatically alongside your forecast.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="3,18 8,11 13,14 21,5" />
        <circle cx="21" cy="5" r="2.5" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
];

const steps = [
  { num: "01", title: "Upload", body: "Drop a CSV. Columns are auto-detected and mapped with AI assistance." },
  { num: "02", title: "Analyze", body: "Explore data quality, trends, seasonality, and anomalies instantly." },
  { num: "03", title: "Configure", body: "Select target SKU, forecast horizon, and model parameters." },
  { num: "04", title: "Forecast", body: "Get demand projections with confidence bands and risk signals." },
];

const useCases = [
  {
    industry: "Ecommerce Inventory",
    pain: "Overstock ties up cash. Stockouts lose sales.",
    solution: "Forecast demand at the SKU level with confidence bands to set optimal reorder points.",
    outcome: "Right-size inventory and reduce carrying costs without risking stockouts.",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <polyline points="3.27,6.96 12,12.01 20.73,6.96" />
        <line x1="12" y1="22.08" x2="12" y2="12" />
      </svg>
    ),
  },
  {
    industry: "D2C Brands",
    pain: "Seasonal demand swings catch teams off guard.",
    solution: "Detect seasonality patterns automatically and project demand spikes months ahead.",
    outcome: "Plan marketing spend and production cycles with lead time, not scrambling.",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2L2 7l10 5 10-5-10-5z" />
        <path d="M2 17l10 5 10-5" />
        <path d="M2 12l10 5 10-5" />
      </svg>
    ),
  },
  {
    industry: "Retail Operations",
    pain: "Replenishment cycles are reactive, not predictive.",
    solution: "Generate rolling forecasts with risk signals to trigger proactive reorders.",
    outcome: "Shift from firefighting to strategic inventory management.",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
        <line x1="8" y1="21" x2="16" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    ),
  },
];

const pricing = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    notes: "For early sellers validating demand",
    bullets: ["1 workspace", "Up to 50,000 rows", "30-day horizon", "4 runs / month", "CSV upload"],
    cta: "Start Free",
    href: "/sign-up",
    highlighted: false,
  },
  {
    name: "Pro",
    price: "—",
    period: "",
    notes: "For operators managing growth",
    bullets: ["Up to 1M rows", "Daily refresh", "90-day horizon", "Shopify sync", "Scenario planning"],
    cta: "Coming Soon",
    href: "",
    highlighted: false,
    comingSoon: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    notes: "Need higher accuracy? We build and run custom models on your data",
    bullets: [
      "Dedicated forecast analyst",
      "Custom models tuned for your dataset",
      "Best-in-class accuracy for your business",
      "Priority support",
      "White-glove onboarding",
    ],
    cta: "Get in Touch",
    href: "mailto:hello@forecastme.app",
    highlighted: true,
  },
];

const metrics = [
  { value: "2.3M+", label: "Rows processed" },
  { value: "<3s", label: "Avg runtime" },
  { value: "94%", label: "Mapping accuracy" },
  { value: "$0", label: "GPU cost" },
];

const whyPoints = [
  {
    title: "No data science team required",
    body: "Upload CSV, get forecasts. No specialized skills needed.",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <line x1="19" y1="8" x2="19" y2="14" />
        <line x1="22" y1="11" x2="16" y2="11" />
      </svg>
    ),
  },
  {
    title: "No notebooks or Python",
    body: "Everything runs in your browser. Zero setup.",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="4 17 10 11 4 5" />
        <line x1="12" y1="19" x2="20" y2="19" />
      </svg>
    ),
  },
  {
    title: "No GPU costs",
    body: "Holt-Winters on CPU in seconds. Your bill stays at zero.",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <line x1="6" y1="10" x2="6" y2="14" />
        <line x1="10" y1="10" x2="10" y2="14" />
        <line x1="14" y1="10" x2="14" y2="14" />
        <line x1="18" y1="10" x2="18" y2="14" />
      </svg>
    ),
  },
  {
    title: "Works in your browser",
    body: "Nothing to install, configure, or maintain.",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
  },
  {
    title: "AI-assisted column mapping",
    body: "Claude identifies your date, SKU, and quantity columns.",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2L2 7l10 5 10-5-10-5z" />
        <path d="M2 17l10 5 10-5" />
        <path d="M2 12l10 5 10-5" />
      </svg>
    ),
  },
  {
    title: "Ensemble statistical models",
    body: "Trend, seasonality, and confidence bands out of the box.",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 3v18h18" />
        <path d="M7 16l4-8 4 4 4-8" />
      </svg>
    ),
  },
];

const faqs = [
  {
    q: "What data format does ForecastMe accept?",
    a: "CSV files with columns for date, product identifier (SKU/ASIN), and quantity sold. Additional columns like price, promotions, and stock levels are optional and auto-detected.",
  },
  {
    q: "Does ForecastMe require a GPU?",
    a: "No. Statistical forecasting runs entirely on CPU. Zero GPU costs, no Python, no infrastructure to manage.",
  },
  {
    q: "How accurate are the forecasts?",
    a: "ForecastMe uses a Holt-Winters exponential smoothing ensemble that captures trend, seasonality, and level shifts. The model includes confidence bands so you can see the range of likely outcomes.",
  },
  {
    q: "Is ForecastMe free to use?",
    a: "Yes. The free tier supports up to 50,000 rows, 30-day horizons, and 4 runs per month. Paid plans add higher limits, daily refresh, and integrations.",
  },
  {
    q: "How does AI column mapping work?",
    a: "Column headers and sample rows are sent to an AI model that identifies date, SKU, and quantity fields. If AI is unavailable, a heuristic fallback handles the mapping automatically.",
  },
  {
    q: "Do I need to be a data scientist?",
    a: "No. ForecastMe is designed for operators and business users. Upload a CSV, review auto-mapped columns, and run forecasts — no statistical knowledge required.",
  },
  {
    q: "Do I need Jupyter notebooks or Python?",
    a: "No. Everything runs in your browser. No local setup, no command line, no dependencies.",
  },
  {
    q: "What makes this different from Excel?",
    a: "AI-powered column mapping, Holt-Winters statistical models, confidence bands, anomaly detection, and trend analysis — all automatic. No manual formula setup.",
  },
  {
    q: "Is my data secure?",
    a: "Data is stored in-memory only for your active session with a 30-minute TTL. Nothing is persisted to disk or shared with other users.",
  },
];

/* ─── Page ─── */

export default function Home() {
  return (
    <div className="grain relative min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      {/* ════════════ NAVBAR ════════════ */}
      <LandingNavbar />

      {/* ════════════ HERO ════════════ */}
      <section className="relative overflow-hidden pt-[72px]">
        {/* Background layers */}
        <div className="pointer-events-none absolute inset-0">
          {/* Orbs */}
          <div
            className="absolute -left-[15%] top-[5%] h-[600px] w-[600px] rounded-full bg-accent/[0.06] blur-[180px]"
            style={{ animation: "pulse-soft 10s ease-in-out infinite" }}
          />
          <div
            className="absolute -right-[10%] top-[20%] h-[400px] w-[400px] rounded-full bg-accent-indigo/[0.04] blur-[150px]"
            style={{ animation: "pulse-soft 12s ease-in-out infinite 3s" }}
          />
          <div
            className="absolute bottom-[10%] left-[30%] h-[500px] w-[500px] rounded-full bg-accent/[0.03] blur-[160px]"
            style={{ animation: "pulse-soft 14s ease-in-out infinite 6s" }}
          />

          {/* Grid */}
          <div className="dot-grid absolute inset-0" />

          {/* Background chart traces */}
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="none" fill="none">
            <path
              d="M0 600 C200 570, 400 500, 600 520 S900 400, 1100 380 S1300 310, 1440 260"
              stroke="url(#heroTrace1)" strokeWidth="1.2" opacity="0.15"
              style={{ animation: "hero-line-drift 14s ease-in-out infinite" }}
            />
            <path
              d="M0 480 C240 460, 480 510, 700 470 S960 400, 1200 410 S1380 360, 1440 340"
              stroke="url(#heroTrace2)" strokeWidth="0.8" opacity="0.08"
              style={{ animation: "hero-line-drift 18s ease-in-out infinite 4s" }}
            />
            <path
              d="M0 740 C300 720, 500 690, 720 700 S1000 660, 1200 630 S1380 600, 1440 570"
              stroke="url(#heroTrace1)" strokeWidth="0.6" opacity="0.06"
              style={{ animation: "hero-line-drift 20s ease-in-out infinite 2s" }}
            />
            <defs>
              <linearGradient id="heroTrace1" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#00e5a0" stopOpacity="0" />
                <stop offset="25%" stopColor="#00e5a0" stopOpacity="1" />
                <stop offset="75%" stopColor="#00e5a0" stopOpacity="1" />
                <stop offset="100%" stopColor="#00e5a0" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="heroTrace2" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#818cf8" stopOpacity="0" />
                <stop offset="30%" stopColor="#818cf8" stopOpacity="1" />
                <stop offset="70%" stopColor="#818cf8" stopOpacity="1" />
                <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Content */}
        <div className="relative mx-auto max-w-[1400px] px-6 lg:px-10">
          {/* Headline */}
          <div className="mx-auto max-w-[820px] pt-20 text-center md:pt-28">
            <div
              className="inline-flex items-center gap-2 rounded-full border border-accent/15 bg-accent/[0.04] px-4 py-1.5"
              style={{ animation: "fade-up 0.6s ease-out 0.1s both" }}
            >
              <div className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
              <span className="font-mono text-[11px] font-medium tracking-[0.08em] text-accent/80">
                DEMAND FORECASTING ENGINE
              </span>
            </div>

            <h1
              className="mt-8 font-[var(--font-sora)] text-[2.75rem] leading-[1.1] font-light tracking-[-0.035em] text-txt-1 md:text-[4rem] lg:text-[4.75rem]"
              style={{ animation: "fade-up 0.7s ease-out 0.2s both" }}
            >
              Fewer stockouts.
              <br />
              <span className="text-gradient font-normal">Less dead inventory.</span>
            </h1>

            <p
              className="mx-auto mt-6 max-w-[600px] text-[15px] leading-[1.7] text-txt-2 md:text-[17px]"
              style={{ animation: "fade-up 0.7s ease-out 0.35s both" }}
            >
              Upload your sales history CSV. Get demand forecasts with confidence bands in under 3 seconds — no data team, no pipeline, no Python. Built for operators who need answers, not infrastructure.
            </p>

            <div
              className="mt-9 flex flex-wrap items-center justify-center gap-3"
              style={{ animation: "fade-up 0.7s ease-out 0.5s both" }}
            >
              <Link href="/sign-up" className="btn-primary">
                Start forecasting
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
              <a href="#pricing" className="btn-secondary">View pricing</a>
            </div>
          </div>

          {/* Chart terminal — the centerpiece */}
          <div
            className="mx-auto mt-16 max-w-[1100px] md:mt-20"
            style={{ animation: "fade-up 0.8s ease-out 0.65s both" }}
          >
            <div className="gradient-border">
              <div className="chart-terminal rounded-[15px] p-4 md:p-6">
                {/* Terminal header bar */}
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <div className="h-2.5 w-2.5 rounded-full bg-txt-3/40" />
                      <div className="h-2.5 w-2.5 rounded-full bg-txt-3/40" />
                      <div className="h-2.5 w-2.5 rounded-full bg-accent/60" />
                    </div>
                    <div className="h-4 w-px bg-white/[0.06]" />
                    <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-txt-3">
                      forecast_demo.csv
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                    <span className="font-mono text-[10px] tracking-[0.06em] text-txt-3">LIVE</span>
                  </div>
                </div>
                <HeroChart />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom fade into metrics */}
        <div className="relative mt-20 border-t border-[var(--border-subtle)]">
          <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-accent/10 to-transparent" />
          <div
            className="mx-auto grid max-w-[1100px] grid-cols-2 gap-8 px-6 py-14 md:grid-cols-4 lg:px-10"
            style={{ animation: "fade-in 0.6s ease-out 1s both" }}
          >
            {metrics.map((m, i) => (
              <div key={m.label} className="relative text-center">
                {i > 0 && (
                  <div className="absolute -left-4 top-1/2 hidden h-8 w-px -translate-y-1/2 bg-gradient-to-b from-transparent via-[var(--border-subtle)] to-transparent md:block" />
                )}
                <p className="font-[var(--font-sora)] text-2xl font-semibold tracking-[-0.02em] text-txt-1 md:text-3xl">
                  {m.value}
                </p>
                <p className="mt-1.5 font-mono text-[11px] tracking-[0.06em] text-txt-3">
                  {m.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════ FEATURES ════════════ */}
      <section id="features" className="relative border-t border-[var(--border-subtle)]">
        <div className="pointer-events-none absolute right-0 top-0 h-[400px] w-[400px] rounded-full bg-accent/[0.02] blur-[140px]" />
        <div className="mx-auto max-w-[1100px] px-6 py-24 lg:px-10 lg:py-32">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-lg">
              <span className="font-mono text-[11px] font-medium tracking-[0.1em] text-accent">
                CAPABILITIES
              </span>
              <h2 className="mt-4 font-[var(--font-sora)] text-[1.75rem] leading-[1.2] font-light tracking-[-0.025em] text-txt-1 md:text-[2.25rem]">
                Intelligence without
                <br className="hidden md:block" />
                infrastructure overhead
              </h2>
            </div>
            <p className="max-w-sm text-[14px] leading-[1.7] text-txt-2">
              Statistical models that run on any hardware, with AI that handles the grunt work of data preparation.
            </p>
          </div>

          <div className="mt-16 grid gap-5 md:grid-cols-3">
            {features.map((f) => (
              <article
                key={f.title}
                className="card-hover group relative overflow-hidden rounded-2xl bg-surface-1 p-7"
              >
                {/* Top accent line */}
                <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/15 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                {/* Corner glow */}
                <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-accent/[0.04] blur-[40px] transition-opacity duration-500 group-hover:opacity-100 opacity-0" />

                <div className="relative">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-2 text-accent transition group-hover:bg-accent/10">
                    {f.icon}
                  </div>
                  <div className="mt-1.5 font-mono text-[10px] tracking-[0.1em] text-txt-3">{f.tag}</div>
                  <h3 className="mt-3 font-[var(--font-sora)] text-[17px] font-medium tracking-[-0.01em] text-txt-1">
                    {f.title}
                  </h3>
                  <p className="mt-2.5 text-[14px] leading-[1.65] text-txt-2">{f.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════ HOW IT WORKS ════════════ */}
      <section id="how-it-works" className="border-t border-[var(--border-subtle)] bg-surface-1/20">
        <div className="mx-auto max-w-[1100px] px-6 py-24 lg:px-10 lg:py-32">
          <div className="text-center">
            <span className="font-mono text-[11px] font-medium tracking-[0.1em] text-accent">
              WORKFLOW
            </span>
            <h2 className="mt-4 font-[var(--font-sora)] text-[1.75rem] leading-[1.2] font-light tracking-[-0.025em] text-txt-1 md:text-[2.25rem]">
              CSV to forecast in four steps
            </h2>
          </div>

          <div className="relative mt-20">
            {/* Connecting line */}
            <div className="absolute left-0 right-0 top-5 hidden h-px md:block" style={{ background: "linear-gradient(90deg, transparent, rgba(0,229,160,0.12) 20%, rgba(0,229,160,0.12) 80%, transparent)" }} />

            <div className="grid gap-10 md:grid-cols-4 md:gap-6">
              {steps.map((step, i) => (
                <div key={step.num} className="relative text-center" style={{ animation: `fade-up 0.6s ease-out ${0.1 + i * 0.1}s both` }}>
                  <div className="relative z-10 mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-accent/20 bg-surface-2 font-mono text-[13px] font-medium text-accent">
                    {step.num}
                  </div>
                  <h3 className="mt-5 font-[var(--font-sora)] text-[15px] font-semibold tracking-[-0.01em] text-txt-1">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-[1.6] text-txt-2">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ════════════ USE CASES ════════════ */}
      <section className="border-t border-[var(--border-subtle)] bg-surface-1/10">
        <div className="mx-auto max-w-[1100px] px-6 py-24 lg:px-10 lg:py-32">
          <div className="text-center">
            <span className="font-mono text-[11px] font-medium tracking-[0.1em] text-accent">
              USE CASES
            </span>
            <h2 className="mt-4 font-[var(--font-sora)] text-[1.75rem] leading-[1.2] font-light tracking-[-0.025em] text-txt-1 md:text-[2.25rem]">
              Built for teams who ship
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-[15px] text-txt-2">
              From ecommerce operators to retail planners, ForecastMe fits into your workflow.
            </p>
          </div>

          <div className="mt-16 grid gap-6 lg:grid-cols-3">
            {useCases.map((useCase) => (
              <div
                key={useCase.industry}
                className="group relative rounded-xl border border-[var(--border-subtle)] bg-surface-1/60 p-6 transition-all duration-300 hover:border-accent/15 hover:bg-surface-1"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10 text-accent">
                  {useCase.icon}
                </div>
                <h3 className="mt-5 font-[var(--font-sora)] text-[16px] font-semibold tracking-[-0.01em] text-txt-1">
                  {useCase.industry}
                </h3>
                <div className="mt-4 space-y-3">
                  <div>
                    <span className="text-[11px] font-medium uppercase tracking-wider text-txt-3">Challenge</span>
                    <p className="mt-1 text-[13px] leading-[1.6] text-txt-2">{useCase.pain}</p>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium uppercase tracking-wider text-accent/70">Solution</span>
                    <p className="mt-1 text-[13px] leading-[1.6] text-txt-2">{useCase.solution}</p>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium uppercase tracking-wider text-txt-3">Outcome</span>
                    <p className="mt-1 text-[13px] leading-[1.6] text-txt-1">{useCase.outcome}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════ DATA STORY ════════════ */}
      <section className="border-t border-[var(--border-subtle)]">
        <div className="mx-auto max-w-[1100px] px-6 py-24 lg:px-10 lg:py-32">
          <div className="text-center">
            <span className="font-mono text-[11px] font-medium tracking-[0.1em] text-accent">
              HOW IT WORKS
            </span>
            <h2 className="mt-4 font-[var(--font-sora)] text-[1.75rem] leading-[1.2] font-light tracking-[-0.025em] text-txt-1 md:text-[2.25rem]">
              From raw data to actionable forecasts
            </h2>
          </div>

          <div className="mt-16 flex flex-col items-center gap-4 lg:flex-row lg:gap-0">
            {/* Step 1: Raw CSV */}
            <div className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-1/60 p-5">
              <div className="flex items-center gap-2 text-txt-3">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                  <polyline points="14,2 14,8 20,8" />
                </svg>
                <span className="text-[11px] font-medium uppercase tracking-wider">Your CSV</span>
              </div>
              <div className="mt-3 space-y-1 font-mono text-[11px] text-txt-2">
                <div className="flex gap-4"><span className="text-txt-3">date</span><span className="text-txt-3">sku</span><span className="text-txt-3">qty</span></div>
                <div className="flex gap-4"><span>2024-01</span><span>ABC-123</span><span>142</span></div>
                <div className="flex gap-4"><span>2024-02</span><span>ABC-123</span><span>156</span></div>
                <div className="flex gap-4 text-txt-3">...</div>
              </div>
            </div>

            {/* Arrow */}
            <div className="flex h-8 w-8 shrink-0 items-center justify-center text-accent/50 lg:rotate-0 rotate-90">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </div>

            {/* Step 2: Mapped Columns */}
            <div className="flex-1 rounded-xl border border-accent/20 bg-accent/5 p-5">
              <div className="flex items-center gap-2 text-accent">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
                <span className="text-[11px] font-medium uppercase tracking-wider">AI Mapped</span>
              </div>
              <div className="mt-3 space-y-2 text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="text-txt-2">date → </span>
                  <span className="rounded bg-accent/10 px-2 py-0.5 text-accent">Date Column</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-txt-2">sku → </span>
                  <span className="rounded bg-accent/10 px-2 py-0.5 text-accent">SKU Column</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-txt-2">qty → </span>
                  <span className="rounded bg-accent/10 px-2 py-0.5 text-accent">Quantity</span>
                </div>
              </div>
            </div>

            {/* Arrow */}
            <div className="flex h-8 w-8 shrink-0 items-center justify-center text-accent/50 lg:rotate-0 rotate-90">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </div>

            {/* Step 3: Forecast Output */}
            <div className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-1/60 p-5">
              <div className="flex items-center gap-2 text-txt-3">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M3 3v18h18" />
                  <path d="M7 16l4-8 4 4 4-8" />
                </svg>
                <span className="text-[11px] font-medium uppercase tracking-wider">Forecast</span>
              </div>
              <div className="mt-3 space-y-2 text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="text-txt-2">30-day projection</span>
                  <span className="text-txt-1 font-medium">+12%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-txt-2">Confidence band</span>
                  <span className="text-txt-1 font-medium">±8%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-txt-2">Trend</span>
                  <span className="text-accent">↗ Upward</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════ WHY FORECASTME ════════════ */}
      <section className="relative border-t border-[var(--border-subtle)]">
        <div className="pointer-events-none absolute left-0 top-1/2 h-[500px] w-[500px] -translate-y-1/2 rounded-full bg-accent/[0.02] blur-[160px]" />
        <div className="mx-auto max-w-[1100px] px-6 py-24 lg:px-10 lg:py-32">
          <div className="text-center">
            <span className="font-mono text-[11px] font-medium tracking-[0.1em] text-accent">
              WHY FORECASTME
            </span>
            <h2 className="mt-4 font-[var(--font-sora)] text-[1.75rem] leading-[1.2] font-light tracking-[-0.025em] text-txt-1 md:text-[2.25rem]">
              What you don&apos;t need
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] text-txt-2">
              No specialists. No infrastructure. No vendor lock-in. Just your data and answers.
            </p>
          </div>

          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {whyPoints.map((point) => (
              <div
                key={point.title}
                className="group relative rounded-xl border border-[var(--border-subtle)] bg-surface-1/60 p-6 transition-all duration-300 hover:border-accent/10 hover:bg-surface-1"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-accent/70 transition group-hover:text-accent group-hover:bg-accent/10">
                    {point.icon}
                  </div>
                  <div>
                    <h3 className="font-[var(--font-sora)] text-[14px] font-semibold tracking-[-0.01em] text-txt-1">
                      {point.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-[1.6] text-txt-2">{point.body}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <BenchmarkSection />

      {/* ════════════ PRICING ════════════ */}
      <section id="pricing" className="border-t border-[var(--border-subtle)] bg-surface-1/20">
        <div className="mx-auto max-w-[1100px] px-6 py-24 lg:px-10 lg:py-32">
          <div className="text-center">
            <span className="font-mono text-[11px] font-medium tracking-[0.1em] text-accent">
              PRICING
            </span>
            <h2 className="mt-4 font-[var(--font-sora)] text-[1.75rem] leading-[1.2] font-light tracking-[-0.025em] text-txt-1 md:text-[2.25rem]">
              Built for unit economics
            </h2>
            <p className="mt-3 text-[15px] text-txt-2">
              Start free. Scale when forecast depth and refresh speed matter.
            </p>
          </div>

          <div className="mt-14 grid gap-5 lg:grid-cols-3">
            {pricing.map((plan) => {
              const isComingSoon = "comingSoon" in plan && plan.comingSoon;
              return (
              <article
                key={plan.name}
                className={`relative rounded-2xl p-7 transition-all ${plan.highlighted
                  ? "border border-accent/20 bg-surface-2 shadow-[0_0_50px_rgba(0,229,160,0.06)] lg:scale-[1.02]"
                  : "border border-[var(--border-subtle)] bg-surface-1"
                  } ${isComingSoon ? "opacity-60" : ""}`}
              >
                {plan.highlighted && (
                  <span className="absolute -top-3 left-7 rounded-md bg-accent px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.04em] text-void">
                    RECOMMENDED
                  </span>
                )}

                <p className="font-mono text-[11px] font-medium tracking-[0.1em] text-txt-3">
                  {plan.name.toUpperCase()}
                </p>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="font-[var(--font-sora)] text-[2.5rem] font-light tracking-[-0.03em] text-txt-1">
                    {plan.price}
                  </span>
                  {plan.period && <span className="text-[14px] text-txt-3">{plan.period}</span>}
                </div>
                <p className="mt-2.5 text-[14px] text-txt-2">{plan.notes}</p>

                <ul className="mt-7 space-y-3">
                  {plan.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-center gap-3 text-[14px] text-txt-2">
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="shrink-0 text-accent/50">
                        <path d="M3 8.5l3.5 3L13 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {bullet}
                    </li>
                  ))}
                </ul>

                {isComingSoon ? (
                  <span className="mt-8 block w-full cursor-not-allowed rounded-xl border border-[var(--border-default)] py-3 text-center text-[14px] font-semibold text-txt-3">
                    {plan.cta}
                  </span>
                ) : (
                  <a
                    href={plan.href}
                    className={`mt-8 block w-full rounded-xl py-3 text-center text-[14px] font-semibold transition ${plan.highlighted
                      ? "bg-accent text-void hover:bg-[#00f0aa]"
                      : "border border-[var(--border-default)] text-txt-1 hover:border-accent/20 hover:bg-accent/[0.03]"
                      }`}
                  >
                    {plan.cta}
                  </a>
                )}
              </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ════════════ FAQ ════════════ */}
      <section id="faq" className="border-t border-[var(--border-subtle)]">
        <div className="mx-auto max-w-[760px] px-6 py-24 lg:px-10 lg:py-32">
          <div className="text-center">
            <span className="font-mono text-[11px] font-medium tracking-[0.1em] text-accent">
              FAQ
            </span>
            <h2 className="mt-4 font-[var(--font-sora)] text-[1.75rem] leading-[1.2] font-light tracking-[-0.025em] text-txt-1 md:text-[2.25rem]">
              Frequently asked questions
            </h2>
          </div>

          <div className="faq-list mt-14 space-y-2">
            {faqs.map((faq) => (
              <details key={faq.q} className="faq-item group">
                <summary className="faq-summary">
                  <span className="text-[14px] font-medium text-txt-1 md:text-[15px]">{faq.q}</span>
                  <svg className="faq-chevron" width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </summary>
                <div className="faq-answer">
                  <p className="text-[14px] leading-[1.7] text-txt-2">{faq.a}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════ CTA ════════════ */}
      <section className="border-t border-[var(--border-subtle)] bg-surface-1/20">
        <div className="relative mx-auto max-w-[1100px] overflow-hidden px-6 py-24 lg:px-10 lg:py-32">
          <div className="pointer-events-none absolute left-1/2 top-0 h-[300px] w-[500px] -translate-x-1/2 rounded-full bg-accent/[0.04] blur-[140px]" />

          <div className="relative text-center">
            <h2 className="font-[var(--font-sora)] text-[1.75rem] font-light tracking-[-0.025em] text-txt-1 md:text-[2.75rem]">
              Start building your
              <br className="hidden md:block" />
              forecast stack today
            </h2>
            <p className="mx-auto mt-4 max-w-md text-[15px] text-txt-2">
              Free to start. Layer integrations and automation as your business scales.
            </p>
            <div className="mt-8">
              <Link href="/sign-up" className="btn-primary">
                Build your first forecast
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════ FOOTER ════════════ */}
      <footer className="border-t border-[var(--border-subtle)]">
        <div className="mx-auto max-w-[1100px] px-6 py-10 lg:px-10">
          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <div className="flex items-center gap-2.5">
              <div className="flex h-5 w-5 items-center justify-center rounded bg-accent/10">
                <div className="h-1.5 w-1.5 rounded-[2px] bg-accent" />
              </div>
              <span className="text-[12px] font-medium text-txt-3">ForecastMe</span>
            </div>
            <nav className="flex items-center gap-6">
              {["Features", "Benchmarks", "Pricing", "FAQ"].map((label) => (
                <a
                  key={label}
                  href={`#${label.toLowerCase()}`}
                  className="text-[12px] text-txt-3 transition hover:text-txt-2"
                >
                  {label}
                </a>
              ))}
            </nav>
            <p className="font-mono text-[11px] text-txt-3">
              &copy; {new Date().getFullYear()} ForecastMe
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
