import { useCallback, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { SettingsShell } from "./SettingsShell";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Shield, Radio, RefreshCcw, KeyRound, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";

const connectorHealthSchema = z.object({
  connectors: z.array(
    z.object({
      provider: z.enum(["shopify", "meta", "whatsapp"]),
      status: z.enum(["connected", "disconnected", "error"]),
      lastSyncAt: z.string().nullable().optional(),
      lastError: z.string().nullable().optional(),
      updatedAt: z.string().nullable().optional(),
    }),
  ),
});

const connectorCredentialsSchema = z.object({
  provider: z.enum(["shopify", "meta", "whatsapp"]),
  credentials: z.record(z.string(), z.string()),
});
const shopifySyncStatusSchema = z.object({
  status: z.string(),
  progress: z
    .object({
      products: z.number().optional(),
      variants: z.number().optional(),
      inventory: z.number().optional(),
      customers: z.number().optional(),
      orders: z.number().optional(),
    })
    .nullable()
    .optional(),
  lastSyncAt: z.string().nullable().optional(),
  lastError: z.string().nullable().optional(),
  entityCounts: z
    .object({
      products: z.number(),
      variants: z.number(),
      inventory: z.number(),
      customers: z.number(),
      orders: z.number(),
    })
    .optional(),
  jobId: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
});
const shopifyWebhookLogsSchema = z.object({
  total: z.number(),
  logs: z.array(
    z.object({
      eventType: z.string(),
      status: z.string(),
      createdAt: z.string().nullable().optional(),
      processedAt: z.string().nullable().optional(),
    }),
  ),
  topicHealth: z
    .record(
      z.object({
        lastReceivedAt: z.string().nullable().optional(),
        lastStatus: z.string(),
      }),
    )
    .optional(),
});
const shopifyManualPullSchema = z.object({
  mode: z.enum(["many", "all"]),
  requested: z.union([z.number(), z.literal("all")]),
  availableProducts: z.number().nullable().optional(),
  processedProducts: z.number(),
  processedVariants: z.number(),
  processedInventoryRecords: z.number(),
  usedFallbackEmbedding: z.boolean(),
  preview: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      status: z.string().nullable().optional(),
      variants: z.number(),
      inventory: z.number(),
      updatedAt: z.string().nullable().optional(),
    }),
  ),
});

const tokenValidationSchema = z.object({
  valid: z.boolean(),
  isTokenValid: z.boolean(),
  grantedScopes: z.array(z.string()),
  missingScopes: z.array(z.string()),
  appId: z.string().nullable(),
  type: z.string().nullable(),
  userId: z.string().nullable(),
  expiresAt: z.string().nullable(),
  dataAccessExpiresAt: z.string().nullable(),
});

type ConnectorProvider = "shopify" | "meta" | "whatsapp";
type MetaSection = "ads" | "instagram" | "messenger";
type ValidationState = {
  status: "idle" | "checking" | "valid" | "invalid" | "unavailable";
  message: string;
  missingScopes: string[];
  grantedScopes: string[];
};
type TokenValidationResult = "valid" | "invalid" | "unavailable";

const defaultOrderMessagesConfig = {
  enabled: false,
  confirmationTemplate:
    "Hi {{name}}, your order {{order_id}} from {{store_name}} is confirmed.\nTotal: {{total_price}} {{currency}}\nTrack order: {{order_status_url}}\nStore: {{store_url}}",
  cancellationTemplate:
    "Hi {{name}}, your order has been cancelled. Let us know if you need help.",
  routing: {
    primarySessionId: null as string | null,
    fallbackSessionIds: [] as string[],
  },
};

const normalizeOrderMessagesConfig = (value: unknown) => {
  const source =
    value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const routingSource =
    source.routing && typeof source.routing === "object"
      ? (source.routing as Record<string, unknown>)
      : {};

  return {
    enabled:
      typeof source.enabled === "boolean"
        ? source.enabled
        : defaultOrderMessagesConfig.enabled,
    confirmationTemplate:
      typeof source.confirmationTemplate === "string"
        ? source.confirmationTemplate
        : defaultOrderMessagesConfig.confirmationTemplate,
    cancellationTemplate:
      typeof source.cancellationTemplate === "string"
        ? source.cancellationTemplate
        : defaultOrderMessagesConfig.cancellationTemplate,
    routing: {
      primarySessionId:
        routingSource.primarySessionId === null
          ? null
          : typeof routingSource.primarySessionId === "string"
            ? routingSource.primarySessionId
            : defaultOrderMessagesConfig.routing.primarySessionId,
      fallbackSessionIds: Array.isArray(routingSource.fallbackSessionIds)
        ? routingSource.fallbackSessionIds.filter(
            (entry): entry is string => typeof entry === "string" && entry.trim().length > 0,
          )
        : defaultOrderMessagesConfig.routing.fallbackSessionIds,
    },
  };
};

const statusMeta: Record<
  "connected" | "disconnected" | "error",
  { badge: string; className: string }
> = {
  connected: {
    badge: "Connected",
    className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  },
  disconnected: {
    badge: "Disconnected",
    className: "bg-slate-100 text-slate-700 border border-slate-200",
  },
  error: {
    badge: "Error",
    className: "bg-rose-50 text-rose-700 border border-rose-200",
  },
};

const requiredScopesBySection: Record<MetaSection, string[]> = {
  ads: ["ads_read", "ads_management", "business_management"],
  instagram: ["instagram_basic", "pages_show_list"],
  messenger: ["pages_messaging", "pages_manage_metadata"],
};

const isMetaValidationServiceUnavailable = (status: number | null, message: string): boolean => {
  const text = message.toLowerCase();
  if (status === 503) return true;
  if (text.includes("temporarily unavailable")) return true;
  if (text.includes("service temporarily unavailable")) return true;
  if (text.includes("try again later")) return true;
  return false;
};

const initialValidationState: ValidationState = {
  status: "idle",
  message: "",
  missingScopes: [],
  grantedScopes: [],
};

export default function SettingsChannelsPage() {
  const { isRTL } = useLanguage();
  const { toast } = useToast();

  const [isLoadingHealth, setIsLoadingHealth] = useState(false);
  const [isLoadingCredentials, setIsLoadingCredentials] = useState(false);
  const [isSavingMetaCore, setIsSavingMetaCore] = useState(false);
  const [isSavingAds, setIsSavingAds] = useState(false);
  const [isSavingInstagram, setIsSavingInstagram] = useState(false);
  const [isSavingMessenger, setIsSavingMessenger] = useState(false);
  const [isShopifyConnecting, setIsShopifyConnecting] = useState(false);
  const [isSavingShopifyAppCredentials, setIsSavingShopifyAppCredentials] = useState(false);
  const [isUpdatingOrderMessagesEnabled, setIsUpdatingOrderMessagesEnabled] = useState(false);
  const [isSavingShopifyWebhookSecret, setIsSavingShopifyWebhookSecret] = useState(false);
  const [isShopifySyncing, setIsShopifySyncing] = useState(false);
  const [isShopifyRetrying, setIsShopifyRetrying] = useState(false);
  const [isManualPullMany, setIsManualPullMany] = useState(false);
  const [isManualPullAll, setIsManualPullAll] = useState(false);

  const [metaAppId, setMetaAppId] = useState("");
  const [metaAppSecret, setMetaAppSecret] = useState("");
  const [metaApiVersion, setMetaApiVersion] = useState("v22.0");
  const [metaWebhookStore, setMetaWebhookStore] = useState("store_default");
  const [metaWebhookToken, setMetaWebhookToken] = useState("");

  const [adsAccessToken, setAdsAccessToken] = useState("");
  const [adsAdAccountId, setAdsAdAccountId] = useState("");
  const [adsBusinessId, setAdsBusinessId] = useState("");
  const [adsPixelId, setAdsPixelId] = useState("");

  const [instagramAccessToken, setInstagramAccessToken] = useState("");
  const [instagramBusinessAccountId, setInstagramBusinessAccountId] = useState("");

  const [messengerAccessToken, setMessengerAccessToken] = useState("");
  const [messengerPageId, setMessengerPageId] = useState("");

  const [shopifyAppClientId, setShopifyAppClientId] = useState("");
  const [shopifyAppClientSecret, setShopifyAppClientSecret] = useState("");
  const [orderMessagesEnabled, setOrderMessagesEnabledState] = useState<boolean | null>(null);
  const [shopifyShopDomain, setShopifyShopDomain] = useState("");
  const [shopifyWebhookSecret, setShopifyWebhookSecret] = useState("");
  const [manualProductLimit, setManualProductLimit] = useState("100");
  const [shopifySyncStatus, setShopifySyncStatus] = useState<z.infer<typeof shopifySyncStatusSchema> | null>(null);
  const [shopifyWebhookLogs, setShopifyWebhookLogs] = useState<z.infer<typeof shopifyWebhookLogsSchema>["logs"]>([]);
  const [shopifyManualPullResult, setShopifyManualPullResult] =
    useState<z.infer<typeof shopifyManualPullSchema> | null>(null);

  const [healthByProvider, setHealthByProvider] = useState<
    Partial<Record<ConnectorProvider, { status: "connected" | "disconnected" | "error"; lastError?: string | null }>>
  >({});

  const [validationBySection, setValidationBySection] = useState<Record<MetaSection, ValidationState>>({
    ads: initialValidationState,
    instagram: initialValidationState,
    messenger: initialValidationState,
  });

  const setSectionValidation = useCallback(
    (section: MetaSection, next: ValidationState) => {
      setValidationBySection((prev) => ({
        ...prev,
        [section]: next,
      }));
    },
    [],
  );

  const loadHealth = useCallback(async () => {
    setIsLoadingHealth(true);
    try {
      const response = await fetch("/api/connectors/health", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to load connector health");
      }
      const payload = connectorHealthSchema.parse(await response.json());
      const byProvider: Partial<
        Record<ConnectorProvider, { status: "connected" | "disconnected" | "error"; lastError?: string | null }>
      > = {};

      payload.connectors.forEach((connector) => {
        byProvider[connector.provider] = {
          status: connector.status,
          lastError: connector.lastError ?? null,
        };
      });

      setHealthByProvider(byProvider);
    } catch {
      toast({
        title: isRTL ? "تعذر التحميل" : "Failed",
        description: isRTL
          ? "تعذر تحميل حالة القنوات."
          : "Unable to load channel integration status.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingHealth(false);
    }
  }, [isRTL, toast]);

  const loadProviderCredentials = useCallback(async (provider: ConnectorProvider) => {
    const response = await fetch(`/api/connectors/${provider}/credentials`, {
      credentials: "include",
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload?.message || `Unable to load ${provider} credentials`);
    }

    return connectorCredentialsSchema.parse(await response.json()).credentials;
  }, []);

  const loadCredentials = useCallback(async () => {
    setIsLoadingCredentials(true);
    try {
      const [metaCredentials, shopifyCredentials] = await Promise.all([
        loadProviderCredentials("meta"),
        loadProviderCredentials("shopify"),
      ]);

      setMetaAppId(metaCredentials.appId ?? "");
      setMetaAppSecret(metaCredentials.appSecret ?? "");
      setMetaApiVersion(metaCredentials.apiVersion ?? "v22.0");
      setMetaWebhookStore(metaCredentials.webhookStore ?? "store_default");
      setMetaWebhookToken(metaCredentials.webhookVerifyToken ?? "");
      setAdsAccessToken(metaCredentials.accessToken ?? "");
      setAdsAdAccountId(metaCredentials.adAccountId ?? "");
      setAdsBusinessId(metaCredentials.businessId ?? "");
      setAdsPixelId(metaCredentials.pixelId ?? "");
      setInstagramAccessToken(metaCredentials.instagramAccessToken ?? "");
      setInstagramBusinessAccountId(metaCredentials.instagramBusinessAccountId ?? "");
      setMessengerAccessToken(metaCredentials.messengerAccessToken ?? "");
      setMessengerPageId(metaCredentials.messengerPageId ?? "");

      setShopifyAppClientId(shopifyCredentials.appClientId ?? shopifyCredentials.apiKey ?? "");
      setShopifyAppClientSecret(shopifyCredentials.appClientSecret ?? shopifyCredentials.apiSecret ?? "");
      setShopifyShopDomain(shopifyCredentials.shopDomain ?? "");
      setShopifyWebhookSecret(shopifyCredentials.webhookSecret ?? "");
    } catch {
      // No credentials yet is acceptable; only show a toast when backend fails unexpectedly.
    } finally {
      setIsLoadingCredentials(false);
    }
  }, [loadProviderCredentials]);

  const loadOrderMessagesEnabled = useCallback(async () => {
    try {
      const response = await fetch("/api/settings", {
        credentials: "include",
      });
      if (!response.ok) return;

      const payload = (await response.json()) as {
        whatsappConfig?: { orderMessages?: unknown } | null;
      };
      const currentConfig = normalizeOrderMessagesConfig(
        payload?.whatsappConfig?.orderMessages,
      );
      setOrderMessagesEnabledState(currentConfig.enabled);
    } catch {
      setOrderMessagesEnabledState(null);
    }
  }, []);

  const loadShopifySyncStatus = useCallback(async () => {
    try {
      const response = await fetch("/api/connectors/shopify/sync-status", {
        credentials: "include",
      });
      if (!response.ok) return;
      const payload = shopifySyncStatusSchema.parse(await response.json());
      setShopifySyncStatus(payload);
    } catch {
      setShopifySyncStatus(null);
    }
  }, []);

  const loadShopifyWebhookLogs = useCallback(async () => {
    try {
      const response = await fetch("/api/connectors/shopify/webhook-logs?limit=20", {
        credentials: "include",
      });
      if (!response.ok) return;
      const payload = shopifyWebhookLogsSchema.parse(await response.json());
      setShopifyWebhookLogs(payload.logs);
    } catch {
      setShopifyWebhookLogs([]);
    }
  }, []);

  useEffect(() => {
    loadHealth();
    loadCredentials();
    loadOrderMessagesEnabled();
    loadShopifySyncStatus();
    loadShopifyWebhookLogs();
  }, [
    loadHealth,
    loadCredentials,
    loadOrderMessagesEnabled,
    loadShopifySyncStatus,
    loadShopifyWebhookLogs,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const status = params.get("shopify_oauth");
    if (!status) return;

    const message = params.get("message");
    const shop = params.get("shop");

    toast({
      title:
        status === "success"
          ? isRTL
            ? "تم ربط Shopify"
            : "Shopify Connected"
          : isRTL
            ? "فشل الربط"
            : "Connection Failed",
      description:
        message ??
        (status === "success"
          ? isRTL
            ? `تم ربط ${shop ?? "المتجر"} بنجاح.`
            : `Connected ${shop ?? "store"} successfully.`
          : isRTL
            ? "تعذر إكمال عملية ربط Shopify."
            : "Unable to complete Shopify connection."),
      variant: status === "success" ? "default" : "destructive",
    });

    params.delete("shopify_oauth");
    params.delete("message");
    params.delete("shop");
    const nextQuery = params.toString();
    const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ""}`;
    window.history.replaceState({}, "", nextUrl);

    void loadHealth();
    void loadCredentials();
    void loadOrderMessagesEnabled();
    void loadShopifySyncStatus();
    void loadShopifyWebhookLogs();
  }, [
    isRTL,
    loadCredentials,
    loadHealth,
    loadOrderMessagesEnabled,
    loadShopifySyncStatus,
    loadShopifyWebhookLogs,
    toast,
  ]);

  useEffect(() => {
    const syncStatus = (shopifySyncStatus?.status ?? "").toLowerCase();
    const isActiveSync =
      syncStatus === "pending" || syncStatus === "running" || syncStatus === "retry_scheduled";
    if (!isActiveSync) return;

    const interval = window.setInterval(() => {
      void loadShopifySyncStatus();
      void loadShopifyWebhookLogs();
    }, 5000);

    return () => {
      window.clearInterval(interval);
    };
  }, [shopifySyncStatus?.status, loadShopifySyncStatus, loadShopifyWebhookLogs]);

  const metaStatus = healthByProvider.meta?.status ?? "disconnected";
  const shopifyStatus = healthByProvider.shopify?.status ?? "disconnected";

  const metaStatusLabel = useMemo(() => {
    if (isRTL) {
      if (metaStatus === "connected") return "متصل";
      if (metaStatus === "error") return "خطأ";
      return "غير متصل";
    }
    return statusMeta[metaStatus].badge;
  }, [isRTL, metaStatus]);

  const shopifyStatusLabel = useMemo(() => {
    if (isRTL) {
      if (shopifyStatus === "connected") return "متصل";
      if (shopifyStatus === "error") return "خطأ";
      return "غير متصل";
    }
    return statusMeta[shopifyStatus].badge;
  }, [isRTL, shopifyStatus]);

  const shopifyWebhookUrl = useMemo(() => {
    return typeof window === "undefined"
      ? "/api/webhooks/shopify"
      : `${window.location.origin}/api/webhooks/shopify`;
  }, []);

  const metaWebhookBaseUrl = useMemo(() => {
    return typeof window === "undefined"
      ? "/api/webhooks/meta"
      : `${window.location.origin}/api/webhooks/meta`;
  }, []);

  const instagramWebhookUrl = useMemo(() => {
    const store = metaWebhookStore.trim() || "store_default";
    const token = metaWebhookToken.trim() || "your_verify_token";
    const params = new URLSearchParams();
    params.set("channel", "instagram");
    params.set("store", store);
    params.set("token", token);
    return `${metaWebhookBaseUrl}?${params.toString()}`;
  }, [metaWebhookBaseUrl, metaWebhookStore, metaWebhookToken]);

  const messengerWebhookUrl = useMemo(() => {
    const store = metaWebhookStore.trim() || "store_default";
    const token = metaWebhookToken.trim() || "your_verify_token";
    const params = new URLSearchParams();
    params.set("channel", "messenger");
    params.set("store", store);
    params.set("token", token);
    return `${metaWebhookBaseUrl}?${params.toString()}`;
  }, [metaWebhookBaseUrl, metaWebhookStore, metaWebhookToken]);

  const shopifyWebhookTopics = useMemo(
    () => [
      "orders/create",
      "orders/updated",
      "orders/paid",
      "orders/cancelled",
      "products/create",
      "products/update",
      "products/delete",
      "variants/create",
      "variants/update",
      "variants/delete",
      "inventory_levels/update",
      "customers/create",
      "customers/update",
      "customers/delete",
    ],
    [],
  );

  const webhookTopicHealthRows = useMemo(() => {
    const byTopic = new Map<string, { status: string; createdAt: string | null }>();
    for (const log of shopifyWebhookLogs) {
      if (!byTopic.has(log.eventType)) {
        byTopic.set(log.eventType, {
          status: log.status,
          createdAt: log.createdAt ?? null,
        });
      }
    }
    return Array.from(byTopic.entries()).slice(0, 8);
  }, [shopifyWebhookLogs]);

  const shopifyConnectionSteps = useMemo(
    () =>
      isRTL
        ? [
            "من Dev Dashboard: أنشئ التطبيق، وحدد الصلاحيات المطلوبة، وأضف رابط callback.",
            "في منصتنا: أدخل SHOPIFY_APP_CLIENT_ID و SHOPIFY_APP_CLIENT_SECRET لهذا الـ Workspace.",
            "ثم أدخل Shop Domain بصيغة your-store.myshopify.com.",
            "اضغط Connect Shopify ثم وافق على شاشة Shopify.",
            "سيتم حفظ الربط تلقائيًا لهذا الـ Workspace وتشغيل أول مزامنة.",
            "أضف Webhooks من إعدادات التطبيق على رابط webhook الموضح أدناه.",
          ]
        : [
            "In Dev Dashboard: create the app, set required scopes, and configure callback URL.",
            "In this platform: enter SHOPIFY_APP_CLIENT_ID and SHOPIFY_APP_CLIENT_SECRET for this workspace.",
            "Then enter your shop domain as your-store.myshopify.com.",
            "Click Connect Shopify and approve access on Shopify.",
            "Connection is saved automatically for this workspace and initial sync is queued.",
            "Create Shopify webhooks in your app settings using the webhook URL below.",
          ],
    [isRTL],
  );

  const handleCopyShopifyWebhookUrl = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shopifyWebhookUrl);
      toast({
        title: isRTL ? "تم النسخ" : "Copied",
        description: isRTL ? "تم نسخ رابط Webhook." : "Webhook URL copied.",
      });
    } catch {
      toast({
        title: isRTL ? "تعذر النسخ" : "Failed",
        description: isRTL ? "تعذر نسخ رابط Webhook." : "Unable to copy webhook URL.",
        variant: "destructive",
      });
    }
  }, [isRTL, shopifyWebhookUrl, toast]);

  const handleCopyInstagramWebhookUrl = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(instagramWebhookUrl);
      toast({
        title: isRTL ? "تم النسخ" : "Copied",
        description: isRTL ? "تم نسخ رابط Instagram Webhook." : "Instagram webhook URL copied.",
      });
    } catch {
      toast({
        title: isRTL ? "تعذر النسخ" : "Failed",
        description: isRTL ? "تعذر نسخ رابط Instagram Webhook." : "Unable to copy Instagram webhook URL.",
        variant: "destructive",
      });
    }
  }, [instagramWebhookUrl, isRTL, toast]);

  const handleCopyMessengerWebhookUrl = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(messengerWebhookUrl);
      toast({
        title: isRTL ? "تم النسخ" : "Copied",
        description: isRTL ? "تم نسخ رابط Messenger Webhook." : "Messenger webhook URL copied.",
      });
    } catch {
      toast({
        title: isRTL ? "تعذر النسخ" : "Failed",
        description: isRTL ? "تعذر نسخ رابط Messenger Webhook." : "Unable to copy Messenger webhook URL.",
        variant: "destructive",
      });
    }
  }, [isRTL, messengerWebhookUrl, toast]);

  const upsertProviderConnection = async (provider: ConnectorProvider) => {
    const response = await fetch(`/api/connectors/${provider}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({}),
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload?.message || `Unable to connect ${provider}`);
    }
  };

  const saveProviderCredentials = async (
    provider: ConnectorProvider,
    credentials: Record<string, string>,
  ) => {
    const response = await fetch(`/api/connectors/${provider}/credentials`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload?.message || `Unable to save ${provider} credentials`);
    }
  };

  const getTokenForSection = (section: MetaSection) => {
    if (section === "ads") return adsAccessToken;
    if (section === "instagram") return instagramAccessToken;
    return messengerAccessToken;
  };

  const validateSectionToken = useCallback(
    async (section: MetaSection) => {
      if (!metaAppId.trim() || !metaAppSecret.trim()) {
        setSectionValidation(section, {
          status: "invalid",
          message: isRTL
            ? "أدخل App ID و App Secret أولاً."
            : "App ID and App Secret are required first.",
          missingScopes: [],
          grantedScopes: [],
        });
        return "invalid" as TokenValidationResult;
      }

      const token = getTokenForSection(section).trim();
      if (!token) {
        setSectionValidation(section, {
          status: "invalid",
          message: isRTL ? "أدخل Access Token أولاً." : "Access token is required.",
          missingScopes: [],
          grantedScopes: [],
        });
        return "invalid" as TokenValidationResult;
      }

      setSectionValidation(section, {
        status: "checking",
        message: isRTL ? "جاري فحص التوكن..." : "Validating token...",
        missingScopes: [],
        grantedScopes: [],
      });

      try {
        const response = await fetch("/api/connectors/meta/validate-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            appId: metaAppId.trim(),
            appSecret: metaAppSecret.trim(),
            accessToken: token,
            apiVersion: metaApiVersion.trim() || "v22.0",
            requiredScopes: requiredScopesBySection[section],
          }),
        });

        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          const message = payload?.message || "Token validation failed";
          if (isMetaValidationServiceUnavailable(response.status, String(message))) {
            setSectionValidation(section, {
              status: "unavailable",
              message:
                section === "instagram"
                  ? isRTL
                    ? "خدمة Meta غير متاحة مؤقتًا. يمكنك حفظ Instagram الآن وإعادة الاختبار لاحقًا."
                    : "Meta service is temporarily unavailable. You can save Instagram now and test again later."
                  : isRTL
                    ? "خدمة Meta غير متاحة مؤقتًا. حاول مرة أخرى بعد قليل."
                    : "Meta service is temporarily unavailable. Please retry in a moment.",
              missingScopes: [],
              grantedScopes: [],
            });
            return "unavailable" as TokenValidationResult;
          }
          throw new Error(message);
        }

        const parsed = tokenValidationSchema.parse(payload);
        if (!parsed.valid) {
          setSectionValidation(section, {
            status: "invalid",
            message: parsed.isTokenValid
              ? isRTL
                ? "التوكن صالح لكن ينقصه بعض الصلاحيات."
                : "Token is valid but missing required scopes."
              : isRTL
                ? "التوكن غير صالح."
                : "Token is invalid.",
            missingScopes: parsed.missingScopes,
            grantedScopes: parsed.grantedScopes,
          });
          return "invalid" as TokenValidationResult;
        }

        setSectionValidation(section, {
          status: "valid",
          message: isRTL ? "التوكن صالح والصلاحيات مكتملة." : "Token is valid and permissions are sufficient.",
          missingScopes: [],
          grantedScopes: parsed.grantedScopes,
        });
        return "valid" as TokenValidationResult;
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : isRTL
              ? "تعذر التحقق من التوكن."
              : "Unable to validate token.";
        if (isMetaValidationServiceUnavailable(null, message)) {
          setSectionValidation(section, {
            status: "unavailable",
            message:
              section === "instagram"
                ? isRTL
                  ? "خدمة Meta غير متاحة مؤقتًا. يمكنك حفظ Instagram الآن وإعادة الاختبار لاحقًا."
                  : "Meta service is temporarily unavailable. You can save Instagram now and test again later."
                : isRTL
                  ? "خدمة Meta غير متاحة مؤقتًا. حاول مرة أخرى بعد قليل."
                  : "Meta service is temporarily unavailable. Please retry in a moment.",
            missingScopes: [],
            grantedScopes: [],
          });
          return "unavailable" as TokenValidationResult;
        }
        setSectionValidation(section, {
          status: "invalid",
          message,
          missingScopes: [],
          grantedScopes: [],
        });
        return "invalid" as TokenValidationResult;
      }
    },
    [isRTL, metaApiVersion, metaAppId, metaAppSecret, adsAccessToken, instagramAccessToken, messengerAccessToken, setSectionValidation],
  );

  const persistMetaCredentials = async () => {
    const normalizedAdAccount = adsAdAccountId.trim().startsWith("act_")
      ? adsAdAccountId.trim()
      : adsAdAccountId.trim()
        ? `act_${adsAdAccountId.trim()}`
        : "";

    await upsertProviderConnection("meta");
    await saveProviderCredentials("meta", {
      appId: metaAppId.trim(),
      appSecret: metaAppSecret.trim(),
      apiVersion: metaApiVersion.trim() || "v22.0",
      webhookStore: metaWebhookStore.trim(),
      webhookVerifyToken: metaWebhookToken.trim(),
      accessToken: adsAccessToken.trim(),
      adAccountId: normalizedAdAccount,
      businessId: adsBusinessId.trim(),
      pixelId: adsPixelId.trim(),
      instagramAccessToken: instagramAccessToken.trim(),
      instagramBusinessAccountId: instagramBusinessAccountId.trim(),
      messengerAccessToken: messengerAccessToken.trim(),
      messengerPageId: messengerPageId.trim(),
    });

    await loadHealth();
  };

  const handleSaveAds = async () => {
    if (!adsAccessToken.trim() || !adsAdAccountId.trim()) {
      toast({
        title: isRTL ? "بيانات ناقصة" : "Missing data",
        description: isRTL
          ? "أدخل Access Token و Ad Account ID قبل الحفظ."
          : "Provide Access Token and Ad Account ID before saving.",
        variant: "destructive",
      });
      return;
    }

    setIsSavingAds(true);
    try {
      const validationResult = await validateSectionToken("ads");
      if (validationResult !== "valid") return;

      await persistMetaCredentials();
      toast({
        title: isRTL ? "تم الحفظ" : "Saved",
        description: isRTL
          ? "تم حفظ إعدادات Meta Ads بنجاح."
          : "Meta Ads settings saved successfully.",
      });
    } catch (error) {
      toast({
        title: isRTL ? "تعذر الحفظ" : "Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "فشل حفظ إعدادات Meta Ads."
              : "Failed to save Meta Ads settings.",
        variant: "destructive",
      });
    } finally {
      setIsSavingAds(false);
    }
  };

  const handleSaveMetaCore = async () => {
    if (!metaAppId.trim() || !metaAppSecret.trim()) {
      toast({
        title: isRTL ? "بيانات ناقصة" : "Missing data",
        description: isRTL
          ? "أدخل Meta App ID و Meta App Secret قبل الحفظ."
          : "Provide Meta App ID and Meta App Secret before saving.",
        variant: "destructive",
      });
      return;
    }

    setIsSavingMetaCore(true);
    try {
      await persistMetaCredentials();
      toast({
        title: isRTL ? "تم الحفظ" : "Saved",
        description: isRTL
          ? "تم حفظ إعدادات Meta Core بنجاح."
          : "Meta Core settings saved successfully.",
      });
    } catch (error) {
      toast({
        title: isRTL ? "تعذر الحفظ" : "Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "فشل حفظ إعدادات Meta Core."
              : "Failed to save Meta Core settings.",
        variant: "destructive",
      });
    } finally {
      setIsSavingMetaCore(false);
    }
  };

  const handleSaveInstagram = async () => {
    if (!instagramAccessToken.trim()) {
      toast({
        title: isRTL ? "بيانات ناقصة" : "Missing data",
        description: isRTL ? "أدخل Instagram token قبل الحفظ." : "Provide Instagram token before saving.",
        variant: "destructive",
      });
      return;
    }

    setIsSavingInstagram(true);
    try {
      const validationResult =
        validationBySection.instagram.status === "unavailable"
          ? ("unavailable" as TokenValidationResult)
          : await validateSectionToken("instagram");
      if (validationResult === "invalid") return;

      await persistMetaCredentials();
      toast({
        title: isRTL ? "تم الحفظ" : "Saved",
        description:
          validationResult === "unavailable"
            ? isRTL
              ? "تم حفظ إعدادات Instagram، لكن التحقق من التوكن متعذر مؤقتًا. أعد الاختبار لاحقًا."
              : "Instagram settings were saved, but token validation is temporarily unavailable. Test again later."
            : isRTL
              ? "تم حفظ إعدادات Instagram بنجاح."
              : "Instagram settings saved successfully.",
      });
    } catch (error) {
      toast({
        title: isRTL ? "تعذر الحفظ" : "Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "فشل حفظ إعدادات Instagram."
              : "Failed to save Instagram settings.",
        variant: "destructive",
      });
    } finally {
      setIsSavingInstagram(false);
    }
  };

  const handleSaveMessenger = async () => {
    if (!messengerAccessToken.trim()) {
      toast({
        title: isRTL ? "بيانات ناقصة" : "Missing data",
        description: isRTL ? "أدخل Messenger token قبل الحفظ." : "Provide Messenger token before saving.",
        variant: "destructive",
      });
      return;
    }

    setIsSavingMessenger(true);
    try {
      const validationResult = await validateSectionToken("messenger");
      if (validationResult !== "valid") return;

      await persistMetaCredentials();
      toast({
        title: isRTL ? "تم الحفظ" : "Saved",
        description: isRTL
          ? "تم حفظ إعدادات Messenger بنجاح."
          : "Messenger settings saved successfully.",
      });
    } catch (error) {
      toast({
        title: isRTL ? "تعذر الحفظ" : "Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "فشل حفظ إعدادات Messenger."
              : "Failed to save Messenger settings.",
        variant: "destructive",
      });
    } finally {
      setIsSavingMessenger(false);
    }
  };

  const saveShopifyAppCredentials = async () => {
    const appClientId = shopifyAppClientId.trim();
    const appClientSecret = shopifyAppClientSecret.trim();
    if (!appClientId || !appClientSecret) {
      toast({
        title: isRTL ? "بيانات ناقصة" : "Missing data",
        description: isRTL
          ? "أدخل SHOPIFY_APP_CLIENT_ID و SHOPIFY_APP_CLIENT_SECRET أولاً."
          : "Provide SHOPIFY_APP_CLIENT_ID and SHOPIFY_APP_CLIENT_SECRET first.",
        variant: "destructive",
      });
      return;
    }

    setIsSavingShopifyAppCredentials(true);
    try {
      const response = await fetch("/api/connectors/shopify/app-credentials", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appClientId,
          appClientSecret,
        }),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(
          payload?.message ||
            (isRTL
              ? "تعذر حفظ Shopify App Credentials."
              : "Unable to save Shopify app credentials."),
        );
      }

      toast({
        title: isRTL ? "تم الحفظ" : "Saved",
        description: isRTL
          ? "تم حفظ Shopify App Credentials لهذا الـ Workspace."
          : "Shopify app credentials saved for this workspace.",
      });
      await loadCredentials();
      await loadHealth();
    } catch (error) {
      toast({
        title: isRTL ? "تعذر الحفظ" : "Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "فشل حفظ Shopify App Credentials."
              : "Failed to save Shopify app credentials.",
        variant: "destructive",
      });
    } finally {
      setIsSavingShopifyAppCredentials(false);
    }
  };

  const setOrderMessagesEnabled = async (nextEnabled: boolean) => {
    setIsUpdatingOrderMessagesEnabled(true);
    try {
      const currentResponse = await fetch("/api/settings", {
        credentials: "include",
      });
      if (!currentResponse.ok) {
        const payload = await currentResponse.json().catch(() => ({}));
        throw new Error(
          payload?.message ||
            (isRTL ? "تعذر تحميل إعدادات واتساب الحالية." : "Unable to read current WhatsApp settings."),
        );
      }

      const currentPayload = (await currentResponse.json()) as {
        whatsappConfig?: { orderMessages?: unknown } | null;
      };
      const currentOrderMessages = normalizeOrderMessagesConfig(
        currentPayload?.whatsappConfig?.orderMessages,
      );

      const response = await fetch("/api/settings", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          whatsappConfig: {
            orderMessages: {
              ...currentOrderMessages,
              enabled: nextEnabled,
            },
          },
        }),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(
          payload?.message ||
            (isRTL
              ? "تعذر تحديث تفعيل رسائل طلبات واتساب."
              : "Unable to update WhatsApp order messages status."),
        );
      }

      setOrderMessagesEnabledState(nextEnabled);
      toast({
        title: isRTL ? "تم الحفظ" : "Saved",
        description: nextEnabled
          ? isRTL
            ? "تم تفعيل رسائل طلبات واتساب."
            : "WhatsApp order messages enabled."
          : isRTL
            ? "تم تعطيل رسائل طلبات واتساب."
            : "WhatsApp order messages disabled.",
      });
    } catch (error) {
      toast({
        title: isRTL ? "تعذر الحفظ" : "Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "فشل تحديث تفعيل رسائل الطلب."
              : "Failed to update order message status.",
        variant: "destructive",
      });
    } finally {
      setIsUpdatingOrderMessagesEnabled(false);
    }
  };

  const connectShopifyWithOauth = async () => {
    if (!shopifyShopDomain.trim()) {
      toast({
        title: isRTL ? "بيانات ناقصة" : "Missing data",
        description: isRTL
          ? "أدخل Shop Domain أولاً."
          : "Provide your Shopify shop domain first.",
        variant: "destructive",
      });
      return;
    }

    setIsShopifyConnecting(true);
    try {
      const response = await fetch("/api/connectors/shopify/oauth/start", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopDomain: shopifyShopDomain.trim() }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok || typeof payload?.authorizeUrl !== "string") {
        throw new Error(
          payload?.message ||
            (isRTL
              ? "تعذر بدء ربط Shopify."
              : "Unable to start Shopify connection."),
        );
      }

      window.location.href = payload.authorizeUrl;
    } catch (error) {
      toast({
        title: isRTL ? "تعذر الربط" : "Connection Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "حدث خطأ أثناء بدء ربط Shopify."
              : "Failed to start Shopify connection.",
        variant: "destructive",
      });
      setIsShopifyConnecting(false);
    }
  };

  const saveShopifyWebhookSecret = async () => {
    if (!shopifyWebhookSecret.trim()) {
      toast({
        title: isRTL ? "بيانات ناقصة" : "Missing data",
        description: isRTL
          ? "أدخل Shopify Webhook Secret أولاً."
          : "Provide the Shopify webhook secret first.",
        variant: "destructive",
      });
      return;
    }

    setIsSavingShopifyWebhookSecret(true);
    try {
      const response = await fetch("/api/connectors/shopify/webhook-secret", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          webhookSecret: shopifyWebhookSecret.trim(),
        }),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(
          payload?.message ||
            (isRTL
              ? "تعذر حفظ Shopify Webhook Secret."
              : "Unable to save Shopify webhook secret."),
        );
      }

      toast({
        title: isRTL ? "تم الحفظ" : "Saved",
        description: isRTL
          ? "تم حفظ Shopify Webhook Secret لهذا الـ Workspace."
          : "Shopify webhook secret saved for this workspace.",
      });
      await loadCredentials();
    } catch (error) {
      toast({
        title: isRTL ? "تعذر الحفظ" : "Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "فشل حفظ Shopify Webhook Secret."
              : "Failed to save Shopify webhook secret.",
        variant: "destructive",
      });
    } finally {
      setIsSavingShopifyWebhookSecret(false);
    }
  };

  const triggerShopifySync = useCallback(
    async (action: "full" | "retry_failed") => {
      if (action === "full") setIsShopifySyncing(true);
      if (action === "retry_failed") setIsShopifyRetrying(true);

      try {
        const response = await fetch("http://localhost:5000/api/shopify/sync", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        });

        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          throw new Error(payload?.message || "Unable to trigger Shopify sync");
        }

        await loadShopifySyncStatus();
        await loadShopifyWebhookLogs();
        toast({
          title: isRTL ? "تم التشغيل" : "Triggered",
          description:
            action === "retry_failed"
              ? isRTL
                ? "تمت إعادة محاولة آخر مزامنة فاشلة."
                : "Retried the latest failed Shopify sync."
              : isRTL
                ? "بدأت مزامنة Shopify."
                : "Started Shopify sync.",
        });
      } catch (error) {
        toast({
          title: isRTL ? "تعذر التشغيل" : "Failed",
          description:
            error instanceof Error
              ? error.message
              : isRTL
                ? "تعذر تشغيل مزامنة Shopify."
                : "Unable to trigger Shopify sync.",
          variant: "destructive",
        });
      } finally {
        if (action === "full") setIsShopifySyncing(false);
        if (action === "retry_failed") setIsShopifyRetrying(false);
      }
    },
    [isRTL, loadShopifySyncStatus, loadShopifyWebhookLogs, toast],
  );

  const pullShopifyProductsManually = useCallback(
    async (mode: "many" | "all") => {
      if (mode === "many") {
        setIsManualPullMany(true);
      } else {
        setIsManualPullAll(true);
      }

      try {
        const parsedLimit = Number.parseInt(manualProductLimit, 10);
        const payload =
          mode === "all"
            ? { mode: "all" as const }
            : {
                mode: "many" as const,
                limit: Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 100,
              };

        const response = await fetch("/api/connectors/shopify/products/manual-pull", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(body?.message || "Unable to pull Shopify products");
        }

        const result = shopifyManualPullSchema.parse(await response.json());
        setShopifyManualPullResult(result);
        await loadShopifySyncStatus();
        await loadShopifyWebhookLogs();

        toast({
          title: isRTL ? "تم جلب المنتجات" : "Products Pulled",
          description: isRTL
            ? `تم جلب ${result.processedProducts} منتج.`
            : `Pulled ${result.processedProducts} products manually.`,
        });
      } catch (error) {
        toast({
          title: isRTL ? "فشل الجلب" : "Pull Failed",
          description:
            error instanceof Error
              ? error.message
              : isRTL
                ? "تعذر جلب منتجات Shopify."
                : "Unable to pull Shopify products manually.",
          variant: "destructive",
        });
      } finally {
        if (mode === "many") {
          setIsManualPullMany(false);
        } else {
          setIsManualPullAll(false);
        }
      }
    },
    [isRTL, loadShopifySyncStatus, loadShopifyWebhookLogs, manualProductLimit, toast],
  );

  const renderValidationBox = (section: MetaSection) => {
    const state = validationBySection[section];
    if (state.status === "idle") return null;

    if (state.status === "checking") {
      return (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          {state.message}
        </div>
      );
    }

    if (state.status === "valid") {
      return (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4" />
            {state.message}
          </div>
          {state.grantedScopes.length > 0 ? (
            <p className="text-xs break-all">
              {isRTL ? "الصلاحيات الحالية:" : "Granted scopes:"} {state.grantedScopes.join(", ")}
            </p>
          ) : null}
        </div>
      );
    }

    if (state.status === "unavailable") {
      return (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4" />
            {state.message}
          </div>
        </div>
      );
    }

    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 space-y-1">
        <div className="flex items-center gap-2 font-semibold">
          <XCircle className="h-4 w-4" />
          {state.message}
        </div>
        {state.missingScopes.length > 0 ? (
          <p className="text-xs break-all">
            {isRTL ? "الصلاحيات الناقصة:" : "Missing scopes:"} {state.missingScopes.join(", ")}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <SettingsShell
      title={isRTL ? "تكامل القنوات" : "Channel Integrations"}
      description={
        isRTL
          ? "قسّم تكامل Meta إلى Ads و Instagram و Messenger مع اختبار التوكن قبل كل حفظ."
          : "Split Meta integration into Ads, Instagram, and Messenger with token checks before each save."
      }
    >
      <Card className="rounded-2xl shadow-sm border border-border">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700">
                <Radio className="h-5 w-5" />
              </div>
              <div>
                <CardTitle>{isRTL ? "Meta Core Settings" : "Meta Core Settings"}</CardTitle>
                <CardDescription>
                  {isRTL
                    ? "بيانات التطبيق المشتركة المطلوبة لفحص أي توكن."
                    : "Shared app credentials required for token validation."}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge className={statusMeta[metaStatus].className}>{metaStatusLabel}</Badge>
              <Button
                variant="outline"
                className="rounded-xl"
                onClick={loadHealth}
                disabled={isLoadingHealth || isLoadingCredentials}
              >
                {isLoadingHealth || isLoadingCredentials ? (
                  <div className="h-4 w-4 border-2 border-foreground/40 border-t-foreground rounded-full animate-spin" />
                ) : (
                  <RefreshCcw className="h-4 w-4" />
                )}
                {isRTL ? "تحديث" : "Refresh"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <Label>{isRTL ? "Meta App ID" : "Meta App ID"}</Label>
            <Input
              value={metaAppId}
              onChange={(e) => setMetaAppId(e.target.value)}
              placeholder={isRTL ? "مثال: 123456789" : "Example: 123456789"}
              className="rounded-xl"
              data-testid="input-meta-app-id"
            />
          </div>
          <div className="space-y-2">
            <Label>{isRTL ? "Meta App Secret" : "Meta App Secret"}</Label>
            <Input
              type="password"
              value={metaAppSecret}
              onChange={(e) => setMetaAppSecret(e.target.value)}
              placeholder={isRTL ? "أدخل App Secret" : "Enter app secret"}
              className="rounded-xl"
              data-testid="input-meta-app-secret"
            />
          </div>
          <div className="space-y-2">
            <Label>{isRTL ? "API Version" : "API Version"}</Label>
            <Input
              value={metaApiVersion}
              onChange={(e) => setMetaApiVersion(e.target.value)}
              placeholder="v22.0"
              className="rounded-xl"
              data-testid="input-meta-api-version"
            />
          </div>
          <div className="space-y-2">
            <Label>{isRTL ? "Webhook Store" : "Webhook Store"}</Label>
            <Input
              value={metaWebhookStore}
              onChange={(e) => setMetaWebhookStore(e.target.value)}
              placeholder={isRTL ? "مثال: store_default" : "Example: store_default"}
              className="rounded-xl"
              data-testid="input-meta-webhook-store"
            />
          </div>
          <div className="space-y-2">
            <Label>{isRTL ? "Webhook Verify Token" : "Webhook Verify Token"}</Label>
            <Input
              value={metaWebhookToken}
              onChange={(e) => setMetaWebhookToken(e.target.value)}
              placeholder={isRTL ? "أدخل verify token" : "Enter verify token"}
              className="rounded-xl"
              data-testid="input-meta-webhook-token"
            />
          </div>
          <div className="md:col-span-3 flex justify-end">
            <Button
              type="button"
              onClick={handleSaveMetaCore}
              className="rounded-xl"
              disabled={isSavingMetaCore}
              data-testid="button-save-meta-core"
            >
              {isSavingMetaCore ? (
                <div className="h-4 w-4 border-2 border-white/60 border-t-white rounded-full animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              {isRTL ? "حفظ Meta Core" : "Save Meta Core"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm border border-border">
        <CardHeader>
          <CardTitle>{isRTL ? "Meta Ads" : "Meta Ads"}</CardTitle>
          <CardDescription>
            {isRTL
              ? "فحص Ads token وصلاحيات ads_read/ads_management/business_management قبل الحفظ."
              : "Validate Ads token and required permissions before saving."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2 md:col-span-2">
              <Label>{isRTL ? "Ads Access Token" : "Ads Access Token"}</Label>
              <Input
                type="password"
                value={adsAccessToken}
                onChange={(e) => setAdsAccessToken(e.target.value)}
                placeholder={isRTL ? "توكن إعلانات Meta" : "Meta ads token"}
                className="rounded-xl"
                data-testid="input-meta-ads-token"
              />
            </div>
            <div className="space-y-2">
              <Label>{isRTL ? "Ad Account ID" : "Ad Account ID"}</Label>
              <Input
                value={adsAdAccountId}
                onChange={(e) => setAdsAdAccountId(e.target.value)}
                placeholder={isRTL ? "مثال: act_123456789" : "Example: act_123456789"}
                className="rounded-xl"
                data-testid="input-meta-ad-account-id"
              />
            </div>
            <div className="space-y-2">
              <Label>{isRTL ? "Business ID (Optional)" : "Business ID (Optional)"}</Label>
              <Input
                value={adsBusinessId}
                onChange={(e) => setAdsBusinessId(e.target.value)}
                placeholder={isRTL ? "اختياري" : "Optional"}
                className="rounded-xl"
                data-testid="input-meta-business-id"
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{isRTL ? "Pixel ID (Optional)" : "Pixel ID (Optional)"}</Label>
              <Input
                value={adsPixelId}
                onChange={(e) => setAdsPixelId(e.target.value)}
                placeholder={isRTL ? "اختياري" : "Optional"}
                className="rounded-xl"
                data-testid="input-meta-pixel-id"
              />
            </div>
          </div>
          {renderValidationBox("ads")}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => void validateSectionToken("ads")}
              disabled={validationBySection.ads.status === "checking"}
              data-testid="button-test-meta-ads-token"
            >
              {isRTL ? "اختبار التوكن" : "Test Token"}
            </Button>
            <Button
              type="button"
              onClick={handleSaveAds}
              className="rounded-xl"
              disabled={isSavingAds}
              data-testid="button-save-meta-ads"
            >
              {isSavingAds ? (
                <div className="h-4 w-4 border-2 border-white/60 border-t-white rounded-full animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              {isRTL ? "حفظ Ads" : "Save Ads"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm border border-border">
        <CardHeader>
          <CardTitle>{isRTL ? "Instagram" : "Instagram"}</CardTitle>
          <CardDescription>
            {isRTL
              ? "فحص Instagram token وصلاحيات instagram_basic/pages_show_list قبل الحفظ."
              : "Validate Instagram token and required permissions before saving."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-3">
            <div className="text-sm font-semibold">
              {isRTL ? "Instagram Webhook" : "Instagram Webhook"}
            </div>
            <div className="text-xs text-muted-foreground break-all">
              <span className="font-semibold">{isRTL ? "Webhook URL:" : "Webhook URL:"}</span>{" "}
              <code className="rounded bg-muted px-1 py-0.5">{instagramWebhookUrl}</code>
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl"
                onClick={() => {
                  void handleCopyInstagramWebhookUrl();
                }}
                data-testid="button-copy-instagram-webhook-url"
              >
                {isRTL ? "نسخ رابط Instagram Webhook" : "Copy Instagram Webhook URL"}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2 md:col-span-2">
              <Label>{isRTL ? "Instagram Access Token" : "Instagram Access Token"}</Label>
              <Input
                type="password"
                value={instagramAccessToken}
                onChange={(e) => setInstagramAccessToken(e.target.value)}
                placeholder={isRTL ? "توكن Instagram" : "Instagram token"}
                className="rounded-xl"
                data-testid="input-instagram-access-token"
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{isRTL ? "Instagram Business Account ID (Optional)" : "Instagram Business Account ID (Optional)"}</Label>
              <Input
                value={instagramBusinessAccountId}
                onChange={(e) => setInstagramBusinessAccountId(e.target.value)}
                placeholder={isRTL ? "اختياري" : "Optional"}
                className="rounded-xl"
                data-testid="input-instagram-business-account-id"
              />
            </div>
          </div>
          {renderValidationBox("instagram")}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => void validateSectionToken("instagram")}
              disabled={validationBySection.instagram.status === "checking"}
              data-testid="button-test-instagram-token"
            >
              {isRTL ? "اختبار التوكن" : "Test Token"}
            </Button>
            <Button
              type="button"
              onClick={handleSaveInstagram}
              className="rounded-xl"
              disabled={isSavingInstagram}
              data-testid="button-save-instagram"
            >
              {isSavingInstagram ? (
                <div className="h-4 w-4 border-2 border-white/60 border-t-white rounded-full animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              {isRTL ? "حفظ Instagram" : "Save Instagram"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm border border-border">
        <CardHeader>
          <CardTitle>{isRTL ? "Messenger" : "Messenger"}</CardTitle>
          <CardDescription>
            {isRTL
              ? "فحص Messenger token وصلاحيات pages_messaging/pages_manage_metadata قبل الحفظ."
              : "Validate Messenger token and required permissions before saving."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-3">
            <div className="text-sm font-semibold">
              {isRTL ? "Messenger Webhook" : "Messenger Webhook"}
            </div>
            <div className="text-xs text-muted-foreground break-all">
              <span className="font-semibold">{isRTL ? "Webhook URL:" : "Webhook URL:"}</span>{" "}
              <code className="rounded bg-muted px-1 py-0.5">{messengerWebhookUrl}</code>
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl"
                onClick={() => {
                  void handleCopyMessengerWebhookUrl();
                }}
                data-testid="button-copy-messenger-webhook-url"
              >
                {isRTL ? "نسخ رابط Messenger Webhook" : "Copy Messenger Webhook URL"}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2 md:col-span-2">
              <Label>{isRTL ? "Messenger Access Token" : "Messenger Access Token"}</Label>
              <Input
                type="password"
                value={messengerAccessToken}
                onChange={(e) => setMessengerAccessToken(e.target.value)}
                placeholder={isRTL ? "توكن Messenger" : "Messenger token"}
                className="rounded-xl"
                data-testid="input-messenger-access-token"
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{isRTL ? "Facebook Page ID (Optional)" : "Facebook Page ID (Optional)"}</Label>
              <Input
                value={messengerPageId}
                onChange={(e) => setMessengerPageId(e.target.value)}
                placeholder={isRTL ? "اختياري" : "Optional"}
                className="rounded-xl"
                data-testid="input-messenger-page-id"
              />
            </div>
          </div>
          {renderValidationBox("messenger")}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => void validateSectionToken("messenger")}
              disabled={validationBySection.messenger.status === "checking"}
              data-testid="button-test-messenger-token"
            >
              {isRTL ? "اختبار التوكن" : "Test Token"}
            </Button>
            <Button
              type="button"
              onClick={handleSaveMessenger}
              className="rounded-xl"
              disabled={isSavingMessenger}
              data-testid="button-save-messenger"
            >
              {isSavingMessenger ? (
                <div className="h-4 w-4 border-2 border-white/60 border-t-white rounded-full animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              {isRTL ? "حفظ Messenger" : "Save Messenger"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm border border-border">
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-700">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <CardTitle>{isRTL ? "ربط Shopify" : "Shopify Connection"}</CardTitle>
                <CardDescription>
                  {isRTL
                    ? "اربط المتجر عبر OAuth من Dev Dashboard."
                    : "Connect your store through Shopify OAuth from Dev Dashboard."}
                </CardDescription>
              </div>
            </div>
            <Badge className={statusMeta[shopifyStatus].className}>{shopifyStatusLabel}</Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
            <div className="text-sm font-semibold text-emerald-900">
              {isRTL ? "خطوات ربط Shopify (مفصلة)" : "Detailed Shopify Connection Guide"}
            </div>
            <ol className="space-y-2 text-xs text-emerald-900 list-decimal pl-4 md:pl-5">
              {shopifyConnectionSteps.map((step, index) => (
                <li key={`shopify-step-${index}`}>{step}</li>
              ))}
            </ol>
            <div className="text-xs text-emerald-900">
              <span className="font-semibold">{isRTL ? "Webhook URL:" : "Webhook URL:"}</span>{" "}
              <code className="rounded bg-emerald-100 px-1 py-0.5 break-all">{shopifyWebhookUrl}</code>
            </div>
            <div className="text-xs text-emerald-900">
              <span className="font-semibold">
                {isRTL ? "ملاحظة:" : "Note:"}
              </span>{" "}
              {isRTL
                ? "استخدم هذا المسار فقط. لا تستخدم /shopify أو /triggers/*."
                : "Use this endpoint only. Do not use /shopify or /triggers/*."}
            </div>
            <div className="text-xs text-emerald-900">
              <span className="font-semibold">{isRTL ? "Shop Domain:" : "Shop Domain:"}</span>{" "}
              {isRTL
                ? "يمكن إرساله في x-shopify-shop-domain (مفضل) أو ?shop=..."
                : "Can be sent via x-shopify-shop-domain (preferred) or ?shop=..."}
            </div>
            <div className="text-xs text-emerald-900">
              <span className="font-semibold">
                {isRTL ? "المواضيع المطلوبة:" : "Required topics:"}
              </span>{" "}
              {shopifyWebhookTopics.join(", ")}
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-100"
                onClick={() => {
                  void handleCopyShopifyWebhookUrl();
                }}
                data-testid="button-copy-shopify-webhook-url"
              >
                {isRTL ? "نسخ رابط Webhook" : "Copy Webhook URL"}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-4 items-end">
            <div className="space-y-2">
              <Label>{isRTL ? "SHOPIFY_APP_CLIENT_ID" : "SHOPIFY_APP_CLIENT_ID"}</Label>
              <Input
                value={shopifyAppClientId}
                onChange={(e) => setShopifyAppClientId(e.target.value)}
                placeholder={isRTL ? "Shopify app client id" : "Shopify app client id"}
                className="rounded-xl"
                data-testid="input-shopify-app-client-id"
              />
            </div>
            <div className="space-y-2">
              <Label>{isRTL ? "SHOPIFY_APP_CLIENT_SECRET" : "SHOPIFY_APP_CLIENT_SECRET"}</Label>
              <Input
                type="password"
                value={shopifyAppClientSecret}
                onChange={(e) => setShopifyAppClientSecret(e.target.value)}
                placeholder={isRTL ? "Shopify app client secret" : "Shopify app client secret"}
                className="rounded-xl"
                data-testid="input-shopify-app-client-secret"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={saveShopifyAppCredentials}
              disabled={isSavingShopifyAppCredentials}
              data-testid="button-shopify-save-app-credentials"
            >
              {isSavingShopifyAppCredentials ? (
                <div className="h-4 w-4 border-2 border-foreground/40 border-t-foreground rounded-full animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              {isRTL ? "حفظ App Credentials" : "Save App Credentials"}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-end">
            <div className="space-y-2">
              <Label>{isRTL ? "Shop Domain" : "Shop Domain"}</Label>
              <Input
                value={shopifyShopDomain}
                onChange={(e) => setShopifyShopDomain(e.target.value)}
                placeholder={isRTL ? "example.myshopify.com" : "example.myshopify.com"}
                className="rounded-xl"
                data-testid="input-shopify-shop-domain"
              />
            </div>
            <Button
              type="button"
              onClick={connectShopifyWithOauth}
              className="rounded-xl"
              disabled={isShopifyConnecting}
              data-testid="button-shopify-connect-oauth"
            >
              {isShopifyConnecting ? (
                <div className="h-4 w-4 border-2 border-white/60 border-t-white rounded-full animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              {shopifyStatus === "connected"
                ? isRTL
                  ? "إعادة ربط Shopify"
                  : "Reconnect Shopify"
                : isRTL
                  ? "ربط Shopify"
                  : "Connect Shopify"}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-end">
            <div className="space-y-2">
              <Label>
                {isRTL
                  ? "Shopify Webhook Secret (لكل Workspace)"
                  : "Shopify Webhook Secret (Per Workspace)"}
              </Label>
              <Input
                type="password"
                value={shopifyWebhookSecret}
                onChange={(e) => setShopifyWebhookSecret(e.target.value)}
                placeholder={
                  isRTL
                    ? "الصق Webhook signing secret من Shopify"
                    : "Paste the webhook signing secret from Shopify"
                }
                className="rounded-xl"
                data-testid="input-shopify-webhook-secret"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={saveShopifyWebhookSecret}
              disabled={isSavingShopifyWebhookSecret}
              data-testid="button-shopify-save-webhook-secret"
            >
              {isSavingShopifyWebhookSecret ? (
                <div className="h-4 w-4 border-2 border-foreground/40 border-t-foreground rounded-full animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              {isRTL ? "حفظ Webhook Secret" : "Save Webhook Secret"}
            </Button>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span>{isRTL ? "حالة المزامنة" : "Sync Status"}</span>
              <Badge variant="outline">
                {shopifySyncStatus?.status ?? (isRTL ? "غير متاح" : "N/A")}
              </Badge>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs text-muted-foreground">
              <div>{isRTL ? "منتجات" : "Products"}: {shopifySyncStatus?.entityCounts?.products ?? 0}</div>
              <div>{isRTL ? "متغيرات" : "Variants"}: {shopifySyncStatus?.entityCounts?.variants ?? 0}</div>
              <div>{isRTL ? "مخزون" : "Inventory"}: {shopifySyncStatus?.entityCounts?.inventory ?? 0}</div>
              <div>{isRTL ? "عملاء" : "Customers"}: {shopifySyncStatus?.entityCounts?.customers ?? 0}</div>
              <div>{isRTL ? "طلبات" : "Orders"}: {shopifySyncStatus?.entityCounts?.orders ?? 0}</div>
            </div>
            {shopifySyncStatus?.lastSyncAt ? (
              <div className="text-xs text-muted-foreground">
                {isRTL ? "آخر مزامنة:" : "Last sync:"} {new Date(shopifySyncStatus.lastSyncAt).toLocaleString()}
              </div>
            ) : null}
            {shopifyWebhookLogs.length > 0 ? (
              <div className="text-xs text-muted-foreground">
                {isRTL ? "آخر ويبهوك:" : "Last webhook:"}{" "}
                {shopifyWebhookLogs[0].eventType}{" "}
                {shopifyWebhookLogs[0].createdAt
                  ? `(${new Date(shopifyWebhookLogs[0].createdAt).toLocaleString()})`
                  : ""}
              </div>
            ) : null}
            {webhookTopicHealthRows.length ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1 text-[11px] text-muted-foreground">
                {webhookTopicHealthRows.map(([topic, meta]) => (
                  <div key={`topic-health-${topic}`}>
                    {topic}: {meta.status}
                    {meta.createdAt ? ` (${new Date(meta.createdAt).toLocaleTimeString()})` : ""}
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-3">
            <div className="text-sm font-semibold">
              {isRTL ? "سحب المنتجات يدويًا" : "Manual Products Pull"}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-3 items-end">
              <div className="space-y-2">
                <Label>{isRTL ? "عدد المنتجات" : "Products Count"}</Label>
                <Input
                  value={manualProductLimit}
                  onChange={(e) => setManualProductLimit(e.target.value)}
                  placeholder="100"
                  className="rounded-xl"
                  data-testid="input-shopify-manual-product-limit"
                />
              </div>
              <div className="flex flex-wrap gap-2 md:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => {
                    void pullShopifyProductsManually("many");
                  }}
                  disabled={isManualPullMany}
                  data-testid="button-shopify-manual-pull-many"
                >
                  {isManualPullMany ? (
                    <div className="h-4 w-4 border-2 border-foreground/40 border-t-foreground rounded-full animate-spin" />
                  ) : (
                    <RefreshCcw className="h-4 w-4" />
                  )}
                  {isRTL ? "جلب العدد المحدد" : "Get Many"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => {
                    void pullShopifyProductsManually("all");
                  }}
                  disabled={isManualPullAll}
                  data-testid="button-shopify-manual-pull-all"
                >
                  {isManualPullAll ? (
                    <div className="h-4 w-4 border-2 border-foreground/40 border-t-foreground rounded-full animate-spin" />
                  ) : (
                    <RefreshCcw className="h-4 w-4" />
                  )}
                  {isRTL ? "جلب كل المنتجات" : "Get All Products"}
                </Button>
              </div>
            </div>

            {shopifyManualPullResult ? (
              <div className="space-y-2 text-xs text-muted-foreground">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <div>{isRTL ? "المنتجات" : "Products"}: {shopifyManualPullResult.processedProducts}</div>
                  <div>{isRTL ? "المتغيرات" : "Variants"}: {shopifyManualPullResult.processedVariants}</div>
                  <div>{isRTL ? "سجلات المخزون" : "Inventory records"}: {shopifyManualPullResult.processedInventoryRecords}</div>
                  <div>
                    {isRTL ? "الوضع" : "Mode"}: {shopifyManualPullResult.mode}
                  </div>
                </div>
                {shopifyManualPullResult.availableProducts !== null &&
                shopifyManualPullResult.availableProducts !== undefined ? (
                  <div>
                    {isRTL ? "إجمالي المنتجات في Shopify:" : "Total products in Shopify:"}{" "}
                    {shopifyManualPullResult.availableProducts}
                  </div>
                ) : null}
                {shopifyManualPullResult.preview.length > 0 ? (
                  <div className="max-h-56 overflow-auto rounded-lg border border-border bg-background p-2 space-y-1">
                    {shopifyManualPullResult.preview.map((product) => (
                      <div
                        key={`manual-product-${product.id}`}
                        className="rounded-md border border-border px-2 py-1 text-xs"
                      >
                        <div className="font-medium text-foreground">{product.title}</div>
                        <div className="text-muted-foreground break-all">
                          ID: {product.id} | {isRTL ? "الحالة" : "Status"}: {product.status ?? "n/a"} | {isRTL ? "المتغيرات" : "Variants"}: {product.variants} | {isRTL ? "المخزون" : "Inventory"}: {product.inventory}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {healthByProvider.shopify?.lastError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {healthByProvider.shopify.lastError}
            </div>
          ) : null}
          {shopifySyncStatus?.lastError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {shopifySyncStatus.lastError}
            </div>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => triggerShopifySync("full")}
              disabled={isShopifySyncing}
              data-testid="button-shopify-sync-now"
            >
              {isShopifySyncing ? (
                <div className="h-4 w-4 border-2 border-foreground/40 border-t-foreground rounded-full animate-spin" />
              ) : (
                <RefreshCcw className="h-4 w-4" />
              )}
              {isRTL ? "مزامنة الآن" : "Sync Now"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => triggerShopifySync("retry_failed")}
              disabled={isShopifyRetrying}
              data-testid="button-shopify-retry-failed"
            >
              {isShopifyRetrying ? (
                <div className="h-4 w-4 border-2 border-foreground/40 border-t-foreground rounded-full animate-spin" />
              ) : (
                <RefreshCcw className="h-4 w-4" />
              )}
              {isRTL ? "إعادة محاولة الفاشل" : "Retry Failed"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </SettingsShell>
  );
}
