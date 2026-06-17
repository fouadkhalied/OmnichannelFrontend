import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/hooks/use-language";
import { useConversations } from "@/hooks/use-conversations";
import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";
import type { Customer } from "@shared/schema";
import { Link } from "wouter";
import { format } from "date-fns";
import { MessageSquare, Users, Activity, CheckCircle2, AlertTriangle, Clock3 } from "lucide-react";

const CHANNEL_ORDER = ["whatsapp", "facebook", "instagram"] as const;
const CHANNEL_LABELS: Record<(typeof CHANNEL_ORDER)[number], string> = {
  whatsapp: "WhatsApp",
  facebook: "Facebook",
  instagram: "Instagram",
};

const EMPTY_CHANNEL_METRICS = {
  whatsapp: { conversations: 0, messages: 0 },
  facebook: { conversations: 0, messages: 0 },
  instagram: { conversations: 0, messages: 0 },
};

const EMPTY_CONFIRMATION_METRICS = {
  total: 0,
  sent: 0,
  pending: 0,
  failed: 0,
};

export default function DashboardPage() {
  const { t } = useLanguage();
  const { data: conversations = [], isLoading: conversationsLoading } = useConversations();
  const { data: customers = [], isLoading: customersLoading } = useQuery<Customer[]>({
    queryKey: [api.customers.list.path],
    queryFn: async () => {
      const res = await fetch(api.customers.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch customers");
      return api.customers.list.responses[200].parse(await res.json());
    },
  });
  const { data: dashboardSummary, isLoading: summaryLoading } = useQuery({
    queryKey: [api.dashboard.summary.path],
    queryFn: async () => {
      const res = await fetch(api.dashboard.summary.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch dashboard summary");
      return api.dashboard.summary.responses[200].parse(await res.json());
    },
  });

  const totalConversations = conversations.length;
  const unreadCount = conversations.reduce((sum, convo) => sum + (convo.unreadCount || 0), 0);
  const totalCustomers = customers.length;
  const activeAi = customers.filter((customer) => customer.aiStatus === "active").length;

  const channelMetrics = dashboardSummary?.channels ?? EMPTY_CHANNEL_METRICS;
  const confirmationMetrics = dashboardSummary?.confirmations ?? EMPTY_CONFIRMATION_METRICS;

  const totalChannelConversations = CHANNEL_ORDER.reduce(
    (sum, platform) => sum + channelMetrics[platform].conversations,
    0,
  );
  const totalChannelMessages = CHANNEL_ORDER.reduce(
    (sum, platform) => sum + channelMetrics[platform].messages,
    0,
  );

  const recentConversations = [...conversations]
    .sort((a, b) => {
      const dateA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const dateB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return dateB - dateA;
    })
    .slice(0, 5);

  const isLoading = conversationsLoading || customersLoading || summaryLoading;

  return (
    <Layout title={t("dashboard")}>
      <div className="space-y-6 pb-10">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="absolute right-0 top-0 h-40 w-40 -translate-y-1/3 translate-x-1/3 rounded-full bg-primary/10 blur-2xl" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Activity className="h-4 w-4 text-primary" />
                Live overview
              </div>
              <h2 className="mt-2 text-2xl font-bold text-foreground">
                Messaging operations at a glance
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Track conversations, channel activity, and confirmation message delivery.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild variant="outline">
                <Link href="/conversations">Open Inbox</Link>
              </Button>
              <Button asChild>
                <Link href="/customers">View Customers</Link>
              </Button>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription>Conversations</CardDescription>
                <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <MessageSquare className="h-5 w-5" />
                </div>
              </div>
              <CardTitle className="text-3xl">{isLoading ? "—" : totalConversations}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {unreadCount > 0 ? `${unreadCount} unread messages` : "All caught up"}
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription>Customers</CardDescription>
                <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Users className="h-5 w-5" />
                </div>
              </div>
              <CardTitle className="text-3xl">{isLoading ? "—" : totalCustomers}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {activeAi} with AI active
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription>Confirmation Msgs</CardDescription>
                <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </div>
              <CardTitle className="text-3xl">
                {isLoading ? "—" : confirmationMetrics.sent}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {confirmationMetrics.pending} pending · {confirmationMetrics.failed} failed
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription>WA/FB/IG Messages</CardDescription>
                <div className="h-10 w-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <MessageSquare className="h-5 w-5" />
                </div>
              </div>
              <CardTitle className="text-3xl">{isLoading ? "—" : totalChannelMessages}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {totalChannelConversations} active conversations
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="rounded-2xl lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Recent Conversations</CardTitle>
                  <CardDescription>Latest customer updates across channels</CardDescription>
                </div>
                <Badge variant="secondary">{recentConversations.length}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {isLoading ? (
                <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
                  Loading conversations...
                </div>
              ) : recentConversations.length === 0 ? (
                <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
                  No conversations yet.
                </div>
              ) : (
                recentConversations.map((conversation) => (
                  <div
                    key={conversation.id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/60 p-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold truncate">{conversation.customerName}</span>
                        <Badge variant="outline" className="capitalize">
                          {conversation.platform}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {conversation.lastMessagePreview || "No message preview available"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-xs text-muted-foreground whitespace-nowrap">
                        {conversation.updatedAt ? format(new Date(conversation.updatedAt), "MMM d") : "—"}
                      </div>
                      {conversation.unreadCount ? (
                        <Badge variant="default">{conversation.unreadCount} new</Badge>
                      ) : (
                        <Badge variant="secondary">Read</Badge>
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg">Channel Conversations</CardTitle>
                <CardDescription>WhatsApp, Facebook, and Instagram activity</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {CHANNEL_ORDER.map((platform) => (
                  <div
                    key={platform}
                    className="flex items-center justify-between rounded-xl border border-border bg-muted/60 p-3"
                  >
                    <div className="text-sm">
                      <p className="font-medium">{CHANNEL_LABELS[platform]}</p>
                      <p className="text-xs text-muted-foreground">
                        {channelMetrics[platform].messages} messages
                      </p>
                    </div>
                    <Badge variant="secondary">{channelMetrics[platform].conversations} conv</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg">Confirmation Status</CardTitle>
                <CardDescription>Order confirmation message delivery</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-border bg-muted/60 p-3">
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Sent
                  </div>
                  <span className="font-semibold">{confirmationMetrics.sent}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border bg-muted/60 p-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Clock3 className="h-4 w-4 text-amber-500" />
                    Pending
                  </div>
                  <span className="font-semibold">{confirmationMetrics.pending}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border bg-muted/60 p-3">
                  <div className="flex items-center gap-2 text-sm">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                    Failed
                  </div>
                  <span className="font-semibold">{confirmationMetrics.failed}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
