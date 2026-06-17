import { useCallback, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { Bell, RefreshCcw, Trash2 } from "lucide-react";
import { SettingsShell } from "./SettingsShell";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { getSocket } from "@/lib/socket";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const notificationSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  organizationId: z.string(),
  storeId: z.string(),
  source: z.string(),
  severity: z.enum(["info", "warn", "error"]),
  title: z.string(),
  message: z.string(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

const notificationsResponseSchema = z.object({
  items: z.array(notificationSchema),
});

type NotificationItem = z.infer<typeof notificationSchema>;

const severityMeta: Record<NotificationItem["severity"], { label: string; className: string }> = {
  info: {
    label: "Info",
    className: "border border-sky-200 bg-sky-50 text-sky-700",
  },
  warn: {
    label: "Warning",
    className: "border border-amber-200 bg-amber-50 text-amber-700",
  },
  error: {
    label: "Error",
    className: "border border-rose-200 bg-rose-50 text-rose-700",
  },
};

const formatDate = (value: string, language: string) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString(language === "ar" ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

export default function SettingsNotificationsPage() {
  const { isRTL, language } = useLanguage();
  const { toast } = useToast();
  const { user } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/notifications?limit=100", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to load notifications");
      }
      const payload = notificationsResponseSchema.parse(await response.json());
      setItems(payload.items);
    } catch {
      toast({
        title: isRTL ? "تعذر التحميل" : "Failed",
        description: isRTL
          ? "تعذر تحميل التنبيهات."
          : "Unable to load notifications.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [isRTL, toast]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const socket = getSocket();
    const activeOrganizationId = user?.activeWorkspace?.organizationId ?? null;
    const activeStoreId = user?.activeWorkspace?.storeId ?? null;

    const belongsToActiveWorkspace = (notification: NotificationItem) => {
      if (!activeOrganizationId || !activeStoreId) return true;
      return (
        notification.organizationId === activeOrganizationId &&
        notification.storeId === activeStoreId
      );
    };

    const onNotification = (notification: NotificationItem) => {
      const parsed = notificationSchema.safeParse(notification);
      if (!parsed.success) return;
      if (!belongsToActiveWorkspace(parsed.data)) return;
      setItems((previous) => [parsed.data, ...previous].slice(0, 100));
    };

    socket.on("notification:new", onNotification);
    return () => {
      socket.off("notification:new", onNotification);
    };
  }, [user?.activeWorkspace?.organizationId, user?.activeWorkspace?.storeId]);

  const clearAll = async () => {
    setIsClearing(true);
    try {
      const response = await fetch("/api/notifications", {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to clear notifications");
      }
      setItems([]);
      toast({
        title: isRTL ? "تم المسح" : "Cleared",
        description: isRTL
          ? "تم حذف كل التنبيهات."
          : "All notifications were removed.",
      });
    } catch {
      toast({
        title: isRTL ? "خطأ" : "Error",
        description: isRTL
          ? "تعذر حذف التنبيهات."
          : "Unable to clear notifications.",
        variant: "destructive",
      });
    } finally {
      setIsClearing(false);
    }
  };

  const notifications = useMemo(() => items, [items]);

  return (
    <SettingsShell
      title={isRTL ? "تنبيهات النظام" : "System Notifications"}
      description={
        isRTL
          ? "متابعة فورية لأحداث واتساب، أخطاء API، وتنبيهات الذكاء الاصطناعي."
          : "Live feed for WhatsApp events, API errors, and AI warning logs."
      }
    >
      <Card className="rounded-2xl border border-border shadow-sm">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <CardTitle>{isRTL ? "الخلاصة الحية" : "Live Feed"}</CardTitle>
                <CardDescription>
                  {isRTL
                    ? `${notifications.length} تنبيه`
                    : `${notifications.length} notifications`}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl"
                onClick={() => void loadNotifications()}
                disabled={isLoading}
              >
                <RefreshCcw className="h-4 w-4" />
                {isRTL ? "تحديث" : "Refresh"}
              </Button>
              <Button
                type="button"
                variant="destructive"
                className="rounded-xl"
                onClick={() => void clearAll()}
                disabled={isClearing}
              >
                <Trash2 className="h-4 w-4" />
                {isRTL ? "مسح الكل" : "Clear All"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {notifications.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
              {isRTL ? "لا توجد تنبيهات حالياً." : "No notifications yet."}
            </div>
          ) : null}

          {notifications.map((item) => (
            <div key={item.id} className="rounded-xl border border-border bg-background p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={severityMeta[item.severity].className}>
                  {isRTL
                    ? item.severity === "error"
                      ? "خطأ"
                      : item.severity === "warn"
                        ? "تحذير"
                        : "معلومة"
                    : severityMeta[item.severity].label}
                </Badge>
                <span className="text-xs text-muted-foreground">{item.source}</span>
                <span className="text-xs text-muted-foreground">
                  {formatDate(item.createdAt, language)}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-foreground">{item.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{item.message}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </SettingsShell>
  );
}
