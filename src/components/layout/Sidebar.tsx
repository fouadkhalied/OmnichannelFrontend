import { Link, useLocation } from "wouter";
import { useLanguage } from "@/hooks/use-language";
import { useAuth } from "@/hooks/use-auth";
import { UserRole } from "@shared/roles";
import {
  MessageSquare,
  BadgeDollarSign,
  Users,
  Settings,
  LayoutDashboard,
  Building2,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  icon: LucideIcon;
  label: string;
  match?: "startsWith" | "exact";
};

export function Sidebar() {
  const [location] = useLocation();
  const { t } = useLanguage();
  const { user } = useAuth();

  const salesItems: NavItem[] = [
    { href: "/dashboard", icon: LayoutDashboard, label: t("dashboard") },
    { href: "/conversations", icon: MessageSquare, label: t("conversations") },
    { href: "/customers", icon: Users, label: t("customers") },
  ];
  const marketingItems: NavItem[] = [
    {
      href: "/marketing/meta",
      icon: BadgeDollarSign,
      label: t("meta_ads"),
      match: "startsWith",
    },
  ];
  const settingsItem = {
    href: "/settings/ai",
    icon: Settings,
    label: t("settings"),
  };

  const isItemActive = (item: NavItem) => {
    if (location === "/" && item.href === "/dashboard") return true;
    if (item.match === "exact") return location === item.href;
    return location.startsWith(item.href);
  };

  const navLink = (item: NavItem) => {
    const isActive = isItemActive(item);
    return (
      <Link key={item.href} href={item.href}>
        <div
          className={cn(
            "flex items-center px-3 py-3 rounded-xl cursor-pointer transition-all duration-200 group",
            isActive
              ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}>
          <item.icon
            className={cn(
              "h-6 w-6 lg:mr-3 rtl:lg:ml-3 rtl:lg:mr-0 flex-shrink-0 transition-transform duration-200",
              !isActive && "group-hover:scale-110",
            )}
          />
          <span className="hidden lg:block font-medium">
            {item.label}
          </span>
        </div>
      </Link>
    );
  };

  return (
    <div className="w-20 lg:w-64 flex flex-col h-screen border-r bg-card border-border transition-all duration-300">
      <div className="p-6 flex items-center justify-center lg:justify-start">
        <div className="h-10 w-10 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/25">
          <MessageSquare className="text-white h-6 w-6" />
        </div>
        <span className="hidden lg:block ml-3 text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-blue-600">
          ChatFlow
        </span>
      </div>

      <nav className="flex-1 px-3 py-6 space-y-3 overflow-y-auto">
        <div className="px-3 text-[11px] uppercase tracking-wider text-muted-foreground hidden lg:block mb-1">
          {t("sales_agent_ai")}
        </div>
        {salesItems.map(navLink)}

        <div className="h-px bg-border/70 my-2" />
        <div className="px-3 text-[11px] uppercase tracking-wider text-muted-foreground hidden lg:block !mb-1">
          {t("marketing")}
        </div>
        {marketingItems.map(navLink)}

        {/* Platform Admin */}
        {user?.role === UserRole.SuperAdmin && (
          <>
            <div className="h-px bg-border/70 my-2" />
            <div className="px-3 text-[11px] uppercase tracking-wider hidden lg:flex items-center gap-1.5 mb-1 text-muted-foreground">
              <span>Platform Admin</span>
            </div>
            <Link href="/admin/organizations">
              <div
                className={cn(
                  "flex items-center px-3 py-3 rounded-xl cursor-pointer transition-all duration-200 group",
                  location.startsWith("/admin/organizations")
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}>
                <Building2
                  className={cn(
                    "h-6 w-6 lg:mr-3 rtl:lg:ml-3 rtl:lg:mr-0 flex-shrink-0 transition-transform duration-200",
                    !location.startsWith("/admin/organizations") && "group-hover:scale-110",
                  )}
                />
                <span className="hidden lg:block font-medium">Organizations</span>
              </div>
            </Link>
          </>
        )}
      </nav>

      <div className="p-3 border-t border-border">
        <Link href={settingsItem.href}>
          <div
            className={cn(
              "flex items-center px-3 py-3 rounded-xl cursor-pointer transition-all duration-200 group",
              location.startsWith(settingsItem.href)
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}>
            <settingsItem.icon
              className={cn(
                "h-6 w-6 lg:mr-3 rtl:lg:ml-3 rtl:lg:mr-0 flex-shrink-0 transition-transform duration-200",
                !location.startsWith(settingsItem.href) &&
                "group-hover:scale-110",
              )}
            />
            <span className="hidden lg:block font-medium">
              {settingsItem.label}
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
}

