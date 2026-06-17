import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Layout } from "@/components/layout/Layout";
import { useLanguage } from "@/hooks/use-language";
import { cn } from "@/lib/utils";
import {
  Settings,
  Store,
  Shield,
  FileText,
  MessageSquare,
  Bell,
  ShoppingCart,
  Sparkles,
  Users,
} from "lucide-react";

const getNavItems = (isRTL: boolean) => [
  {
    href: "/settings/general",
    label: isRTL ? "عام" : "General",
    icon: Settings,
  },
  {
    href: "/settings/channels",
    label: isRTL ? "القنوات" : "Channels",
    icon: Shield,
  },
  {
    href: "/settings/users",
    label: isRTL ? "المستخدمون" : "Users",
    icon: Users,
  },
  {
    href: "/settings/whatsapp",
    label: isRTL ? "رسائل الطلب" : "Order Messages",
    icon: MessageSquare,
  },
  {
    href: "/settings/notifications",
    label: isRTL ? "التنبيهات" : "Notifications",
    icon: Bell,
  },
  {
    href: "",
    // href: "/settings/abandoned",
    label: isRTL ? "سلة غير مكتملة" : "Abandoned Checkout",
    icon: ShoppingCart,
  },
  {
    href: "/settings/ai",
    label: isRTL ? "الذكاء الاصطناعي" : "AI Configuration",
    icon: Sparkles,
  },
];

interface SettingsShellProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export function SettingsShell({ title, description, children }: SettingsShellProps) {
  const { isRTL } = useLanguage();
  const [location] = useLocation();
  const navItems = getNavItems(isRTL);

  return (
    <Layout title={isRTL ? "الإعدادات" : "Settings"}>
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="w-full lg:w-64">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              {isRTL ? "الأقسام" : "Sections"}
            </p>
            <nav className="mt-4 space-y-2">
              {navItems.map((item) => {
                const isActive = location === item.href || (location === "/settings" && item.href === "/settings/ai");
                return (
                  <Link key={item.href} href={item.href}>
                    <div
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      <item.icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        <section className="flex-1 space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              {isRTL ? "الإعدادات" : "Settings"}
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-foreground">{title}</h2>
            {description ? (
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {children}
        </section>
      </div>
    </Layout>
  );
}
