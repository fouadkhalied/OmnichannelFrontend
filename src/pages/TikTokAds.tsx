import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/hooks/use-language";
import { Link } from "wouter";
import { format } from "date-fns";
import { BarChart3, Shield, CheckCircle2, ArrowUpRight, Sparkles, Video } from "lucide-react";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export default function TikTokAdsPage() {
  const { t, isRTL } = useLanguage();

  const metrics = [
    { label: isRTL ? "الإنفاق" : "Spend", value: "$5,000" },
    { label: isRTL ? "مرات الظهور" : "Impressions", value: "500K" },
    { label: isRTL ? "النقرات" : "Clicks", value: "14.6K" },
    { label: isRTL ? "CTR" : "CTR", value: "2.9%" },
  ];

  const creatives = [
    { name: "Unboxing Reel", status: "Active", spend: 980, ctr: "3.4%" },
    { name: "Creator Collab", status: "Active", spend: 840, ctr: "3.1%" },
    { name: "UGC Test", status: "Paused", spend: 560, ctr: "2.2%" },
  ];

  return (
    <Layout title={t("tiktok_ads")}>
      <div className="space-y-6 pb-10">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="absolute left-0 top-0 h-40 w-40 -translate-x-1/3 -translate-y-1/3 rounded-full bg-emerald-100 blur-2xl" />
          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <BarChart3 className="h-4 w-4 text-primary" />
                {isRTL ? "تحليلات تيك توك" : "TikTok Ads analytics"}
              </div>
              <h2 className="mt-2 text-2xl font-bold text-foreground">
                {isRTL ? "أداء حملات تيك توك" : "TikTok campaign performance"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {isRTL ? "ركز على الفيديوهات الأعلى تأثيراً." : "Focus on top-performing video creatives."}
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/marketing">
                {isRTL ? "العودة للوحة الإعلانات" : "Back to Ads Overview"}
                <ArrowUpRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <Card key={metric.label} className="rounded-2xl">
              <CardHeader className="pb-2">
                <CardDescription>{metric.label}</CardDescription>
                <CardTitle className="text-3xl">{metric.value}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {isRTL ? "آخر تحديث" : "Last updated"} {format(new Date(), "MMM d")}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="rounded-2xl lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">{isRTL ? "أفضل الإبداعات" : "Top Creatives"}</CardTitle>
                  <CardDescription>{isRTL ? "الأعلى أداءً في الحملات" : "Highest performing videos"}</CardDescription>
                </div>
                <Badge variant="secondary">{creatives.length}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {creatives.map((creative) => (
                <div
                  key={creative.name}
                  className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/60 p-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Video className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold truncate">{creative.name}</span>
                        <Badge variant="outline">{creative.status}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {isRTL ? "إنفاق" : "Spend"} {currencyFormatter.format(creative.spend)}
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary">{creative.ctr} CTR</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg">{isRTL ? "حالة التكامل" : "Integration Status"}</CardTitle>
                <CardDescription>{isRTL ? "تحقق من صلاحيات الحساب" : "Confirm account permissions"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <div className="flex items-center justify-between rounded-xl border border-border bg-muted/60 p-3">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-emerald-600" />
                    {isRTL ? "رمز الوصول" : "Access token"}
                  </div>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border bg-muted/60 p-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-pink-500" />
                    {isRTL ? "حساب المعلن" : "Advertiser ID"}
                  </div>
                  <Badge variant="secondary">adv_****321</Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg">{isRTL ? "إجراءات موصى بها" : "Recommended Actions"}</CardTitle>
                <CardDescription>{isRTL ? "خطوات لتعزيز النتائج" : "Steps to lift results"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <div className="flex items-start gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-600 mt-0.5" />
                  <span>{isRTL ? "جرّب نسخة قصيرة من فيديو Unboxing." : "Test a shorter cut of the Unboxing Reel."}</span>
                </div>
                <div className="flex items-start gap-2">
                  <Sparkles className="h-4 w-4 text-amber-500 mt-0.5" />
                  <span>{isRTL ? "فعّل استهداف اهتمام جديد للـ Creator Collab." : "Expand interests for Creator Collab targeting."}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
