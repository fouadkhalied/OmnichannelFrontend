import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Lock, Sparkles, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof payload?.message === "string" ? payload.message : "Unable to login.");
        return;
      }
      console.log("Login successful. User object:", payload);
      queryClient.setQueryData(["/api/auth/user"], payload);
      navigate("/dashboard");
    } catch {
      setError("Unable to login. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-foreground dark:bg-background">
      <div className="absolute inset-0 -z-10">
        <div className="absolute left-[-10%] top-10 h-72 w-72 rounded-full bg-gradient-to-tr from-blue-200 via-sky-200 to-emerald-100 blur-3xl opacity-70 dark:from-blue-500/20 dark:via-sky-500/10 dark:to-emerald-500/10 dark:opacity-40" />
        <div className="absolute right-[-5%] bottom-10 h-80 w-80 rounded-full bg-gradient-to-br from-amber-200 via-orange-200 to-rose-200 blur-3xl opacity-60 dark:from-amber-500/20 dark:via-orange-500/10 dark:to-rose-500/10 dark:opacity-40" />
      </div>

      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center gap-10 px-6 py-12 md:flex-row md:items-center">
        <div className="space-y-6 md:w-1/2">
          <Link href="/">
            <div className="flex items-center gap-3 text-foreground">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-foreground text-background">
                <Lock className="h-6 w-6" />
              </div>
              <div>
                <p className="text-lg font-bold">ChatFlow</p>
                <p className="text-xs text-muted-foreground">Omnichannel Sales OS</p>
              </div>
            </div>
          </Link>

          <Badge className="w-fit rounded-full bg-card text-muted-foreground border border-border">Welcome back</Badge>
          <h1 className="text-3xl font-semibold">Sign in to your revenue workspace.</h1>
          <p className="text-muted-foreground">
            Jump back into conversations, automated follow-ups, and weekly revenue insights.
          </p>
          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-amber-500" />
              <p className="text-sm text-muted-foreground">Your latest AI summary is ready to review.</p>
            </div>
          </div>
        </div>

        <div className="md:w-1/2">
          <form onSubmit={handleSubmit} className="rounded-3xl border border-border bg-card p-8 shadow-sm">
            <div className="space-y-2">
              <h2 className="text-2xl font-semibold">Login</h2>
              <p className="text-sm text-muted-foreground">Use your email and password to continue.</p>
            </div>

            <div className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label>Email address</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@brand.com"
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
                  placeholder="••••••••"
                  className="rounded-xl"
                  required
                />
              </div>
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <label className="flex items-center gap-2">
                  <input type="checkbox" className="h-4 w-4 rounded border-border" />
                  Remember me
                </label>
                <button type="button" className="text-foreground hover:underline">Forgot password?</button>
              </div>
              {error ? (
                <p className="text-sm text-destructive">{error}</p>
              ) : null}
              <Button type="submit" className="w-full rounded-full" disabled={isSubmitting}>
                Continue to dashboard
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full rounded-full"
                onClick={() => {
                  window.location.href = "/api/login";
                }}
              >
                Continue with SSO
              </Button>
            </div>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              New to ChatFlow?{" "}
              <Link href="/signup" className="font-semibold text-foreground hover:underline">
                Create your account
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
