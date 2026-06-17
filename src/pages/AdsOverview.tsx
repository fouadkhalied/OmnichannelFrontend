import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/hooks/use-language";
import { Link } from "wouter";
import { format } from "date-fns";
import { BarChart3, TrendingUp, Target, Wallet, ArrowUpRight } from "lucide-react";

const numberFormatter = new Intl.NumberFormat("en-US");
const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export default function AdsOverviewPage() {
  const { t, isRTL } = useLanguage();

  const summary = {
    spend: 12840,
    impressions: 1245000,
    clicks: 38750,
    ctr: 3.1,
    roas: 4.2,
  };

  const platforms = [
    {
      name: "Meta Ads",
      path: "/marketing/meta",
      spend: 7840,
      impressions: 745000,
      clicks: 24120,
      trend: "+12%",
    },
    {
      name: "TikTok Ads",
      path: "/marketing/tiktok",
      spend: 5000,
      impressions: 500000,
      clicks: 14630,
      trend: "+8%",
    },
  ];

  const topCampaigns = [
    {
      name: "Weekend Flash Deals",
      platform: "Meta",
      spend: 1820,
      clicks: 6840,
      status: "Active",
    },
    {
      name: "Winter Collection",
      platform: "TikTok",
      spend: 1290,
      clicks: 5320,
      status: "Active",
    },
    {
      name: "New Arrivals",
      platform: "Meta",
      spend: 980,
      clicks: 3180,
      status: "Optimizing",
    },
  ];

  return (
    <Layout title={t("ads_overview")}>
      <div className="space-y-6 pb-10">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="absolute left-0 top-0 h-40 w-40 -translate-x-1/3 -translate-y-1/3 rounded-full bg-primary/10 blur-2xl" />
          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <BarChart3 className="h-4 w-4 text-primary" />
                {isRTL ? "لوحة أداء الإعلانات" : "Ads performance dashboard"}
              </div>
              <h2 className="mt-2 text-2xl font-bold text-foreground">
                {isRTL ? "نظرة شاملة على أداء الحملات" : "Unified view of your ad performance"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {isRTL ? "تتبّع الإنفاق والنتائج عبر القنوات في مكان واحد." : "Track spend and results across channels in one place."}
              </p>
            </div>
            <Button asChild>
              <Link href="/marketing/meta">
                {isRTL ? "عرض تفاصيل ميتا" : "View Meta details"}
                <ArrowUpRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <Card className="rounded-2xl xl:col-span-2">
            <CardHeader className="pb-2">
              <CardDescription>{isRTL ? "إجمالي الإنفاق" : "Total Spend"}</CardDescription>
              <CardTitle className="text-3xl">{currencyFormatter.format(summary.spend)}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {isRTL ? "آخر تحديث" : "Last updated"} {format(new Date(), "MMM d, yyyy")}
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardDescription>{isRTL ? "مرات الظهور" : "Impressions"}</CardDescription>
              <CardTitle className="text-3xl">{numberFormatter.format(summary.impressions)}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {isRTL ? "من جميع القنوات" : "Across all channels"}
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardDescription>{isRTL ? "النقرات" : "Clicks"}</CardDescription>
              <CardTitle className="text-3xl">{numberFormatter.format(summary.clicks)}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {isRTL ? "نسبة نقر" : "CTR"} {summary.ctr}%
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardDescription>{isRTL ? "عائد الإنفاق" : "ROAS"}</CardDescription>
              <CardTitle className="text-3xl">{summary.roas}x</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {isRTL ? "متوسط آخر 30 يوم" : "30-day average"}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="rounded-2xl lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">{isRTL ? "أفضل الحملات" : "Top Campaigns"}</CardTitle>
                  <CardDescription>{isRTL ? "الأعلى أداءً حسب النقرات" : "Highest performance by clicks"}</CardDescription>
                </div>
                <Badge variant="secondary">{topCampaigns.length}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {topCampaigns.map((campaign) => (
                <div
                  key={campaign.name}
                  className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/60 p-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold truncate">{campaign.name}</span>
                      <Badge variant="outline">{campaign.platform}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {isRTL ? "إنفاق" : "Spend"} {currencyFormatter.format(campaign.spend)}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold">{numberFormatter.format(campaign.clicks)}</div>
                    <div className="text-xs text-muted-foreground">{isRTL ? "نقرة" : "Clicks"}</div>
                  </div>
                  <Badge variant="secondary">{campaign.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg">{isRTL ? "ملخص القنوات" : "Channel Summary"}</CardTitle>
                <CardDescription>{isRTL ? "أداء حسب المنصة" : "Performance by platform"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {platforms.map((platform) => (
                  <div
                    key={platform.name}
                    className="flex items-center justify-between rounded-xl border border-border bg-muted/60 p-3"
                  >
                    <div>
                      <div className="text-sm font-semibold">{platform.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {currencyFormatter.format(platform.spend)} · {numberFormatter.format(platform.clicks)} {isRTL ? "نقرة" : "clicks"}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-emerald-600">{platform.trend}</div>
                      <Button asChild variant="outline" size="sm" className="mt-1">
                        <Link href={platform.path}>{isRTL ? "فتح" : "Open"}</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg">{isRTL ? "ملاحظات سريعة" : "Quick Insights"}</CardTitle>
                <CardDescription>{isRTL ? "اقتراحات لتحسين الأداء" : "Suggestions to optimize performance"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <div className="flex items-start gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-600 mt-0.5" />
                  <span>{isRTL ? "رفع ميزانية أفضل حملة بنسبة 10%." : "Increase budget on best-performing campaign by 10%."}</span>
                </div>
                <div className="flex items-start gap-2">
                  <Target className="h-4 w-4 text-amber-500 mt-0.5" />
                  <span>{isRTL ? "اختبر جمهورًا جديدًا في TikTok لتحسين CTR." : "Test a new TikTok audience segment to lift CTR."}</span>
                </div>
                <div className="flex items-start gap-2">
                  <Wallet className="h-4 w-4 text-blue-600 mt-0.5" />
                  <span>{isRTL ? "راجع الإنفاق اليومي لتقليل الـ CPA." : "Review daily spend pacing to reduce CPA."}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
