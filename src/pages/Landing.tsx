import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/hooks/use-theme";
import {
  SiGooglegemini,
  SiInstagram,
  SiMessenger,
  SiMeta,
  SiOpenai,
  SiShopify,
  SiWhatsapp,
} from "react-icons/si";
import {
  Check,
  Sparkles,
  Shield,
  Zap,
  MessageSquare,
  Workflow,
  CreditCard,
  Star,
  ArrowRight,
  Sun,
  Moon,
  BarChart3,
  Database,
  PlugZap,
  Bot,
  X,
  Globe,
} from "lucide-react";

const features = [
  {
    title: "Omnichannel Inbox",
    description: "WhatsApp, Instagram, Messenger, Shopify, and website conversations in one realtime workspace.",
    icon: MessageSquare,
  },
  {
    title: "AI Sales + Support Copilot",
    description: "Auto / Assist / Human modes with grounded replies, citations, and escalation-ready outputs.",
    icon: Bot,
  },
  {
    title: "Customer CRM",
    description: "Customer profiles, notes, conversation deep links, and faster handoff between agents.",
    icon: Workflow,
  },
  {
    title: "Marketing Performance",
    description: "Ads overview, Meta attribution windows, campaign trends, and ROAS tracking.",
    icon: BarChart3,
  },
  {
    title: "Shopify Intelligence",
    description: "Sync products/orders, rank in-stock products, and support image-to-product matching.",
    icon: PlugZap,
  },
  {
    title: "Secure Operations",
    description: "Tenant scope controls, RBAC checks, compliance workflows, and audit-ready platform controls.",
    icon: Shield,
  },
];

const platformBlocks = [
  {
    title: "Sales & Conversations",
    icon: MessageSquare,
    points: [
      "Realtime omnichannel inbox with platform filters and search",
      "AI mode switching: auto, assist, human",
      "Manual + templated messaging workflows",
      "Customer profile, notes, and conversation shortcuts",
      "Escalation tickets and policy-driven human handoff",
      "Socket-based live refresh for active teams",
    ],
  },
  {
    title: "Marketing & Commerce",
    icon: BarChart3,
    points: [
      "Broadcast campaigns with delivery performance",
      "Meta Ads analytics: spend, CTR, CPC, ROAS, trends",
      "Ads overview plus TikTok-ready growth surface",
      "Checkout orchestration and transactional templates",
      "Abandoned cart recovery scheduling and nudges",
      "Upsell planning APIs for pre/post purchase",
    ],
  },
  {
    title: "AI & Data Engine",
    icon: Sparkles,
    points: [
      "Multi-provider AI: OpenAI, Gemini, DeepSeek",
      "Playbook-grounded response generation",
      "RAG knowledge base with chunk CRUD and retrieval",
      "WhatsApp image ingestion + visual product matching",
      "Inventory-aware product intelligence and handle links",
      "Confidence, intent, citations, and escalation outputs",
    ],
  },
  {
    title: "Integrations & Governance",
    icon: Shield,
    points: [
      "Connector health: Shopify, Meta, WhatsApp",
      "Shopify sync trigger, retry, status, logs, manual pull",
      "WhatsApp runtime sessions, QR auth, groups, test send",
      "Meta scope-aware token validation",
      "Tenant scope probe and RBAC permission checks",
      "Compliance actions and accounting reconciliation",
    ],
  },
];

const integrations = [
  "Shopify",
  "WhatsApp",
  "Meta Ads",
  "Instagram",
  "Facebook Messenger",
  "OpenAI",
  "Gemini",
  "DeepSeek",
  "RAG Knowledge Base",
  "Realtime Sockets",
];

const integrationTicker = [
  { name: "Meta", icon: SiMeta, iconClass: "text-blue-600" },
  { name: "Facebook Messenger", icon: SiMessenger, iconClass: "text-blue-500" },
  { name: "Instagram", icon: SiInstagram, iconClass: "text-pink-500" },
  { name: "Shopify", icon: SiShopify, iconClass: "text-emerald-700" },
  { name: "Custom-Code Websites", icon: Globe, iconClass: "text-violet-600" },
  { name: "OpenAI", icon: SiOpenai, iconClass: "text-emerald-600" },
  { name: "Gemini", icon: SiGooglegemini, iconClass: "text-sky-500" },
];

const tiers = [
  {
    name: "Starter",
    price: "$25",
    after_offer: "$15",
    description: "For new stores launching their first omnichannel sales workflow.",
    highlights: [
      "Unlimited monthly conversations",
      "2 channels (WhatsApp + Messenger)",
      "2 team seats",
      "Shopify sync and catalog support",
      "Core dashboard and conversation metrics",
      "Basic support + onboarding",
    ],
    badge: "",
    cta: "Start Starter",
    href: "/signup",
    not_included: ["AI API Key"],
  },
  {
    name: "Growth",
    price: "$30",
    description: "For growing teams scaling conversion and retention across channels.",
    highlights: [
      "Unlimited monthly conversations",
      "All channels + broadcast campaigns",
      "Unlimited team seats",
      "Shopify sync and catalog support",
      "Core dashboard and conversation metrics",
      "Meta Ads analytics + attribution views",
      "Abandoned cart recovery automation",
      "Dedicated Account Manager",

    ],
    badge: "Most popular",
    cta: "Start Growth",
    href: "/signup",
    not_included: ["AI API Key"],
  },
  {
    name: "Enterprise",
    price: "Custom",
    description: "Everything in Growth, plus custom features and enterprise controls. Contact us to know more.",
    highlights: [
      "Everything in Growth plan",
      "Custom features based on your workflow",
      "Advanced RBAC + tenant controls",
      "Security review + compliance support",
      "Private infrastructure options",
      "Dedicated success + technical account manager",
      "24/7 support with dedicated SLAs",
      "Custom onboarding and training programs",
      "Early access to new features and beta programs",
      "Custom contract and flexible billing options",
    ],
    badge: "Contact us",
    cta: "Contact to know more",
    href: "/login",
    not_included: [],
  },
];

const testimonials = [
  {
    quote: "We replaced 5 moderators with just 1 using AI auto mode. Game changer.",
    name: "Nour, DTC Fashion",
    rating: 5,
  },
  {
    quote: "The unified inbox replaced 4 different tools and cut our response time in half.",
    name: "Ahmed, Electronics",
    rating: 5,
  },
  {
    quote: "AI suggestions feel like having a senior sales rep in every conversation.",
    name: "Sara, Beauty Brand",
    rating: 5,
  },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 text-foreground dark:bg-background">
      <style>{`
        @keyframes float {\n  0%,100% { transform: translateY(0); }\n  50% { transform: translateY(-12px); }\n}
        @keyframes fadeUp {\n  from { opacity: 0; transform: translateY(16px); }\n  to { opacity: 1; transform: translateY(0); }\n}
        @keyframes marquee {\n  0% { transform: translateX(0); }\n  100% { transform: translateX(-50%); }\n}
      `}</style>

      <div className="relative overflow-hidden">
        <div
          className="absolute -top-40 right-[-10%] h-[360px] w-[360px] rounded-full bg-gradient-to-br from-amber-200 via-orange-200 to-rose-200 blur-3xl opacity-60 dark:from-amber-500/20 dark:via-orange-500/10 dark:to-rose-500/10 dark:opacity-40"
          style={{ animation: "float 12s ease-in-out infinite" }}
        />
        <div
          className="absolute top-40 left-[-12%] h-[280px] w-[280px] rounded-full bg-gradient-to-tr from-blue-200 via-sky-200 to-emerald-100 blur-3xl opacity-60 dark:from-blue-500/20 dark:via-sky-500/10 dark:to-emerald-500/10 dark:opacity-40"
          style={{ animation: "float 14s ease-in-out infinite" }}
        />

        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
          <Link href="/">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-foreground text-background shadow-lg shadow-black/10 dark:shadow-black/40">
                <Zap className="h-6 w-6" />
              </div>
              <div>
                <p className="text-lg font-bold tracking-tight">ChatFlow</p>
                <p className="text-xs text-muted-foreground">Omnichannel Sales OS</p>
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#platform" className="hover:text-foreground">Platform</a>
            <a href="#pricing" className="hover:text-foreground">Pricing</a>
            <a href="#security" className="hover:text-foreground">Security</a>
            <a href="#faq" className="hover:text-foreground">FAQ</a>
          </nav>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              className="rounded-full"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button asChild variant="ghost" className="rounded-full">
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild className="rounded-full">
              <Link href="/signup">Start Monthly</Link>
            </Button>
          </div>
        </header>

        <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 pb-16 pt-8 md:pt-16">
          <section className="grid items-center gap-10 md:grid-cols-[1.1fr_0.9fr]" style={{ animation: "fadeUp 0.9s ease-out" }}>
            <div className="space-y-6">
              <Badge className="w-fit rounded-full bg-card text-muted-foreground border border-border shadow-sm">
                Built for revenue teams in modern ecommerce
              </Badge>
              <h1 className="text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
                Sell faster across every channel with one AI-powered sales platform.
              </h1>
              <p className="text-lg text-muted-foreground">
                ChatFlow combines omnichannel inbox, CRM, marketing analytics, Shopify intelligence, and AI automation so your team closes more deals with less operational drag.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Button asChild className="rounded-full">
                  <Link href="/signup">
                    Start monthly plan
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="rounded-full">
                  <Link href="/dashboard">Explore demo</Link>
                </Button>
              </div>
              <div className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" />
                  Realtime inbox + AI modes (Auto / Assist / Human)
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" />
                  Shopify + Meta + WhatsApp connectors
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" />
                  RAG knowledge base + image product matching
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" />
                  Governance: RBAC, scope checks, compliance tools
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 -z-10 rounded-[32px] bg-gradient-to-br from-primary/20 via-primary/5 to-transparent opacity-80 dark:from-primary/30 dark:via-primary/10" />
              <div className="rounded-[32px] border border-border bg-card p-6 text-card-foreground shadow-xl shadow-black/10 dark:shadow-black/40">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">Live Revenue Room</p>
                  <Badge className="rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">Online</Badge>
                </div>
                <div className="mt-6 space-y-4">
                  {[
                    { name: "Ahmed Ali", channel: "WhatsApp", value: "$180" },
                    { name: "Sara Mahmoud", channel: "Instagram", value: "$95" },
                    { name: "Nour El-Din", channel: "Website", value: "$220" },
                  ].map((item) => (
                    <div key={item.name} className="flex items-center justify-between rounded-2xl bg-muted/60 px-4 py-3 dark:bg-muted/30">
                      <div>
                        <p className="text-sm font-semibold">{item.name}</p>
                        <p className="text-xs text-muted-foreground">{item.channel} cart recovery</p>
                      </div>
                      <div className="text-sm font-semibold text-emerald-600 dark:text-emerald-300">{item.value}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-muted/60 px-4 py-3 dark:bg-muted/30">
                    <p className="text-xs uppercase text-muted-foreground">Recovered this week</p>
                    <p className="text-2xl font-semibold">$8,420</p>
                  </div>
                  <div className="rounded-2xl bg-muted/60 px-4 py-3 dark:bg-muted/30">
                    <p className="text-xs uppercase text-muted-foreground">AI handled</p>
                    <p className="text-2xl font-semibold">72%</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between rounded-2xl bg-muted/60 px-4 py-3 dark:bg-muted/30">
                  <div>
                    <p className="text-xs uppercase text-muted-foreground">Active engine</p>
                    <p className="text-sm font-semibold">RAG + Multi-provider AI + Realtime events</p>
                  </div>
                  <CreditCard className="h-8 w-8 text-emerald-600 dark:text-emerald-300" />
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-4" style={{ animation: "fadeUp 0.95s ease-out" }}>
            <div className="space-y-2">
              <p className="text-center text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Integrates With Your Stack
              </p>
            </div>
            <div className="relative overflow-hidden rounded-3xl border border-border bg-card/90 p-2 shadow-sm">
              <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-14 bg-gradient-to-r from-card to-transparent" />
              <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-14 bg-gradient-to-l from-card to-transparent" />
              <div
                className="flex w-max items-center gap-3 py-2"
                style={{ animation: "marquee 24s linear infinite" }}
              >
                {[...integrationTicker, ...integrationTicker].map((item, index) => (
                  <div
                    key={`${item.name}-${index}`}
                    className="flex items-center gap-2 rounded-2xl border border-border bg-background/80 px-4 py-2 text-sm font-medium text-foreground whitespace-nowrap"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted/80">
                      <item.icon className={`h-4 w-4 ${item.iconClass}`} />
                    </span>
                    <span>{item.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section id="features" className="space-y-10" style={{ animation: "fadeUp 1s ease-out" }}>
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-semibold">One platform for every revenue moment.</h2>
              <p className="text-muted-foreground">
                Built to replace disconnected tools across support, sales, marketing, and commerce operations, from frontline conversations to automation APIs and governance controls.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div key={feature.title} className="rounded-3xl border border-border bg-card p-6 shadow-sm">
                  <feature.icon className="h-6 w-6 text-foreground" />
                  <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{feature.description}</p>
                </div>
              ))}
            </div>

            <div id="platform" className="space-y-6 rounded-3xl border border-border bg-card/60 p-6 md:p-8">
              <h3 className="text-2xl font-semibold">Capabilities by layer</h3>
              <div className="grid gap-6 md:grid-cols-2">
                {platformBlocks.map((block) => (
                  <div key={block.title} className="rounded-3xl border border-border bg-card p-6 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-muted p-2">
                        <block.icon className="h-5 w-5 text-foreground" />
                      </div>
                      <h3 className="text-lg font-semibold">{block.title}</h3>
                    </div>
                    <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                      {block.points.map((point) => (
                        <li key={point} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* <section className="space-y-6" style={{ animation: "fadeUp 1.08s ease-out" }}>
            <div className="grid gap-8 rounded-3xl border border-border bg-card p-8 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <h3 className="text-2xl font-semibold">Connected with your stack out of the box.</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Launch fast with channels, AI providers, and analytics-ready data pipelines already integrated.
                </p>
              </div>
              <Database className="h-10 w-10 text-muted-foreground" />
              <div className="md:col-span-2 flex flex-wrap gap-2">
                {integrations.map((item) => (
                  <Badge key={item} className="rounded-full bg-muted text-muted-foreground border border-border">
                    {item}
                  </Badge>
                ))}
              </div>
            </div>
          </section> */}

          <section id="pricing" className="space-y-8" style={{ animation: "fadeUp 1.1s ease-out" }}>
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-semibold">Simple monthly pricing.</h2>
              <p className="text-muted-foreground">Start today. Upgrade when you grow.</p>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {tiers.map((tier) => (
                <div
                  key={tier.name}
                  className={`relative overflow-hidden rounded-3xl border bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                    tier.badge === "Most popular"
                      ? "border-primary/50 shadow-primary/10"
                      : "border-border"
                  }`}
                >
                  {tier.badge === "Most popular" ? (
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary/70 via-primary to-primary/70" />
                  ) : null}
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">{tier.name}</h3>
                    {tier.badge ? (
                      <Badge
                        className={`rounded-full ${
                          tier.badge === "Most popular"
                            ? "bg-primary text-primary-foreground"
                            : "bg-foreground text-background"
                        }`}
                      >
                        {tier.badge}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{tier.description}</p>
                  {tier.after_offer ? (
                    <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                      <div className="flex items-end gap-2">
                        <span className="text-3xl font-semibold text-emerald-700 dark:text-emerald-300">
                          {tier.after_offer}
                        </span>
                        <span className="pb-1 text-sm font-medium text-muted-foreground">/mo</span>
                        <span className="pb-1 text-sm text-muted-foreground line-through">
                          {tier.price}/mo
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                        Limited offer price
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4 text-3xl font-semibold">
                      {tier.price}
                      {tier.price.startsWith("$") ? (
                        <span className="text-base font-medium text-muted-foreground">/mo</span>
                      ) : null}
                    </div>
                  )}
                  <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                    {tier.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  {tier.not_included?.length ? (
                    <div className="mt-4 border-t border-border pt-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Not included
                      </p>
                      <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                        {tier.not_included.map((item) => (
                          <li key={item} className="flex items-center gap-2">
                            <X className="h-4 w-4 text-rose-500" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  <Button asChild className="mt-6 w-full rounded-full">
                    <Link href={tier.href}>{tier.cta}</Link>
                  </Button>
                </div>
              ))}
            </div>
          </section>

          <section id="security" className="space-y-8" style={{ animation: "fadeUp 1.2s ease-out" }}>
            <div className="grid gap-8 rounded-3xl border border-border bg-card p-8 md:grid-cols-[1.2fr_0.8fr]">
              <div className="space-y-4">
                <h2 className="text-3xl font-semibold">Enterprise-grade security without the enterprise headache.</h2>
                <p className="text-muted-foreground">
                  Encrypted sessions, tenant boundaries, role checks, and compliance-ready operations for scaling teams.
                </p>
                <div className="flex flex-wrap gap-3">
                  {"RBAC-ready • Tenant isolation • Compliance workflows".split(" • ").map((item) => (
                    <Badge key={item} className="rounded-full bg-muted text-muted-foreground border border-border">{item}</Badge>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl bg-foreground p-6 text-background">
                <p className="text-sm text-background/70">Security checklist</p>
                <ul className="mt-4 space-y-3 text-sm">
                  {[
                    "Tenant scope verification endpoints",
                    "Role-based permission checks",
                    "Compliance actions and audit logs",
                    "Encrypted connector credentials",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section className="space-y-6" style={{ animation: "fadeUp 1.3s ease-out" }}>
            <h2 className="text-3xl font-semibold">Loved by fast-moving teams.</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {testimonials.map((item) => (
                <div key={item.name} className="rounded-3xl border border-border bg-card p-6">
                  <div className="flex gap-1 text-amber-400">
                    {Array.from({ length: item.rating }).map((_, index) => (
                      <Star key={index} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">“{item.quote}”</p>
                  <p className="mt-4 text-sm font-semibold text-foreground">{item.name}</p>
                </div>
              ))}
            </div>
          </section>

          <section id="faq" className="grid gap-6 rounded-3xl border border-border bg-card p-8 md:grid-cols-2" style={{ animation: "fadeUp 1.4s ease-out" }}>
            <div className="space-y-4">
              <h2 className="text-3xl font-semibold">FAQ</h2>
              <p className="text-muted-foreground">Get answers before you subscribe.</p>
            </div>
            <div className="space-y-4 text-sm text-muted-foreground">
              <div>
                <p className="font-semibold text-foreground">How fast can we launch with Shopify and WhatsApp?</p>
                <p>Most teams connect channels and start syncing data in under one day.</p>
              </div>
              <div>
                <p className="font-semibold text-foreground">Can the AI use our internal playbook and product knowledge?</p>
                <p>Yes. You can upload your playbook and manage knowledge chunks for grounded responses.</p>
              </div>
              <div>
                <p className="font-semibold text-foreground">Do you support controlled human escalation?</p>
                <p>Yes. You can route escalations with queue policies, moderator alerts, and assignee flows.</p>
              </div>
            </div>
          </section>

          <section className="rounded-3xl bg-foreground px-8 py-10 text-background" style={{ animation: "fadeUp 1.5s ease-out" }}>
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-3xl font-semibold">Ready to turn conversations into predictable revenue?</h2>
                <p className="mt-2 text-background/70">Start in minutes. Scale without changing tools.</p>
              </div>
              <Button asChild className="rounded-full bg-background text-foreground hover:bg-background/80">
                <Link href="/signup">Start monthly plan</Link>
              </Button>
            </div>
          </section>
        </main>
      </div>

      <a
        href="https://wa.me/201005307391"
        target="_blank"
        rel="noreferrer"
        aria-label="Chat on WhatsApp +201005307391"
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500 px-3 py-2 text-white shadow-xl shadow-emerald-500/30 transition-transform duration-300 hover:scale-105"
      >
        <SiWhatsapp className="h-5 w-5" />
        <span className="text-sm font-semibold tracking-tight">+201005307391</span>
      </a>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-6 py-6 text-sm text-muted-foreground md:flex-row">
          <p>© 2026 ChatFlow. Built for omnichannel commerce.</p>
          <div className="flex gap-4">
            <Link href="/login" className="hover:text-foreground">Login</Link>
            <Link href="/signup" className="hover:text-foreground">Start monthly</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
