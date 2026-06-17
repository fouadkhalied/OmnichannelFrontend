import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { z } from "zod";
import {
  Bot,
  Check,
  LogOut,
  MessageSquare,
  Phone,
  Plus,
  QrCode,
  RefreshCcw,
  Save,
  Trash2,
  Users,
  WifiOff,
} from "lucide-react";
import { SettingsShell } from "./SettingsShell";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { getSocket } from "@/lib/socket";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const whatsappSessionSchema = z.object({
  id: z.string(),
  status: z.enum([
    "initializing",
    "qr",
    "authenticated",
    "ready",
    "disconnected",
    "error",
  ]),
  phoneNumber: z.string().nullable().optional(),
  qrDataUrl: z.string().nullable().optional(),
});
const whatsappSessionsSchema = z.array(whatsappSessionSchema);
const whatsappGroupSchema = z.object({
  id: z.string(),
  name: z.string(),
  participantsCount: z.number(),
  isAdmin: z.boolean(),
});
const whatsappSessionGroupsSchema = z.object({
  sessionId: z.string(),
  groups: z.array(whatsappGroupSchema),
  totalGroups: z.number(),
});
const whatsappSendTestResultSchema = z.object({
  sessionId: z.string(),
  chatId: z.string(),
  status: z.enum(["sent", "pending"]),
  reason: z.string().optional(),
});
const whatsappConfigSchema = z.object({
  runtimeMode: z.enum(["single", "multi"]).default("single"),
  orderMessages: z.object({
    enabled: z.boolean().default(false),
    confirmationTemplate: z.string().default(
      "Hi {{name}}, your order {{order_id}} from {{store_name}} is confirmed.\nTotal: {{total_price}} {{currency}}\nTrack order: {{order_status_url}}\nStore: {{store_url}}",
    ),
    cancellationTemplate: z.string().default(
      "Hi {{name}}, your order has been cancelled. Let us know if you need help.",
    ),
    routing: z
      .object({
        primarySessionId: z.string().nullable().default(null),
        fallbackSessionIds: z.array(z.string()).default([]),
      })
      .default({
        primarySessionId: null,
        fallbackSessionIds: [],
      }),
  }).default({
    enabled: false,
    confirmationTemplate:
      "Hi {{name}}, your order {{order_id}} from {{store_name}} is confirmed.\nTotal: {{total_price}} {{currency}}\nTrack order: {{order_status_url}}\nStore: {{store_url}}",
    cancellationTemplate:
      "Hi {{name}}, your order has been cancelled. Let us know if you need help.",
    routing: {
      primarySessionId: null,
      fallbackSessionIds: [],
    },
  }),
  aiAutoReply: z.object({
    enabled: z.boolean().default(false),
    allowedSessionIds: z.array(z.string()).default([]),
    failureFallbackMessage: z
      .string()
      .default("Thanks for your message. Our team will get back to you shortly."),
  }).default({
    enabled: false,
    allowedSessionIds: [],
    failureFallbackMessage: "Thanks for your message. Our team will get back to you shortly.",
  }),
});
const whatsappRuntimeModeSchema = z.object({
  activeMode: z.enum(["single", "multi"]),
  configuredMode: z.enum(["single", "multi"]),
  restartRequired: z.boolean(),
});
const settingsWithWhatsAppSchema = z.object({
  whatsappConfig: whatsappConfigSchema.nullish(),
});

const whatsappApi = {
  list: {
    method: "GET",
    path: "/api/whatsapp/sessions",
  },
  create: {
    method: "POST",
    path: "/api/whatsapp/sessions",
  },
  delete: {
    method: "DELETE",
    path: "/api/whatsapp/sessions/:id",
  },
  restart: {
    method: "POST",
    path: "/api/whatsapp/sessions/:id/restart",
  },
  logout: {
    method: "POST",
    path: "/api/whatsapp/sessions/:id/logout",
  },
  groupsBySession: {
    method: "GET",
    path: "/api/whatsapp/sessions/:id/groups",
  },
} as const;

type WhatsAppSession = z.infer<typeof whatsappSessionsSchema>[number];

type SessionUpdatePayload = {
  organizationId?: string;
  storeId?: string;
  tenantKey?: string;
  sessionId: string;
  status?: WhatsAppSession["status"];
  phoneNumber?: string | null;
  qrDataUrl?: string | null;
};

const uniqueStrings = (values: string[]) => Array.from(new Set(values.filter(Boolean)));

export default function SettingsWhatsAppPage() {
  const { isRTL } = useLanguage();
  const { toast } = useToast();
  const { user } = useAuth();
  const isMounted = useRef(true);
  const defaultConfig = useMemo(() => whatsappConfigSchema.parse({}), []);

  const [runtimeMode, setRuntimeMode] = useState<"single" | "multi">(defaultConfig.runtimeMode);
  const [runtimeModeStatus, setRuntimeModeStatus] = useState<z.infer<typeof whatsappRuntimeModeSchema> | null>(null);
  const [isLoadingRuntimeMode, setIsLoadingRuntimeMode] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  const [orderMessagesEnabled, setOrderMessagesEnabled] = useState(defaultConfig.orderMessages.enabled);
  const [confirmationTemplate, setConfirmationTemplate] = useState(defaultConfig.orderMessages.confirmationTemplate);
  const [cancellationTemplate, setCancellationTemplate] = useState(defaultConfig.orderMessages.cancellationTemplate);
  const [orderPrimarySessionId, setOrderPrimarySessionId] = useState<string | null>(
    defaultConfig.orderMessages.routing.primarySessionId,
  );
  const [orderFallbackSessionIds, setOrderFallbackSessionIds] = useState<string[]>(
    defaultConfig.orderMessages.routing.fallbackSessionIds,
  );

  const [aiAutoReplyEnabled, setAiAutoReplyEnabled] = useState(defaultConfig.aiAutoReply.enabled);
  const [aiAllowedSessionIds, setAiAllowedSessionIds] = useState<string[]>(defaultConfig.aiAutoReply.allowedSessionIds);
  const [aiFailureFallbackMessage, setAiFailureFallbackMessage] = useState(
    defaultConfig.aiAutoReply.failureFallbackMessage,
  );

  const [sessions, setSessions] = useState<WhatsAppSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [checkingSessionId, setCheckingSessionId] = useState<string | null>(null);
  const [loggingOutSessionId, setLoggingOutSessionId] = useState<string | null>(null);
  const [loadingGroupsSessionId, setLoadingGroupsSessionId] = useState<string | null>(null);
  const [busySessionId, setBusySessionId] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const [testPhoneNumber, setTestPhoneNumber] = useState("");
  const [isSendingTestMessage, setIsSendingTestMessage] = useState(false);

  const selectedSession = useMemo(
    () => sessions.find((session) => session.id === selectedSessionId) ?? null,
    [sessions, selectedSessionId],
  );

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const loadSessions = useCallback(async () => {
    setIsLoadingSessions(true);
    setSessionError(null);
    try {
      const res = await fetch(whatsappApi.list.path, { credentials: "include" });
      if (!res.ok) {
        throw new Error("Failed to load sessions");
      }
      const payload = whatsappSessionsSchema.parse(await res.json());
      if (!isMounted.current) return null;
      setSessions(payload);
      setSelectedSessionId((prev) => prev ?? payload[0]?.id ?? null);
      return payload;
    } catch {
      if (!isMounted.current) return null;
      setSessionError(
        isRTL ? "تعذر تحميل جلسات واتساب." : "Unable to load WhatsApp sessions.",
      );
      return null;
    } finally {
      if (isMounted.current) {
        setIsLoadingSessions(false);
      }
    }
  }, [isRTL]);

  const loadWhatsAppConfig = useCallback(async () => {
    try {
      const response = await fetch("/api/settings", { credentials: "include" });
      if (!response.ok) {
        throw new Error("Failed to load WhatsApp config");
      }
      const payload = settingsWithWhatsAppSchema.parse(await response.json());
      const config = whatsappConfigSchema.parse(payload.whatsappConfig ?? defaultConfig);

      if (!isMounted.current) return;
      setRuntimeMode(config.runtimeMode);
      setOrderMessagesEnabled(config.orderMessages.enabled);
      setConfirmationTemplate(config.orderMessages.confirmationTemplate);
      setCancellationTemplate(config.orderMessages.cancellationTemplate);
      setOrderPrimarySessionId(config.orderMessages.routing.primarySessionId);
      setOrderFallbackSessionIds(uniqueStrings(config.orderMessages.routing.fallbackSessionIds));
      setAiAutoReplyEnabled(config.aiAutoReply.enabled);
      setAiAllowedSessionIds(uniqueStrings(config.aiAutoReply.allowedSessionIds));
      setAiFailureFallbackMessage(config.aiAutoReply.failureFallbackMessage);
    } catch {
      if (!isMounted.current) return;
      toast({
        title: isRTL ? "تعذر التحميل" : "Failed",
        description: isRTL
          ? "تعذر تحميل إعدادات واتساب."
          : "Unable to load WhatsApp automation settings.",
        variant: "destructive",
      });
    }
  }, [defaultConfig, isRTL, toast]);

  const loadRuntimeModeStatus = useCallback(async () => {
    setIsLoadingRuntimeMode(true);
    try {
      const response = await fetch("/api/whatsapp/runtime-mode", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to load runtime mode");
      }
      const payload = whatsappRuntimeModeSchema.parse(await response.json());
      if (!isMounted.current) return;
      setRuntimeModeStatus(payload);
    } catch {
      if (!isMounted.current) return;
      setRuntimeModeStatus(null);
    } finally {
      if (isMounted.current) {
        setIsLoadingRuntimeMode(false);
      }
    }
  }, []);

  useEffect(() => {
    loadSessions();
    loadWhatsAppConfig();
    loadRuntimeModeStatus();
  }, [loadRuntimeModeStatus, loadSessions, loadWhatsAppConfig]);

  useEffect(() => {
    if (!sessions.length) {
      setSelectedSessionId(null);
      return;
    }

    const exists = sessions.some((session) => session.id === selectedSessionId);
    if (!exists) {
      setSelectedSessionId(sessions[0].id);
    }
  }, [sessions, selectedSessionId]);

  useEffect(() => {
    setOrderFallbackSessionIds((prev) => prev.filter((id) => id !== orderPrimarySessionId));
  }, [orderPrimarySessionId]);

  useEffect(() => {
    const socket = getSocket();
    const activeOrganizationId = user?.activeWorkspace?.organizationId ?? null;
    const activeStoreId = user?.activeWorkspace?.storeId ?? null;

    const belongsToActiveWorkspace = (payload: SessionUpdatePayload) => {
      if (!activeOrganizationId || !activeStoreId) return true;
      if (!payload.organizationId || !payload.storeId) return false;
      return payload.organizationId === activeOrganizationId && payload.storeId === activeStoreId;
    };

    const handleQr = (payload: SessionUpdatePayload) => {
      if (!belongsToActiveWorkspace(payload)) return;
      if (!payload.sessionId || !payload.qrDataUrl) return;
      setSessions((prev) => {
        const exists = prev.some((session) => session.id === payload.sessionId);
        if (!exists) {
          return [
            ...prev,
            {
              id: payload.sessionId,
              status: "qr",
              qrDataUrl: payload.qrDataUrl,
              phoneNumber: null,
            },
          ];
        }
        return prev.map((session) =>
          session.id === payload.sessionId
            ? { ...session, status: "qr", qrDataUrl: payload.qrDataUrl, phoneNumber: null }
            : session,
        );
      });
    };

    const handleStatus = (payload: SessionUpdatePayload) => {
      if (!belongsToActiveWorkspace(payload)) return;
      if (!payload.sessionId || !payload.status) return;
      setSessions((prev) => {
        const exists = prev.some((session) => session.id === payload.sessionId);
        if (!exists) {
          return [
            ...prev,
            {
              id: payload.sessionId,
              status: payload.status ?? "initializing",
              phoneNumber: payload.phoneNumber ?? null,
              qrDataUrl: payload.status === "qr" ? payload.qrDataUrl ?? null : null,
            },
          ];
        }
        return prev.map((session) =>
          session.id === payload.sessionId
            ? {
                ...session,
                status: payload.status ?? session.status,
                phoneNumber: payload.phoneNumber ?? session.phoneNumber ?? null,
                qrDataUrl:
                  payload.status === "qr"
                    ? payload.qrDataUrl ?? session.qrDataUrl ?? null
                    : null,
              }
            : session,
        );
      });
    };

    socket.on("whatsapp_qr", handleQr);
    socket.on("whatsapp_status", handleStatus);

    return () => {
      socket.off("whatsapp_qr", handleQr);
      socket.off("whatsapp_status", handleStatus);
    };
  }, [user?.activeWorkspace?.organizationId, user?.activeWorkspace?.storeId]);

  const statusMeta = {
    initializing: {
      label: isRTL ? "جارٍ الربط" : "Connecting",
      className: "bg-blue-50 text-blue-700 border border-blue-200",
    },
    qr: {
      label: isRTL ? "امسح QR" : "Scan QR",
      className: "bg-amber-50 text-amber-700 border border-amber-200",
    },
    authenticated: {
      label: isRTL ? "تم التحقق" : "Authenticated",
      className: "bg-indigo-50 text-indigo-700 border border-indigo-200",
    },
    ready: {
      label: isRTL ? "متصل" : "Connected",
      className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    },
    disconnected: {
      label: isRTL ? "غير متصل" : "Disconnected",
      className: "bg-rose-50 text-rose-700 border border-rose-200",
    },
    error: {
      label: isRTL ? "خطأ" : "Error",
      className: "bg-rose-50 text-rose-700 border border-rose-200",
    },
  } as const;

  const availableSessionIds = useMemo(() => sessions.map((session) => session.id), [sessions]);
  const activeRuntimeMode = runtimeModeStatus?.activeMode ?? runtimeMode;
  const isSingleRuntimeWithExistingSession =
    activeRuntimeMode === "single" && sessions.length > 0;
  const unknownPrimarySessionId = useMemo(() => {
    if (!orderPrimarySessionId) return null;
    return availableSessionIds.includes(orderPrimarySessionId)
      ? null
      : orderPrimarySessionId;
  }, [availableSessionIds, orderPrimarySessionId]);

  const buildConfigPayload = () => {
    return whatsappConfigSchema.parse({
      runtimeMode,
      orderMessages: {
        enabled: orderMessagesEnabled,
        confirmationTemplate:
          confirmationTemplate.trim() || defaultConfig.orderMessages.confirmationTemplate,
        cancellationTemplate:
          cancellationTemplate.trim() || defaultConfig.orderMessages.cancellationTemplate,
        routing: {
          primarySessionId: orderPrimarySessionId,
          fallbackSessionIds: uniqueStrings(orderFallbackSessionIds).filter(
            (id) => id !== orderPrimarySessionId,
          ),
        },
      },
      aiAutoReply: {
        enabled: aiAutoReplyEnabled,
        allowedSessionIds: uniqueStrings(aiAllowedSessionIds),
        failureFallbackMessage:
          aiFailureFallbackMessage.trim() || defaultConfig.aiAutoReply.failureFallbackMessage,
      },
    });
  };

  const handleSave = async () => {
    setIsSavingConfig(true);
    try {
      const whatsappConfig = buildConfigPayload();
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ whatsappConfig }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.message || "Failed to save WhatsApp settings");
      }

      await loadRuntimeModeStatus();
      toast({
        title: isRTL ? "تم الحفظ" : "Saved",
        description: isRTL
          ? "تم حفظ إعدادات أتمتة واتساب بنجاح."
          : "WhatsApp automation settings were saved successfully.",
      });
    } catch (error) {
      toast({
        title: isRTL ? "تعذر الحفظ" : "Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "حدث خطأ أثناء حفظ الإعدادات."
              : "Something went wrong while saving settings.",
        variant: "destructive",
      });
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleCreateSession = async () => {
    if (isSingleRuntimeWithExistingSession) {
      toast({
        title: isRTL ? "وضع الجلسة الفردية مفعل" : "Single mode is active",
        description: isRTL
          ? "يمكنك استخدام جلسة واحدة فقط في وضع Single. بدّل إلى Multi ثم أعد تشغيل الخادم لإنشاء جلسات إضافية."
          : "Only one session is allowed in single mode. Switch to multi mode, then restart the server to create additional sessions.",
      });
      return;
    }

    setIsCreatingSession(true);
    try {
      const res = await fetch(whatsappApi.create.path, {
        method: whatsappApi.create.method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        throw new Error("Failed to create session");
      }
      const session = whatsappSessionSchema.parse(await res.json());
      setSessions((prev) => {
        const exists = prev.some((item) => item.id === session.id);
        if (exists) {
          return prev.map((item) => (item.id === session.id ? session : item));
        }
        return [...prev, session];
      });
      setSelectedSessionId(session.id);
      toast({
        title: isRTL ? "تم الإنشاء" : "Session created",
        description: isRTL
          ? activeRuntimeMode === "single"
            ? "تم تجهيز الجلسة الأساسية. امسح رمز QR للمتابعة."
            : "تم إنشاء جلسة واتساب جديدة. امسح رمز QR للمتابعة."
          : activeRuntimeMode === "single"
            ? "Primary WhatsApp session is ready. Scan the QR to connect."
            : "A new WhatsApp session is ready. Scan the QR to connect.",
      });
    } catch {
      toast({
        title: isRTL ? "تعذر الإنشاء" : "Failed",
        description: isRTL ? "لم نتمكن من إنشاء جلسة جديدة." : "Unable to create session.",
        variant: "destructive",
      });
    } finally {
      setIsCreatingSession(false);
    }
  };

  const handleRestartSession = async (id: string) => {
    setBusySessionId(id);
    try {
      const res = await fetch(whatsappApi.restart.path.replace(":id", id), {
        method: whatsappApi.restart.method,
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Failed to restart session");
      }
      const session = whatsappSessionSchema.parse(await res.json());
      setSessions((prev) => prev.map((item) => (item.id === id ? session : item)));
      toast({
        title: isRTL ? "تمت إعادة التشغيل" : "Restarted",
        description: isRTL
          ? "تمت إعادة تشغيل الجلسة بنجاح."
          : "Session restarted successfully.",
      });
    } catch {
      toast({
        title: isRTL ? "تعذر إعادة التشغيل" : "Failed",
        description: isRTL ? "لم نتمكن من إعادة تشغيل الجلسة." : "Unable to restart session.",
        variant: "destructive",
      });
    } finally {
      setBusySessionId(null);
    }
  };

  const handleLogoutSession = async (id: string) => {
    setLoggingOutSessionId(id);
    try {
      const res = await fetch(whatsappApi.logout.path.replace(":id", id), {
        method: whatsappApi.logout.method,
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Failed to logout session");
      }
      setSessions((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status: "disconnected", phoneNumber: null, qrDataUrl: null }
            : item,
        ),
      );
      toast({
        title: isRTL ? "تم تسجيل الخروج" : "Logged out",
        description: isRTL
          ? "تم تسجيل الخروج من الجلسة."
          : "Session logged out successfully.",
      });
    } catch {
      toast({
        title: isRTL ? "تعذر تسجيل الخروج" : "Failed",
        description: isRTL ? "لم نتمكن من تسجيل الخروج." : "Unable to logout session.",
        variant: "destructive",
      });
    } finally {
      setLoggingOutSessionId(null);
    }
  };

  const handleFetchGroups = async (id: string) => {
    setLoadingGroupsSessionId(id);
    try {
      const res = await fetch(whatsappApi.groupsBySession.path.replace(":id", id), {
        method: whatsappApi.groupsBySession.method,
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Failed to fetch groups");
      }
      const payload = whatsappSessionGroupsSchema.parse(await res.json());
      toast({
        title: isRTL ? "مجموعات واتساب" : "WhatsApp groups",
        description: isRTL
          ? `تم العثور على ${payload.totalGroups} مجموعة.`
          : `Found ${payload.totalGroups} groups.`,
      });
    } catch {
      toast({
        title: isRTL ? "تعذر جلب المجموعات" : "Failed",
        description: isRTL ? "لم نتمكن من جلب المجموعات." : "Unable to fetch groups.",
        variant: "destructive",
      });
    } finally {
      setLoadingGroupsSessionId(null);
    }
  };

  const handleDeleteSession = async (id: string) => {
    setBusySessionId(id);
    try {
      const res = await fetch(whatsappApi.delete.path.replace(":id", id), {
        method: whatsappApi.delete.method,
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Failed to delete session");
      }
      setSessions((prev) => prev.filter((item) => item.id !== id));
      setSelectedSessionId((prev) => (prev === id ? null : prev));
      toast({
        title: isRTL ? "تم الحذف" : "Deleted",
        description: isRTL ? "تم حذف الجلسة بنجاح." : "Session deleted successfully.",
      });
    } catch {
      toast({
        title: isRTL ? "تعذر الحذف" : "Failed",
        description: isRTL ? "لم نتمكن من حذف الجلسة." : "Unable to delete session.",
        variant: "destructive",
      });
    } finally {
      setBusySessionId(null);
    }
  };

  const handleCheckSession = async (id: string) => {
    setCheckingSessionId(id);
    const payload = await loadSessions();
    const session = payload?.find((item) => item.id === id) ?? null;
    if (!session) {
      toast({
        title: isRTL ? "تعذر التحقق" : "Check failed",
        description: isRTL ? "لم نجد الجلسة المطلوبة." : "Session not found.",
        variant: "destructive",
      });
      setCheckingSessionId(null);
      return;
    }

    const label = statusMeta[session.status]?.label ?? session.status;
    const description =
      session.status === "ready"
        ? session.phoneNumber
          ? isRTL
            ? `متصل على ${session.phoneNumber}`
            : `Connected on ${session.phoneNumber}`
          : isRTL
            ? "تم الاتصال بنجاح."
            : "Connected successfully."
        : session.status === "qr"
          ? isRTL
            ? "امسح رمز QR للمتابعة."
            : "Scan the QR code to continue."
          : session.status === "authenticated"
            ? isRTL
              ? "تم التحقق. ننتظر الاتصال الكامل."
              : "Authenticated. Waiting to finish connecting."
            : session.status === "disconnected"
              ? isRTL
                ? "الجلسة غير متصلة. حاول إعادة التشغيل."
                : "Disconnected. Try restarting."
              : session.status === "error"
                ? isRTL
                  ? "حدث خطأ. حاول إعادة التشغيل."
                  : "An error occurred. Try restarting."
                : isRTL
                  ? "جاري محاولة الاتصال."
                  : "Trying to connect.";

    toast({
      title: isRTL ? "حالة الجلسة" : "Session status",
      description: `${label} • ${description}`,
    });
    setCheckingSessionId(null);
  };

  const handleSendTestMessage = async () => {
    let phone = testPhoneNumber.trim();
    if (!phone) {
      toast({
        title: isRTL ? "أدخل الرقم" : "Enter phone",
        description: isRTL
          ? "يرجى إدخال رقم الهاتف لإرسال رسالة اختبار."
          : "Please enter a phone number to send a test message.",
        variant: "destructive",
      });
      return;
    }

    if (!phone.startsWith("2")) {
      phone = `2${phone}`;
    }

    setIsSendingTestMessage(true);
    try {
      const response = await fetch("/api/whatsapp/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ phone, sessionId: selectedSessionId }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.message || "Failed to send test message");
      }

      const parsed = whatsappSendTestResultSchema.safeParse(payload);
      if (!parsed.success) {
        throw new Error(
          isRTL
            ? "استجابة غير متوقعة من خادم واتساب."
            : "Unexpected WhatsApp server response.",
        );
      }

      if (parsed.data.status !== "sent") {
        throw new Error(
          parsed.data.reason ||
            (isRTL
              ? "تعذر إرسال الرسالة. تأكد من جاهزية الجلسة ثم حاول مجددًا."
              : "Message was not sent. Ensure the session is ready and try again."),
        );
      }

      toast({
        title: isRTL ? "تم الإرسال" : "Sent",
        description: isRTL
          ? "تم إرسال رسالة اختبار عبر واتساب."
          : "Test WhatsApp message sent successfully.",
      });
    } catch (error) {
      toast({
        title: isRTL ? "تعذر الإرسال" : "Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "حدث خطأ أثناء إرسال رسالة الاختبار."
              : "Something went wrong while sending the test message.",
        variant: "destructive",
      });
    } finally {
      setIsSendingTestMessage(false);
    }
  };

  const toggleFallbackSession = (sessionId: string, checked: boolean) => {
    setOrderFallbackSessionIds((prev) => {
      const next = checked
        ? uniqueStrings([...prev, sessionId])
        : prev.filter((item) => item !== sessionId);
      return next.filter((id) => id !== orderPrimarySessionId);
    });
  };

  const toggleAiAllowedSession = (sessionId: string, checked: boolean) => {
    setAiAllowedSessionIds((prev) => {
      return checked
        ? uniqueStrings([...prev, sessionId])
        : prev.filter((item) => item !== sessionId);
    });
  };

  const renderSessionLabel = (session: WhatsAppSession) => {
    const status = statusMeta[session.status]?.label ?? session.status;
    const suffix = session.phoneNumber ? ` • ${session.phoneNumber}` : "";
    return `${session.id} (${status}${suffix})`;
  };

  return (
    <SettingsShell
      title={isRTL ? "أتمتة واتساب" : "WhatsApp Automation"}
      description={
        isRTL
          ? "افصل رسائل الطلب عن ردود الذكاء الاصطناعي وحدد توجيه كل تدفق."
          : "Separate order messaging from AI auto-replies and control routing for each flow."
      }
    >
      <Card className="rounded-2xl border border-border shadow-sm">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <CardTitle>{isRTL ? "نمط الجلسات" : "Session Runtime Mode"}</CardTitle>
              <CardDescription>
                {isRTL
                  ? "يمكنك اختيار Single أو Multi. التطبيق الفعلي يتطلب إعادة تشغيل الخادم."
                  : "Choose single or multi session mode. Runtime changes apply after server restart."}
              </CardDescription>
            </div>
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={loadRuntimeModeStatus}
              disabled={isLoadingRuntimeMode}
            >
              {isLoadingRuntimeMode ? (
                <div className="h-4 w-4 border-2 border-foreground/40 border-t-foreground rounded-full animate-spin" />
              ) : (
                <RefreshCcw className="h-4 w-4" />
              )}
              {isRTL ? "تحديث الحالة" : "Refresh status"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRuntimeMode("single")}
              className={cn(
                "rounded-xl border p-4 text-left transition-all",
                runtimeMode === "single"
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:bg-muted/50",
              )}
            >
              <p className="text-sm font-semibold">{isRTL ? "Single" : "Single"}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {isRTL
                  ? "جلسة أساسية واحدة فعالة."
                  : "Only one primary session is active."}
              </p>
            </button>
            <button
              type="button"
              onClick={() => setRuntimeMode("multi")}
              className={cn(
                "rounded-xl border p-4 text-left transition-all",
                runtimeMode === "multi"
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:bg-muted/50",
              )}
            >
              <p className="text-sm font-semibold">{isRTL ? "Multi" : "Multi"}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {isRTL
                  ? "تشغيل أكثر من جلسة وتوجيه الرسائل بينها."
                  : "Use multiple connected sessions and route messages between them."}
              </p>
            </button>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">{isRTL ? "الوضع الفعلي:" : "Active mode:"}</span>
              <Badge className="bg-slate-100 text-slate-700 border border-slate-200">
                {(runtimeModeStatus?.activeMode ?? "-").toUpperCase()}
              </Badge>
              <span className="text-muted-foreground">{isRTL ? "المضبوط:" : "Configured:"}</span>
              <Badge className="bg-slate-100 text-slate-700 border border-slate-200">
                {(runtimeModeStatus?.configuredMode ?? runtimeMode).toUpperCase()}
              </Badge>
            </div>

            {!runtimeModeStatus ? (
              <div className="rounded-lg border border-border bg-card p-3 text-xs text-muted-foreground">
                {isRTL
                  ? "تعذر قراءة الحالة الفعلية حالياً. يمكنك الحفظ ثم إعادة التحقق."
                  : "Unable to read active runtime status right now. Save and refresh status again."}
              </div>
            ) : runtimeModeStatus.restartRequired ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-800 text-xs">
                {isRTL
                  ? "توجد تغييرات في نمط الجلسات تنتظر إعادة تشغيل الخادم."
                  : "Session mode change is saved, but a server restart is required to apply it."}
              </div>
            ) : (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-800 text-xs">
                {isRTL
                  ? "النمط الحالي متطابق مع الإعدادات المحفوظة."
                  : "Runtime mode matches the saved configuration."}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border border-border shadow-sm">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <CardTitle>{isRTL ? "اتصال واتساب" : "WhatsApp Connection"}</CardTitle>
                <CardDescription>
                  {isRTL
                    ? activeRuntimeMode === "single"
                      ? "وضع Single مفعل: يمكنك ربط جلسة أساسية واحدة."
                      : "أنشئ جلسات واتساب وقم بمسح رمز QR للربط"
                    : activeRuntimeMode === "single"
                      ? "Single mode is active: one primary session can be connected."
                      : "Create sessions and scan the QR code to connect."}
                </CardDescription>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={loadSessions}
                variant="outline"
                className="rounded-xl"
                data-testid="button-refresh-whatsapp-sessions"
                disabled={isLoadingSessions}
              >
                {isLoadingSessions ? (
                  <div className="h-4 w-4 border-2 border-foreground/40 border-t-foreground rounded-full animate-spin" />
                ) : (
                  <RefreshCcw className="h-4 w-4" />
                )}
                {isRTL ? "تحديث" : "Refresh"}
              </Button>
              <Button
                onClick={handleCreateSession}
                className="rounded-xl"
                data-testid="button-create-whatsapp-session"
                disabled={isCreatingSession || isSingleRuntimeWithExistingSession}
              >
                {isCreatingSession ? (
                  <div className="h-4 w-4 border-2 border-white/60 border-t-white rounded-full animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {activeRuntimeMode === "single"
                  ? isRTL
                    ? "إنشاء الجلسة الأساسية"
                    : "Create Primary"
                  : isRTL
                    ? "جلسة جديدة"
                    : "New Session"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {isSingleRuntimeWithExistingSession ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              {isRTL
                ? "لا يمكن إنشاء جلسات إضافية الآن لأن الخادم يعمل بوضع Single. لتفعيل جلسات متعددة: اختر Multi في Session Runtime Mode، احفظ الإعدادات، ثم أعد تشغيل الخادم."
                : "Additional sessions cannot be created while the server is running in single mode. To allow multiple sessions: set Session Runtime Mode to Multi, save settings, then restart the server."}
            </div>
          ) : null}

          {sessionError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {sessionError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1.4fr] gap-6">
            <div className="space-y-3">
              <p className="text-sm font-semibold">{isRTL ? "الجلسات" : "Sessions"}</p>
              <div className="space-y-3">
                {isLoadingSessions ? (
                  <div className="flex items-center justify-center rounded-xl border border-border bg-muted p-6">
                    <div className="h-5 w-5 border-2 border-primary/40 border-t-primary rounded-full animate-spin" />
                  </div>
                ) : sessions.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
                    {isRTL
                      ? "لا توجد جلسات بعد. أنشئ جلسة للبدء."
                      : "No sessions yet. Create one to get started."}
                  </div>
                ) : (
                  sessions.map((session) => {
                    const statusInfo = statusMeta[session.status] ?? statusMeta.disconnected;
                    const isSelected = session.id === selectedSessionId;
                    return (
                      <button
                        key={session.id}
                        type="button"
                        onClick={() => setSelectedSessionId(session.id)}
                        className={cn(
                          "w-full rounded-xl border px-4 py-3 text-left transition-all",
                          isSelected
                            ? "border-primary bg-primary/5 shadow-sm"
                            : "border-border bg-card hover:bg-muted/40",
                        )}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold">
                              {isRTL ? "جلسة" : "Session"} {session.id}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {session.phoneNumber
                                ? session.phoneNumber
                                : isRTL
                                  ? "غير متصل بعد"
                                  : "Not connected yet"}
                            </p>
                          </div>
                          <Badge className={statusInfo.className}>{statusInfo.label}</Badge>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-muted/40 p-4">
              {selectedSession ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">
                        {isRTL ? "الجلسة المحددة" : "Selected session"}
                      </p>
                      <p className="text-xs text-muted-foreground">{selectedSession.id}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-lg"
                        onClick={() => handleCheckSession(selectedSession.id)}
                        disabled={checkingSessionId === selectedSession.id}
                        data-testid="button-check-whatsapp-session"
                      >
                        {checkingSessionId === selectedSession.id ? (
                          <div className="h-4 w-4 border-2 border-foreground/40 border-t-foreground rounded-full animate-spin" />
                        ) : (
                          <RefreshCcw className="h-4 w-4" />
                        )}
                        {isRTL ? "تحقق" : "Check"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-lg"
                        onClick={() => handleFetchGroups(selectedSession.id)}
                        disabled={loadingGroupsSessionId === selectedSession.id}
                        data-testid="button-groups-whatsapp-session"
                      >
                        {loadingGroupsSessionId === selectedSession.id ? (
                          <div className="h-4 w-4 border-2 border-foreground/40 border-t-foreground rounded-full animate-spin" />
                        ) : (
                          <Users className="h-4 w-4" />
                        )}
                        {isRTL ? "المجموعات" : "Groups"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-lg"
                        onClick={() => handleRestartSession(selectedSession.id)}
                        disabled={busySessionId === selectedSession.id}
                        data-testid="button-restart-whatsapp-session"
                      >
                        <RefreshCcw className="h-4 w-4" />
                        {isRTL ? "إعادة تشغيل" : "Restart"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-lg text-amber-600 border-amber-200 hover:bg-amber-50"
                        onClick={() => handleLogoutSession(selectedSession.id)}
                        disabled={loggingOutSessionId === selectedSession.id}
                        data-testid="button-logout-whatsapp-session"
                      >
                        {loggingOutSessionId === selectedSession.id ? (
                          <div className="h-4 w-4 border-2 border-amber-500/40 border-t-amber-600 rounded-full animate-spin" />
                        ) : (
                          <LogOut className="h-4 w-4" />
                        )}
                        {isRTL ? "تسجيل خروج" : "Logout"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-lg text-rose-600 border-rose-200 hover:bg-rose-50"
                        onClick={() => handleDeleteSession(selectedSession.id)}
                        disabled={busySessionId === selectedSession.id}
                        data-testid="button-delete-whatsapp-session"
                      >
                        <Trash2 className="h-4 w-4" />
                        {isRTL ? "حذف" : "Delete"}
                      </Button>
                    </div>
                  </div>

                  {selectedSession.status === "ready" && selectedSession.phoneNumber ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                      <div className="flex items-center gap-3 text-emerald-700">
                        <Phone className="h-4 w-4" />
                        <div>
                          <p className="text-sm font-semibold">
                            {isRTL ? "تم الربط بنجاح" : "Connected"}
                          </p>
                          <p className="text-xs">{selectedSession.phoneNumber}</p>
                        </div>
                      </div>
                    </div>
                  ) : selectedSession.status === "qr" && selectedSession.qrDataUrl ? (
                    <div className="rounded-xl border border-amber-200 bg-white p-4 flex flex-col items-center gap-3">
                      <img
                        src={selectedSession.qrDataUrl}
                        alt={isRTL ? "رمز QR للواتساب" : "WhatsApp QR code"}
                        className="w-48 h-48"
                        data-testid="whatsapp-qr-image"
                      />
                      <p className="text-xs text-muted-foreground text-center">
                        {isRTL
                          ? "افتح واتساب > الأجهزة المرتبطة > اربط جهازاً ثم امسح الرمز."
                          : "Open WhatsApp → Linked devices → Link a device, then scan the QR."}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-border bg-card p-4">
                      <div className="flex items-center gap-3 text-muted-foreground">
                        <WifiOff className="h-4 w-4" />
                        <p className="text-sm">
                          {isRTL
                            ? "في انتظار الاتصال أو مسح رمز QR."
                            : "Waiting for connection or QR scan."}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  {isRTL ? "اختر جلسة لعرض تفاصيلها." : "Select a session to see details."}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border border-border shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-rose-100 flex items-center justify-center text-rose-700">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>{isRTL ? "رسائل الطلب" : "Order Messages"}</CardTitle>
              <CardDescription>
                {isRTL
                  ? "تدفق مستقل لرسائل التأكيد والإلغاء مع توجيه جلسات أساسي/احتياطي."
                  : "Dedicated confirmation/cancellation flow with primary and fallback session routing."}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-muted rounded-xl border border-border">
            <div className="space-y-1">
              <Label className="text-base">
                {isRTL ? "تفعيل رسائل الطلب" : "Enable Order Messages"}
              </Label>
              <p className="text-sm text-muted-foreground">
                {isRTL
                  ? "يُستخدم في إشعارات الطلب التلقائية وواجهة الإرسال اليدوي."
                  : "Used by automatic order notifications and order quick-send actions."}
              </p>
            </div>
            <Switch
              checked={orderMessagesEnabled}
              onCheckedChange={setOrderMessagesEnabled}
              data-testid="switch-order-messages"
            />
          </div>

          <div className="space-y-2">
            <Label>{isRTL ? "رسالة التأكيد" : "Confirmation Message"}</Label>
            <Textarea
              value={confirmationTemplate}
              onChange={(e) => setConfirmationTemplate(e.target.value)}
              placeholder={isRTL ? "أدخل رسالة التأكيد..." : "Enter confirmation message..."}
              className="min-h-[110px] rounded-xl"
              disabled={!orderMessagesEnabled}
              data-testid="textarea-confirmation-message"
            />
            <p className="text-xs text-muted-foreground">
              {isRTL
                ? "يمكنك استخدام {{name}} و {{order_id}} و {{total_price}} و {{currency}} و {{payment_method}} و {{store_name}} و {{store_url}} و {{order_status_url}} و {{items_summary}}."
                : "You can use {{name}}, {{order_id}}, {{total_price}}, {{currency}}, {{payment_method}}, {{store_name}}, {{store_url}}, {{order_status_url}}, and {{items_summary}}."}
            </p>
          </div>

          <div className="space-y-2">
            <Label>{isRTL ? "رسالة الإلغاء" : "Cancellation Message"}</Label>
            <Textarea
              value={cancellationTemplate}
              onChange={(e) => setCancellationTemplate(e.target.value)}
              placeholder={isRTL ? "أدخل رسالة الإلغاء..." : "Enter cancellation message..."}
              className="min-h-[110px] rounded-xl"
              disabled={!orderMessagesEnabled}
              data-testid="textarea-cancellation-message"
            />
          </div>

          <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-4">
            <div>
              <Label className="text-sm font-semibold">
                {isRTL ? "جلسة التوجيه الأساسية" : "Primary Routing Session"}
              </Label>
              <p className="text-xs text-muted-foreground mt-1">
                {isRTL
                  ? "تُستخدم أولاً لإرسال رسائل الطلب. اتركها فارغة لاختيار تلقائي."
                  : "Tried first for order notifications. Leave unset for automatic selection."}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOrderPrimarySessionId(null)}
                className={cn(
                  "rounded-lg border p-3 text-left text-sm transition-all",
                  orderPrimarySessionId === null
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card hover:bg-muted",
                )}
              >
                {isRTL ? "اختيار تلقائي" : "Automatic"}
              </button>
              {unknownPrimarySessionId ? (
                <button
                  type="button"
                  onClick={() => setOrderPrimarySessionId(unknownPrimarySessionId)}
                  className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-left text-sm text-amber-800"
                >
                  {isRTL
                    ? `محفوظة وغير متاحة الآن: ${unknownPrimarySessionId}`
                    : `Saved but unavailable: ${unknownPrimarySessionId}`}
                </button>
              ) : null}
              {sessions.map((session) => (
                <button
                  key={`primary-${session.id}`}
                  type="button"
                  onClick={() => setOrderPrimarySessionId(session.id)}
                  className={cn(
                    "rounded-lg border p-3 text-left text-sm transition-all",
                    orderPrimarySessionId === session.id
                      ? "border-primary bg-primary/5"
                      : "border-border bg-card hover:bg-muted",
                  )}
                >
                  {renderSessionLabel(session)}
                </button>
              ))}
            </div>

            <div>
              <Label className="text-sm font-semibold">
                {isRTL ? "جلسات احتياطية" : "Fallback Sessions"}
              </Label>
              <p className="text-xs text-muted-foreground mt-1">
                {isRTL
                  ? "تُجرَّب بالترتيب المحفوظ إذا فشلت الجلسة الأساسية."
                  : "Tried in saved order when primary session send fails."}
              </p>
            </div>

            <div className="space-y-2">
              {sessions.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {isRTL ? "لا توجد جلسات متاحة." : "No sessions available."}
                </p>
              ) : (
                sessions.map((session) => {
                  const disabled = orderPrimarySessionId === session.id;
                  const checked = orderFallbackSessionIds.includes(session.id) && !disabled;
                  return (
                    <label
                      key={`fallback-${session.id}`}
                      className={cn(
                        "flex items-center justify-between rounded-lg border px-3 py-2",
                        disabled ? "opacity-60 bg-muted" : "bg-card",
                      )}
                    >
                      <span className="text-sm">{renderSessionLabel(session)}</span>
                      <Switch
                        checked={checked}
                        disabled={disabled}
                        onCheckedChange={(nextChecked) =>
                          toggleFallbackSession(session.id, nextChecked)
                        }
                      />
                    </label>
                  );
                })
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border border-border shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>{isRTL ? "رد الذكاء الاصطناعي" : "AI Auto-Reply"}</CardTitle>
              <CardDescription>
                {isRTL
                  ? "يرد تلقائياً على الرسائل الواردة من الجلسات المسموح بها وبنفس الجلسة الواردة."
                  : "Replies automatically to inbound WhatsApp messages using the same inbound session."}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-muted rounded-xl border border-border">
            <div className="space-y-1">
              <Label className="text-base">
                {isRTL ? "تفعيل الرد الآلي" : "Enable AI Auto-Reply"}
              </Label>
              <p className="text-sm text-muted-foreground">
                {isRTL
                  ? "يعمل فقط مع العملاء الذين حالتهم AI نشطة في شاشة المحادثات."
                  : "Only active for customers whose AI status is enabled in conversations."}
              </p>
            </div>
            <Switch checked={aiAutoReplyEnabled} onCheckedChange={setAiAutoReplyEnabled} />
          </div>

          <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-4">
            <div>
              <Label className="text-sm font-semibold">
                {isRTL ? "الجلسات المسموح بها" : "Allowed Inbound Sessions"}
              </Label>
              <p className="text-xs text-muted-foreground mt-1">
                {isRTL
                  ? "إذا تُركت فارغة: يسمح لجميع الجلسات."
                  : "If none selected, all sessions are allowed."}
              </p>
            </div>

            <div className="space-y-2">
              {sessions.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {isRTL ? "لا توجد جلسات متاحة." : "No sessions available."}
                </p>
              ) : (
                sessions.map((session) => {
                  const checked = aiAllowedSessionIds.includes(session.id);
                  return (
                    <label
                      key={`ai-allowed-${session.id}`}
                      className="flex items-center justify-between rounded-lg border bg-card px-3 py-2"
                    >
                      <span className="text-sm">{renderSessionLabel(session)}</span>
                      <Switch
                        checked={checked}
                        onCheckedChange={(nextChecked) =>
                          toggleAiAllowedSession(session.id, nextChecked)
                        }
                      />
                    </label>
                  );
                })
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label>{isRTL ? "رسالة احتياطية عند فشل الذكاء الاصطناعي" : "Failure Fallback Message"}</Label>
            <Textarea
              value={aiFailureFallbackMessage}
              onChange={(e) => setAiFailureFallbackMessage(e.target.value)}
              placeholder={
                isRTL
                  ? "الرسالة التي تُرسل عندما يفشل مزود الذكاء الاصطناعي"
                  : "Message sent to customer when AI provider fails"
              }
              className="min-h-[90px] rounded-xl"
              disabled={!aiAutoReplyEnabled}
            />
          </div>

          <div className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground flex items-center justify-between gap-3">
            <span>
              {isRTL
                ? "مفاتيح مزود الذكاء الاصطناعي ودليل المبيعات تُدار من صفحة AI."
                : "AI provider keys and playbook remain managed from the AI settings page."}
            </span>
            <Link href="/settings/ai" className="text-primary hover:underline">
              {isRTL ? "فتح إعدادات AI" : "Open AI Settings"}
            </Link>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border border-border shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-700">
              <Check className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>{isRTL ? "اختبار واتساب" : "WhatsApp Test"}</CardTitle>
              <CardDescription>
                {isRTL
                  ? "أرسل رسالة اختبار إلى رقم محدد للتأكد من الاتصال"
                  : "Send a test message to confirm WhatsApp connectivity"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>{isRTL ? "رقم الهاتف" : "Phone number"}</Label>
            <Input
              value={testPhoneNumber}
              onChange={(e) => setTestPhoneNumber(e.target.value)}
              placeholder={isRTL ? "مثال: 201001234567" : "Example: 201001234567"}
              className="rounded-xl"
              data-testid="input-whatsapp-test-number"
            />
            <p className="text-xs text-muted-foreground">
              {isRTL
                ? "أدخل الرقم مع كود الدولة بدون رموز خاصة."
                : "Enter the number with country code, digits only."}
            </p>
          </div>
          <div className="flex justify-end">
            <Button
              onClick={handleSendTestMessage}
              className="rounded-xl"
              disabled={isSendingTestMessage}
              data-testid="button-send-whatsapp-test"
            >
              {isSendingTestMessage
                ? isRTL
                  ? "جاري الإرسال..."
                  : "Sending..."
                : isRTL
                  ? "إرسال اختبار"
                  : "Send Test"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={isSavingConfig}
          className="rounded-xl px-8"
          data-testid="button-save-whatsapp-settings"
        >
          {isSavingConfig ? (
            <div className="h-4 w-4 border-2 border-white/60 border-t-white rounded-full animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {isRTL ? "حفظ التغييرات" : "Save Changes"}
        </Button>
      </div>
    </SettingsShell>
  );
}
