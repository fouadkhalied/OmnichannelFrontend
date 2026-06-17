import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { SettingsShell } from "./SettingsShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ExternalLink, Globe, Store } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type GeneralSettingsResponse = {
  workspaceName: string | null;
  shopDomain: string | null;
  shopifyConnected: boolean;
};

const normalizeShopDomainInput = (value: string) =>
  value.trim().replace(/^https?:\/\//i, "").replace(/\/+$/g, "");

const readErrorMessage = async (response: Response, fallback: string) => {
  try {
    const payload = (await response.json()) as { message?: unknown };
    if (typeof payload?.message === "string" && payload.message.trim()) {
      return payload.message;
    }
  } catch {
    // Ignore response parsing errors and use fallback message.
  }
  return fallback;
};

export default function SettingsGeneralPage() {
  const { language, isRTL } = useLanguage();
  const { toast } = useToast();
  const [workspaceName, setWorkspaceName] = useState("");
  const [shopDomain, setShopDomain] = useState("");
  const [shopifyConnected, setShopifyConnected] = useState(false);
  const [savingWorkspace, setSavingWorkspace] = useState(false);
  const [savingShopify, setSavingShopify] = useState(false);

  const shopifyUrl = useMemo(() => {
    const normalized = normalizeShopDomainInput(shopDomain);
    return normalized ? `https://${normalized}` : "";
  }, [shopDomain]);

  useEffect(() => {
    const loadGeneralSettings = async () => {
      try {
        const response = await fetch("/api/settings/general", {
          credentials: "include",
        });
        if (!response.ok) {
          throw new Error(
            await readErrorMessage(
              response,
              isRTL ? "تعذر تحميل الإعدادات العامة." : "Unable to load general settings.",
            ),
          );
        }
        const payload = (await response.json()) as GeneralSettingsResponse;
        setWorkspaceName(payload.workspaceName ?? "");
        setShopDomain(payload.shopDomain ?? "");
        setShopifyConnected(Boolean(payload.shopifyConnected));
      } catch (error) {
        toast({
          title: isRTL ? "خطأ" : "Error",
          description:
            error instanceof Error
              ? error.message
              : isRTL
                ? "تعذر تحميل الإعدادات العامة."
                : "Unable to load general settings.",
          variant: "destructive",
        });
      }
    };

    void loadGeneralSettings();
  }, [isRTL, toast]);

  const saveWorkspaceName = async () => {
    setSavingWorkspace(true);
    try {
      const response = await fetch("/api/settings/general", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ workspaceName }),
      });
      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
            isRTL ? "تعذر حفظ اسم مساحة العمل." : "Unable to save workspace name.",
          ),
        );
      }
      const payload = (await response.json()) as GeneralSettingsResponse;
      setWorkspaceName(payload.workspaceName ?? workspaceName);
      toast({
        title: isRTL ? "تم الحفظ" : "Saved",
        description: isRTL
          ? "تم حفظ اسم مساحة العمل."
          : "Workspace name saved successfully.",
      });
    } catch (error) {
      toast({
        title: isRTL ? "خطأ" : "Error",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "تعذر حفظ اسم مساحة العمل."
              : "Unable to save workspace name.",
        variant: "destructive",
      });
    } finally {
      setSavingWorkspace(false);
    }
  };

  const saveShopifyDomain = async () => {
    setSavingShopify(true);
    const normalized = normalizeShopDomainInput(shopDomain);
    try {
      const response = await fetch("/api/settings/general", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ shopDomain: normalized }),
      });
      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
            isRTL
              ? "تعذر حفظ نطاق Shopify."
              : "Unable to save Shopify domain.",
          ),
        );
      }
      const payload = (await response.json()) as GeneralSettingsResponse;
      setShopDomain(payload.shopDomain ?? normalized);
      setShopifyConnected(Boolean(payload.shopifyConnected));
      toast({
        title: isRTL ? "تم الحفظ" : "Saved",
        description: isRTL
          ? "تم حفظ نطاق Shopify."
          : "Shopify domain saved successfully.",
      });
    } catch (error) {
      toast({
        title: isRTL ? "خطأ" : "Error",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "تعذر حفظ نطاق Shopify."
              : "Unable to save Shopify domain.",
        variant: "destructive",
      });
    } finally {
      setSavingShopify(false);
    }
  };

  return (
    <SettingsShell
      title={isRTL ? "الإعدادات العامة" : "General Settings"}
      description={isRTL ? "إدارة تفضيلات مساحة العمل" : "Manage your workspace preferences"}
    >
      <Card className="rounded-2xl shadow-sm border border-border">
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>{isRTL ? "الأساسيات" : "Workspace Basics"}</CardTitle>
              <CardDescription>
                {isRTL ? "الاسم واللغة الافتراضية" : "Workspace name and default language"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-4">
            <div className="space-y-2">
              <Label>{isRTL ? "اسم مساحة العمل" : "Workspace Name"}</Label>
              <Input
                value={workspaceName}
                onChange={(event) => setWorkspaceName(event.target.value)}
                className="rounded-xl"
                data-testid="input-workspace-name"
              />
            </div>
            <div className="space-y-2">
              <Label>{isRTL ? "اللغة الافتراضية" : "Default Language"}</Label>
                <div className="p-3 bg-muted rounded-xl border border-border text-sm font-medium flex items-center justify-between">
                <span>{language === "en" ? "English" : "Arabic"}</span>
                <span className="text-xs text-muted-foreground">
                  {isRTL ? "يُدار من الهيدر" : "Managed via Header"}
                </span>
              </div>
            </div>
          </div>
      <div className="flex justify-end ">
        <Button
          onClick={saveWorkspaceName}
          disabled={savingWorkspace}
          className="bg-primary text-primary-foreground rounded-xl px-8 shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 transition-all"
          data-testid="button-save-general-settings"
        >
          {savingWorkspace
            ? isRTL
              ? "جارٍ الحفظ..."
              : "Saving..."
            : isRTL
              ? "حفظ التغييرات"
              : "Save Changes"}
        </Button>
      </div>
        </CardContent>
      </Card>

    
  
    
      
          <Card className="rounded-2xl shadow-sm border border-border">
            <CardHeader>
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                  <Store className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle>{isRTL ? "رابط Shopify" : "Shopify Store URL"}</CardTitle>
                  <CardDescription>
                    {isRTL ? "أدخل رابط المتجر لربط المنتجات والطلبات" : "Enter your store URL to sync products and orders"}
                    {shopifyConnected
                      ? isRTL
                        ? " • متصل"
                        : " • Connected"
                      : isRTL
                        ? " • غير متصل"
                        : " • Not connected"}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Label>{isRTL ? "نطاق متجر Shopify" : "Shopify Shop Domain"}</Label>
              <div className="flex gap-2 pb-4">
                <Input
                  value={shopDomain}
                  onChange={(event) => setShopDomain(event.target.value)}
                  placeholder="your-store.myshopify.com"
                  className="rounded-xl flex-1"
                  data-testid="input-shopify-url"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    if (!shopifyUrl) return;
                    window.open(shopifyUrl, "_blank");
                  }}
                  disabled={!shopifyUrl}
                  data-testid="button-open-shopify"
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </div>
          <div className="flex justify-end">
            <Button
              onClick={saveShopifyDomain}
              disabled={savingShopify}
              className="bg-primary text-primary-foreground rounded-xl px-8 shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 transition-all"
              data-testid="button-save-store-settings"
            >
              {savingShopify
                ? isRTL
                  ? "جارٍ الحفظ..."
                  : "Saving..."
                : isRTL
                  ? "حفظ التغييرات"
                  : "Save Changes"}
            </Button>
          </div>
            </CardContent>
          </Card>
    
     
    
    
    </SettingsShell>

  );
}
