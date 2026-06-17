import { useState } from "react";
import { SettingsShell } from "./SettingsShell";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { ShoppingCart, Clock } from "lucide-react";

export default function SettingsAbandonedPage() {
  const { isRTL } = useLanguage();
  const { toast } = useToast();
  const [abandonedCheckoutEnabled, setAbandonedCheckoutEnabled] = useState(true);
  const [abandonedCheckoutDelayHours, setAbandonedCheckoutDelayHours] = useState("2");
  const [abandonedCheckoutTemplate, setAbandonedCheckoutTemplate] = useState(
    "Hi {{name}}, you left items in your cart. Complete your purchase here: {{checkout_url}}"
  );
  const [abandonedCheckoutCoupon, setAbandonedCheckoutCoupon] = useState("");

  const handleSave = () => {
    toast({
      title: isRTL ? "تم الحفظ" : "Saved",
      description: isRTL ? "تم حفظ إعدادات السلة بنجاح" : "Abandoned checkout settings have been saved successfully",
    });
  };

  return (
    <SettingsShell
      title={isRTL ? "السلة غير المكتملة" : "Abandoned Checkout"}
      description={isRTL ? "أرسل تذكيرات للعملاء الذين لم يكملوا الشراء" : "Send reminders to customers who left items in their cart"}
    >
      <Card className="rounded-2xl shadow-sm border border-border">
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>{isRTL ? "رسائل السلة" : "Cart Messages"}</CardTitle>
              <CardDescription>
                {isRTL ? "رسائل تلقائية لاستعادة المبيعات" : "Automated cart recovery messages"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-muted rounded-xl border border-border">
            <div className="space-y-1">
              <Label className="text-base">
                {isRTL ? "تفعيل رسائل السلة غير المكتملة" : "Enable Abandoned Checkout Messages"}
              </Label>
              <p className="text-sm text-muted-foreground">
                {isRTL
                  ? "إرسال رسائل تلقائية للعملاء الذين لم يكملوا الشراء"
                  : "Automatically message customers who didn’t complete checkout"}
              </p>
            </div>
            <Switch
              checked={abandonedCheckoutEnabled}
              onCheckedChange={setAbandonedCheckoutEnabled}
              data-testid="switch-abandoned-checkout"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span>{isRTL ? "تأخير الإرسال (بالساعات)" : "Send Delay (hours)"}</span>
              </Label>
              <Input
                type="number"
                min="1"
                value={abandonedCheckoutDelayHours}
                onChange={(e) => setAbandonedCheckoutDelayHours(e.target.value)}
                className="rounded-xl"
                disabled={!abandonedCheckoutEnabled}
                data-testid="input-abandoned-checkout-delay"
              />
              <p className="text-xs text-muted-foreground">
                {isRTL ? "يتم الإرسال بعد ترك السلة" : "Sent after the cart is abandoned"}
              </p>
            </div>
            <div className="space-y-2">
              <Label>{isRTL ? "كود خصم اختياري" : "Optional Discount Code"}</Label>
              <Input
                value={abandonedCheckoutCoupon}
                onChange={(e) => setAbandonedCheckoutCoupon(e.target.value)}
                placeholder={isRTL ? "مثال: SAVE10" : "e.g. SAVE10"}
                className="rounded-xl"
                disabled={!abandonedCheckoutEnabled}
                data-testid="input-abandoned-checkout-coupon"
              />
              <p className="text-xs text-muted-foreground">
                {isRTL ? "سيتم تضمينه في الرسالة عند الإضافة" : "Included in the message when provided"}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label>{isRTL ? "نص رسالة السلة" : "Abandoned Checkout Message"}</Label>
            <Textarea
              value={abandonedCheckoutTemplate}
              onChange={(e) => setAbandonedCheckoutTemplate(e.target.value)}
              placeholder={isRTL ? "أدخل نص الرسالة..." : "Enter message text..."}
              className="min-h-[110px] rounded-xl"
              disabled={!abandonedCheckoutEnabled}
              data-testid="textarea-abandoned-checkout-message"
            />
            <p className="text-xs text-muted-foreground">
              {isRTL
                ? "استخدم {{name}} و {{checkout_url}} و {{cart_total}}."
                : "Use {{name}}, {{checkout_url}}, and {{cart_total}}."}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          className="bg-primary text-primary-foreground rounded-xl px-8 shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 transition-all"
          data-testid="button-save-abandoned-settings"
        >
          {isRTL ? "حفظ التغييرات" : "Save Changes"}
        </Button>
      </div>
    </SettingsShell>
  );
}
