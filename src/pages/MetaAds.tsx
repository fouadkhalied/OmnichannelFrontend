import { useEffect, useMemo, useRef, useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/hooks/use-language";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { format } from "date-fns";
import { z } from "zod";
import {
  BarChart3,
  ArrowUpRight,
  RefreshCcw,
  AlertTriangle,
  CheckCircle2,
  Shield,
  Users,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";

const rangeOptions = ["1d", "7d", "30d", "90d", "365d"] as const;
const attributionOptions = [
  "1d_click",
  "7d_click",
  "28d_click",
  "1d_view",
  "7d_view",
  "28d_view",
] as const;

type MetaRangeOption = (typeof rangeOptions)[number];
type MetaAttributionWindow = (typeof attributionOptions)[number];

const accountMetricsSchema = z.object({
  spend: z.number(),
  impressions: z.number(),
  reach: z.number(),
  clicks: z.number(),
  linkClicks: z.number(),
  ctr: z.number(),
  cpc: z.number(),
  cpm: z.number(),
  frequency: z.number(),
  results: z.number(),
  costPerResult: z.number(),
  purchases: z.number(),
  purchaseValue: z.number(),
  roas: z.number(),
});

const actionBreakdownSchema = z.object({
  purchase: z.object({ count: z.number(), value: z.number() }),
  lead: z.object({ count: z.number() }),
  add_to_cart: z.object({ count: z.number() }),
  initiate_checkout: z.object({ count: z.number() }),
  link_click: z.object({ count: z.number() }),
});

const metaAdsOverviewSchema = z.object({
  source: z.literal("meta"),
  fetchedAt: z.string(),
  adAccountId: z.string(),
  range: z.enum(rangeOptions),
  dateWindow: z.object({
    since: z.string(),
    until: z.string(),
    previousSince: z.string().nullable(),
    previousUntil: z.string().nullable(),
  }),
  timezone: z.string(),
  currency: z.string(),
  metrics: accountMetricsSchema,
  deltas: z.record(z.string(), z.number().nullable()).nullable(),
  trend: z.array(
    z.object({
      date: z.string(),
      spend: z.number(),
      clicks: z.number(),
      results: z.number(),
      purchaseValue: z.number(),
    }),
  ),
  campaigns: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      status: z.enum(["ACTIVE", "PAUSED", "DELETED", "ARCHIVED"]),
      objective: z.string(),
      metrics: accountMetricsSchema,
    }),
  ),
  campaignsTotal: z.number(),
  actionBreakdown: actionBreakdownSchema,
  warnings: z
    .array(
      z.object({
        section: z.enum(["previous", "trend", "campaigns"]),
        message: z.string(),
      }),
    )
    .default([]),
});

type MetaAdsOverview = z.infer<typeof metaAdsOverviewSchema>;
type MetricKey = keyof z.infer<typeof accountMetricsSchema>;

const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

const compactNumberFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const percentFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const valueOrDash = (value: number | null | undefined): string =>
  typeof value === "number" && Number.isFinite(value) ? value.toFixed(2) : "—";

const maskAdAccount = (adAccountId: string): string => {
  if (!adAccountId) return "—";
  if (adAccountId.length <= 8) return adAccountId;
  return `${adAccountId.slice(0, 6)}****${adAccountId.slice(-3)}`;
};

export default function MetaAdsPage() {
  const { t, isRTL } = useLanguage();

  const [range, setRange] = useState<MetaRangeOption>("30d");
  const [compare, setCompare] = useState(true);
  const [attributionWindow, setAttributionWindow] = useState<MetaAttributionWindow>("7d_click");
  const [offset, setOffset] = useState(0);

  const limitCampaigns = 25;
  const [refreshNonce, setRefreshNonce] = useState(0);
  const pendingRefreshNonceRef = useRef(0);

  useEffect(() => {
    setOffset(0);
  }, [range, compare, attributionWindow]);

  const {
    data,
    isLoading,
    isFetching,
    error,
  } = useQuery<MetaAdsOverview>({
    queryKey: [
      "/api/analytics/meta-ads-overview",
      range,
      compare,
      attributionWindow,
      limitCampaigns,
      offset,
      refreshNonce,
    ],
    queryFn: async () => {
      const shouldBypassCache =
        refreshNonce !== 0 && pendingRefreshNonceRef.current === refreshNonce;

      const params = new URLSearchParams({
        range,
        compare: compare ? "true" : "false",
        attributionWindow,
        limitCampaigns: String(limitCampaigns),
        offset: String(offset),
        refresh: shouldBypassCache ? "true" : "false",
      });

      const res = await fetch(`/api/analytics/meta-ads-overview?${params.toString()}`, {
        credentials: "include",
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.message || "Failed to load Meta Ads overview");
      }
      pendingRefreshNonceRef.current = 0;
      return metaAdsOverviewSchema.parse(await res.json());
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
    placeholderData: (previousData) => previousData,
  });

  const currencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: data?.currency ?? "USD",
        maximumFractionDigits: 2,
      }),
    [data?.currency],
  );

  const lastUpdatedDate = data?.fetchedAt ? new Date(data.fetchedAt) : new Date();
  const metrics = data?.metrics;
  const deltas = data?.deltas;
  const hasWarnings = (data?.warnings?.length ?? 0) > 0;
  const hasCampaigns = (data?.campaigns.length ?? 0) > 0;

  const hasPrevPage = offset > 0;
  const hasNextPage = (offset + limitCampaigns) < (data?.campaignsTotal ?? 0);

  const onManualRefresh = () => {
    const nonce = Date.now();
    pendingRefreshNonceRef.current = nonce;
    setRefreshNonce(nonce);
  };

  const renderMetricValue = (metricKey: MetricKey, metricValue: number): string => {
    if (metricKey === "spend" || metricKey === "purchaseValue" || metricKey === "cpc" || metricKey === "cpm" || metricKey === "costPerResult") {
      return currencyFormatter.format(metricValue);
    }
    if (metricKey === "ctr") {
      return `${percentFormatter.format(metricValue)}%`;
    }
    if (metricKey === "frequency") {
      return `${percentFormatter.format(metricValue)}x`;
    }
    if (metricKey === "roas") {
      return `${percentFormatter.format(metricValue)}x`;
    }
    if (metricKey === "impressions" || metricKey === "reach" || metricKey === "clicks" || metricKey === "linkClicks") {
      return compactNumberFormatter.format(metricValue);
    }
    return numberFormatter.format(metricValue);
  };

  const renderDeltaBadge = (metricKey: MetricKey) => {
    const delta = deltas?.[metricKey];
    if (delta === undefined || delta === null) {
      return (
        <Badge className="bg-slate-100 text-slate-700 border border-slate-200">
          {isRTL ? "لا مقارنة" : "No comparison"}
        </Badge>
      );
    }

    if (delta > 0) {
      return (
        <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200">
          <TrendingUp className="h-3 w-3" />
          +{delta.toFixed(2)}%
        </Badge>
      );
    }

    if (delta < 0) {
      return (
        <Badge className="bg-rose-50 text-rose-700 border border-rose-200">
          <TrendingDown className="h-3 w-3" />
          {delta.toFixed(2)}%
        </Badge>
      );
    }

    return (
      <Badge className="bg-slate-100 text-slate-700 border border-slate-200">
        0.00%
      </Badge>
    );
  };

  const kpiCards: Array<{ key: MetricKey; labelEn: string; labelAr: string }> = [
    { key: "spend", labelEn: "Spend", labelAr: "الإنفاق" },
    { key: "purchaseValue", labelEn: "Purchase Value", labelAr: "قيمة المشتريات" },
    { key: "roas", labelEn: "ROAS", labelAr: "عائد الإنفاق" },
    { key: "results", labelEn: "Results", labelAr: "النتائج" },
    { key: "costPerResult", labelEn: "Cost / Result", labelAr: "تكلفة / نتيجة" },
    { key: "impressions", labelEn: "Impressions", labelAr: "مرات الظهور" },
    { key: "reach", labelEn: "Reach", labelAr: "الوصول" },
    { key: "clicks", labelEn: "Clicks", labelAr: "النقرات" },
    { key: "linkClicks", labelEn: "Link Clicks", labelAr: "نقرات الرابط" },
    { key: "ctr", labelEn: "CTR", labelAr: "معدل النقر" },
    { key: "cpc", labelEn: "CPC", labelAr: "تكلفة النقرة" },
    { key: "cpm", labelEn: "CPM", labelAr: "تكلفة الألف ظهور" },
    { key: "frequency", labelEn: "Frequency", labelAr: "التكرار" },
    { key: "purchases", labelEn: "Purchases", labelAr: "المشتريات" },
  ];

  return (
    <Layout title={t("meta_ads")}>
      <div className="space-y-6 pb-10">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="absolute right-0 top-0 h-40 w-40 -translate-y-1/3 translate-x-1/3 rounded-full bg-blue-100 blur-2xl" />
          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <BarChart3 className="h-4 w-4 text-primary" />
                {isRTL ? "تحليلات ميتا" : "Meta Ads analytics"}
              </div>
              <h2 className="mt-2 text-2xl font-bold text-foreground">
                {isRTL ? "لوحة إعلانات فيسبوك وانستجرام" : "Facebook & Instagram campaign overview"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {isRTL
                  ? "فلترة زمنية مرنة ومؤشرات أداء تسويقية وتجارية تفصيلية."
                  : "Flexible time windows with detailed marketing and commerce KPIs."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={onManualRefresh}
                disabled={isFetching}
              >
                {isFetching ? (
                  <div className="h-4 w-4 border-2 border-foreground/40 border-t-foreground rounded-full animate-spin" />
                ) : (
                  <RefreshCcw className="h-4 w-4" />
                )}
                {isRTL ? "تحديث" : "Refresh"}
              </Button>
              <Button asChild variant="outline">
                <Link href="/marketing">
                  {isRTL ? "العودة للوحة الإعلانات" : "Back to Ads Overview"}
                  <ArrowUpRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>

        <Card className="rounded-2xl shadow-sm border border-border">
          <CardContent className="pt-6 space-y-4">
            <div className="flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
              <div className="space-y-2">
                <Label>{isRTL ? "المدى الزمني" : "Time range"}</Label>
                <ToggleGroup
                  type="single"
                  value={range}
                  onValueChange={(value) => {
                    if (value) setRange(value as MetaRangeOption);
                  }}
                  variant="outline"
                >
                  {rangeOptions.map((option) => (
                    <ToggleGroupItem key={option} value={option}>
                      {option}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>

              <div className="w-full lg:w-72 space-y-2">
                <Label>{isRTL ? "نافذة الإسناد" : "Attribution window"}</Label>
                <Select
                  value={attributionWindow}
                  onValueChange={(value) => setAttributionWindow(value as MetaAttributionWindow)}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {attributionOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-border px-4 py-2">
                <Switch checked={compare} onCheckedChange={setCompare} />
                <div>
                  <p className="text-sm font-medium">{isRTL ? "مقارنة بالفترة السابقة" : "Compare with previous period"}</p>
                  <p className="text-xs text-muted-foreground">
                    {isRTL ? "عرض فروق الأداء كنسبة مئوية." : "Show delta percentages vs previous window."}
                  </p>
                </div>
              </div>
            </div>
            {data ? (
              <p className="text-xs text-muted-foreground">
                {isRTL ? "الفترة الحالية:" : "Current window:"} {data.dateWindow.since} → {data.dateWindow.until}
                {compare && data.dateWindow.previousSince && data.dateWindow.previousUntil ? (
                  <span>
                    {" · "}
                    {isRTL ? "الفترة السابقة:" : "Previous:"} {data.dateWindow.previousSince} → {data.dateWindow.previousUntil}
                  </span>
                ) : null}
              </p>
            ) : null}
          </CardContent>
        </Card>

        {error instanceof Error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            {error.message}
          </div>
        ) : null}

        {hasWarnings ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold mb-2">
              {isRTL ? "تم تحميل البيانات مع بعض التحذيرات:" : "Loaded with warnings:"}
            </p>
            <ul className="list-disc pl-5 space-y-1">
              {data!.warnings.map((warning, index) => (
                <li key={`${warning.section}-${index}`}>
                  <span className="font-medium">{warning.section}:</span> {warning.message}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {isLoading && !data
            ? Array.from({ length: 8 }).map((_, index) => (
              <Card key={`kpi-skeleton-${index}`} className="rounded-2xl">
                <CardHeader className="space-y-3">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-40" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-5 w-28" />
                </CardContent>
              </Card>
            ))
            : kpiCards.map((card) => (
              <Card key={card.key} className="rounded-2xl">
                <CardHeader className="pb-2">
                  <CardDescription>{isRTL ? card.labelAr : card.labelEn}</CardDescription>
                  <CardTitle className="text-2xl">
                    {metrics ? renderMetricValue(card.key, metrics[card.key]) : "—"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-between text-xs text-muted-foreground">
                  {renderDeltaBadge(card.key)}
                  <span>{isRTL ? "آخر تحديث" : "Updated"} {format(lastUpdatedDate, "MMM d")}</span>
                </CardContent>
              </Card>
            ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="rounded-2xl lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg">{isRTL ? "الاتجاه اليومي" : "Daily Trend"}</CardTitle>
              <CardDescription>
                {isRTL
                  ? "تطور الإنفاق والنتائج وقيمة المشتريات يوميًا."
                  : "Spend, results, and purchase value over time."}
              </CardDescription>
            </CardHeader>
            <CardContent className="h-[320px]">
              {isLoading && !data ? (
                <Skeleton className="h-full w-full rounded-xl" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data?.trend ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                    <RechartsTooltip
                      formatter={(value: number, name: string) => {
                        if (name === "spend" || name === "purchaseValue") {
                          return [currencyFormatter.format(value), name];
                        }
                        return [numberFormatter.format(value), name];
                      }}
                    />
                    <Legend />
                    <Line yAxisId="left" type="monotone" dataKey="spend" stroke="#2563eb" strokeWidth={2} dot={false} />
                    <Line yAxisId="right" type="monotone" dataKey="results" stroke="#16a34a" strokeWidth={2} dot={false} />
                    <Line yAxisId="left" type="monotone" dataKey="purchaseValue" stroke="#d97706" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg">{isRTL ? "حالة التكامل" : "Integration Status"}</CardTitle>
                <CardDescription>{isRTL ? "تحقق سريع من الاتصال" : "Connection and account summary"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <div className="flex items-center justify-between rounded-xl border border-border bg-muted/60 p-3">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-emerald-600" />
                    {isRTL ? "رمز الوصول" : "Access token"}
                  </div>
                  {error ? (
                    <AlertTriangle className="h-4 w-4 text-rose-600" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  )}
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border bg-muted/60 p-3">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-blue-600" />
                    {isRTL ? "حساب الإعلان" : "Ad account"}
                  </div>
                  <Badge variant="secondary">{maskAdAccount(data?.adAccountId ?? "")}</Badge>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border bg-muted/60 p-3">
                  <span>{isRTL ? "العملة" : "Currency"}</span>
                  <Badge variant="outline">{data?.currency ?? "—"}</Badge>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border bg-muted/60 p-3">
                  <span>{isRTL ? "المنطقة الزمنية" : "Timezone"}</span>
                  <Badge variant="outline">{data?.timezone ?? "—"}</Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg">{isRTL ? "تفصيل الإجراءات" : "Action Breakdown"}</CardTitle>
                <CardDescription>{isRTL ? "ملخص إجراءات التحويل الأساسية" : "High-value action totals"}</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading && !data ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                  </div>
                ) : (
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span>{isRTL ? "المشتريات" : "Purchases"}</span>
                      <span className="font-medium">{numberFormatter.format(data?.actionBreakdown.purchase.count ?? 0)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{isRTL ? "قيمة المشتريات" : "Purchase value"}</span>
                      <span className="font-medium">{currencyFormatter.format(data?.actionBreakdown.purchase.value ?? 0)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{isRTL ? "العملاء المحتملون" : "Leads"}</span>
                      <span className="font-medium">{numberFormatter.format(data?.actionBreakdown.lead.count ?? 0)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{isRTL ? "إضافة إلى السلة" : "Add to cart"}</span>
                      <span className="font-medium">{numberFormatter.format(data?.actionBreakdown.add_to_cart.count ?? 0)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{isRTL ? "بدء الدفع" : "Initiate checkout"}</span>
                      <span className="font-medium">{numberFormatter.format(data?.actionBreakdown.initiate_checkout.count ?? 0)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{isRTL ? "نقرات الرابط" : "Link clicks"}</span>
                      <span className="font-medium">{numberFormatter.format(data?.actionBreakdown.link_click.count ?? 0)}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <Card className="rounded-2xl">
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg">{isRTL ? "أداء الحملات" : "Campaign Performance"}</CardTitle>
                <CardDescription>
                  {isRTL
                    ? "الحملات مرتبة تنازليًا حسب الإنفاق."
                    : "Campaigns sorted by spend (descending)."}
                </CardDescription>
              </div>
              <Badge variant="secondary">{data?.campaignsTotal ?? 0}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading && !data ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : !hasCampaigns ? (
              <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
                {isRTL ? "لا توجد حملات لعرضها في هذه الفترة." : "No campaigns available in this time window."}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{isRTL ? "الحملة" : "Campaign"}</TableHead>
                    <TableHead>{isRTL ? "الحالة" : "Status"}</TableHead>
                    <TableHead>{isRTL ? "الهدف" : "Objective"}</TableHead>
                    <TableHead>{isRTL ? "الإنفاق" : "Spend"}</TableHead>
                    <TableHead>{isRTL ? "الظهور" : "Impressions"}</TableHead>
                    <TableHead>{isRTL ? "نقرات الرابط" : "Link Clicks"}</TableHead>
                    <TableHead>{isRTL ? "CTR" : "CTR"}</TableHead>
                    <TableHead>{isRTL ? "المشتريات" : "Purchases"}</TableHead>
                    <TableHead>{isRTL ? "ROAS" : "ROAS"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data!.campaigns.map((campaign) => (
                    <TableRow key={campaign.id}>
                      <TableCell className="font-medium max-w-[260px] truncate">{campaign.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{campaign.status}</Badge>
                      </TableCell>
                      <TableCell>{campaign.objective}</TableCell>
                      <TableCell>{currencyFormatter.format(campaign.metrics.spend)}</TableCell>
                      <TableCell>{compactNumberFormatter.format(campaign.metrics.impressions)}</TableCell>
                      <TableCell>{compactNumberFormatter.format(campaign.metrics.linkClicks)}</TableCell>
                      <TableCell>{valueOrDash(campaign.metrics.ctr)}%</TableCell>
                      <TableCell>{numberFormatter.format(campaign.metrics.purchases)}</TableCell>
                      <TableCell>{valueOrDash(campaign.metrics.roas)}x</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                {isRTL ? "عرض" : "Showing"} {Math.min(offset + 1, data?.campaignsTotal ?? 0)}-{Math.min(offset + limitCampaigns, data?.campaignsTotal ?? 0)} {isRTL ? "من" : "of"} {data?.campaignsTotal ?? 0}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  className="rounded-xl"
                  disabled={!hasPrevPage || isFetching}
                  onClick={() => setOffset((previous) => Math.max(0, previous - limitCampaigns))}
                >
                  {isRTL ? "السابق" : "Prev"}
                </Button>
                <Button
                  variant="outline"
                  className="rounded-xl"
                  disabled={!hasNextPage || isFetching}
                  onClick={() => setOffset((previous) => previous + limitCampaigns)}
                >
                  {isRTL ? "التالي" : "Next"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
