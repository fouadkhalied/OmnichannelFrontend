import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Check, CreditCard, Rocket, ArrowRight } from "lucide-react";

const plans = [
  { id: "starter", name: "Starter", price: "$15", subtitle: "Best for new stores" },
  { id: "growth", name: "Growth", price: "$30", subtitle: "Most popular" },
  { id: "enterprise", name: "Enterprise", price: "Custom", subtitle: "Security + SLA" },
];

export default function SignupPage() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [plan, setPlan] = useState("growth");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          company,
          workspaceName: company,
          email,
          password,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof payload?.message === "string" ? payload.message : "Unable to create account.");
        return;
      }
      console.log("Signup successful. User object:", payload);
      queryClient.setQueryData(["/api/auth/user"], payload);
      navigate("/dashboard");
    } catch {
      setError("Unable to create account. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-foreground dark:bg-background">
      <div className="absolute inset-0 -z-10">
        <div className="absolute left-[-5%] top-10 h-72 w-72 rounded-full bg-gradient-to-tr from-emerald-100 via-cyan-100 to-blue-200 blur-3xl opacity-70 dark:from-emerald-500/20 dark:via-cyan-500/10 dark:to-blue-500/10 dark:opacity-40" />
        <div className="absolute right-[-10%] bottom-6 h-80 w-80 rounded-full bg-gradient-to-br from-amber-200 via-orange-200 to-rose-200 blur-3xl opacity-60 dark:from-amber-500/20 dark:via-orange-500/10 dark:to-rose-500/10 dark:opacity-40" />
      </div>

      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-10 px-6 py-12 md:flex-row md:items-center">
        <div className="space-y-6 md:w-1/2">
          <Link href="/">
            <div className="flex items-center gap-3 text-foreground">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-foreground text-background">
                <Rocket className="h-6 w-6" />
              </div>
              <div>
                <p className="text-lg font-bold">ChatFlow</p>
                <p className="text-xs text-muted-foreground">Monthly SaaS for commerce teams</p>
              </div>
            </div>
          </Link>

          <Badge className="w-fit rounded-full bg-card text-muted-foreground border border-border">Start monthly</Badge>
          <h1 className="text-3xl font-semibold">Launch your omnichannel sales workspace.</h1>
          <p className="text-muted-foreground">
            Set up in minutes, invite your team, and connect Shopify, WhatsApp, Instagram, and your website.
          </p>

          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <CreditCard className="h-5 w-5 text-emerald-600" />
              <p className="text-sm text-muted-foreground">Monthly billing with immediate access.</p>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              {["No setup fee", "Cancel anytime", "Live onboarding call"].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="md:w-1/2">
          <form onSubmit={handleSubmit} className="rounded-3xl border border-border bg-card p-8 shadow-sm">
            <div className="space-y-2">
              <h2 className="text-2xl font-semibold">Create your account</h2>
              <p className="text-sm text-muted-foreground">Choose a monthly plan and start today.</p>
            </div>

            <div className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label>Company name</Label>
                <Input
                  value={company}
                  onChange={(event) => setCompany(event.target.value)}
                  placeholder="Your brand name"
                  className="rounded-xl"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Email address</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="founder@brand.com"
                  className="rounded-xl"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Password</Label>
                <Input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Create a password"
                  className="rounded-xl"
                  required
                />
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <p className="text-sm font-semibold text-foreground">Select your plan</p>
              <div className="grid gap-3">
                {plans.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => setPlan(item.id)}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition-all ${plan === item.id
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-card hover:border-muted-foreground"
                      }`}
                  >
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      <p className={`text-xs ${plan === item.id ? "text-background/70" : "text-muted-foreground"}`}>{item.subtitle}</p>
                    </div>
                    <span className="text-sm font-semibold">{item.price}{item.price.startsWith("$") ? "/mo" : ""}</span>
                  </button>
                ))}
              </div>
            </div>

            {error ? (
              <p className="mt-4 text-sm text-destructive">{error}</p>
            ) : null}

            <Button type="submit" className="mt-6 w-full rounded-full" disabled={isSubmitting}>
              Start monthly plan
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-foreground hover:underline">
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
