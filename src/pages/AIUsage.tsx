import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/hooks/use-language";
import { BrainCircuit, Sparkles, MessageSquareText, Clock } from "lucide-react";
import { format } from "date-fns";

const numberFormatter = new Intl.NumberFormat("en-US");

export default function AIUsagePage() {
  const { t, isRTL } = useLanguage();

  const summary = {
    totalMessages: 12450,
    aiHandled: 8320,
    humanEscalations: 960,
    avgResponseTime: "12s",
  };

  const recent = [
    { label: "Auto-replies", value: 4200, trend: "+8%" },
    { label: "AI suggestions", value: 2980, trend: "+12%" },
    { label: "Escalations", value: 960, trend: "-5%" },
  ];

  return (
    <Layout title={t("ai_usage")}>
      <div className="space-y-6 pb-10">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="absolute right-0 top-0 h-40 w-40 -translate-y-1/3 translate-x-1/3 rounded-full bg-purple-100 blur-2xl" />
          <div className="relative">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <BrainCircuit className="h-4 w-4 text-primary" />
              {isRTL ? "متابعة استخدام الذكاء الاصطناعي" : "AI usage tracking"}
            </div>
            <h2 className="mt-2 text-2xl font-bold text-foreground">
              {isRTL ? "أداء مساعد المبيعات" : "Sales agent AI performance"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {isRTL ? "راقب حجم الرسائل ونسب التصعيد والاستجابة." : "Monitor message volume, escalation rate, and response time."}
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardDescription>{isRTL ? "إجمالي الرسائل" : "Total Messages"}</CardDescription>
              <CardTitle className="text-3xl">{numberFormatter.format(summary.totalMessages)}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {isRTL ? "آخر 30 يوم" : "Last 30 days"}
            </CardContent>
          </Card>
          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardDescription>{isRTL ? "رسائل الذكاء الاصطناعي" : "AI Handled"}</CardDescription>
              <CardTitle className="text-3xl">{numberFormatter.format(summary.aiHandled)}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {isRTL ? "معدل تغطية" : "Coverage rate"}{" "}
              {Math.round((summary.aiHandled / summary.totalMessages) * 100)}%
            </CardContent>
          </Card>
          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardDescription>{isRTL ? "تصعيد للبشر" : "Human Escalations"}</CardDescription>
              <CardTitle className="text-3xl">{numberFormatter.format(summary.humanEscalations)}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {isRTL ? "من إجمالي الطلبات" : "Of total requests"}
            </CardContent>
          </Card>
          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardDescription>{isRTL ? "متوسط زمن الرد" : "Avg Response Time"}</CardDescription>
              <CardTitle className="text-3xl">{summary.avgResponseTime}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {isRTL ? "آخر تحديث" : "Last updated"} {format(new Date(), "MMM d")}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="rounded-2xl lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">{isRTL ? "تفاصيل الاستخدام" : "Usage Breakdown"}</CardTitle>
                  <CardDescription>{isRTL ? "الأنشطة الأخيرة للذكاء الاصطناعي" : "Recent AI activity trends"}</CardDescription>
                </div>
                <Badge variant="secondary">{isRTL ? "30 يوم" : "30 days"}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {recent.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/60 p-4"
                >
                  <div className="flex items-center gap-2">
                    <MessageSquareText className="h-4 w-4 text-primary" />
                    <span className="font-medium">{item.label}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{numberFormatter.format(item.value)}</div>
                    <div className="text-xs text-emerald-600">{item.trend}</div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg">{isRTL ? "الجودة" : "Quality Signals"}</CardTitle>
                <CardDescription>{isRTL ? "مؤشرات تجربة العملاء" : "Customer experience indicators"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <div className="flex items-start gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-600 mt-0.5" />
                  <span>{isRTL ? "نسبة رضا العملاء 92% هذا الشهر." : "Customer satisfaction is 92% this month."}</span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="h-4 w-4 text-blue-600 mt-0.5" />
                  <span>{isRTL ? "متوسط الرد أقل من 15 ثانية." : "Average response time under 15 seconds."}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
