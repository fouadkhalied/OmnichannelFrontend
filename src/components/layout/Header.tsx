import { useState } from "react";
import { useLanguage } from "@/hooks/use-language";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Globe, Bell, Moon, Sun, LogOut } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export function Header({ title }: { title: string }) {
  const { toggleLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const queryClient = useQueryClient();
  const { user, logout } = useAuth();
  const [isSwitchingWorkspace, setIsSwitchingWorkspace] = useState(false);

  const workspaceValue = user?.activeWorkspace
    ? `${user.activeWorkspace.organizationId}::${user.activeWorkspace.storeId}`
    : "";

  const userInitials = (() => {
    const source = user?.displayName || user?.email || "User";
    return source
      .split(" ")
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase();
  })();

  const handleWorkspaceChange = async (value: string) => {
    const [organizationId, storeId] = value.split("::");
    if (!organizationId || !storeId) return;

    setIsSwitchingWorkspace(true);
    try {
      const response = await fetch("/api/auth/workspace/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ organizationId, storeId }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload) {
        return;
      }

      queryClient.setQueryData(["/api/auth/user"], payload);
    } finally {
      setIsSwitchingWorkspace(false);
    }
  };

  return (
    <header className="h-16 border-b border-border bg-card px-6 flex items-center justify-between sticky top-0 z-10">
      <h1 className="text-xl font-bold text-foreground">{title}</h1>
      
      <div className="flex items-center space-x-4 rtl:space-x-reverse">
        {user && !user.isActivated ? (
          <span className="rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
            Pending activation
          </span>
        ) : null}

        {user && user.workspaces.length > 1 ? (
          <select
            className="h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none"
            value={workspaceValue}
            onChange={(event) => handleWorkspaceChange(event.target.value)}
            disabled={isSwitchingWorkspace}
          >
            {user.workspaces.map((workspace) => (
              <option
                key={`${workspace.organizationId}:${workspace.storeId}`}
                value={`${workspace.organizationId}::${workspace.storeId}`}
              >
                {(workspace.storeName ?? workspace.storeId) +
                  " - " +
                  (workspace.organizationName ?? workspace.organizationId)}
              </option>
            ))}
          </select>
        ) : null}

        <button className="p-2 text-muted-foreground hover:bg-muted rounded-full transition-colors relative">
          <Bell className="h-5 w-5" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-red-500 rounded-full border border-white"></span>
        </button>

        <Button
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          className="rounded-full border-border hover:border-primary/50 hover:text-primary transition-all"
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        <Button 
          variant="outline" 
          onClick={toggleLanguage}
          className="flex items-center gap-2 rounded-full border-border hover:border-primary/50 hover:text-primary transition-all"
        >
          <Globe className="h-4 w-4" />
          <span>{t("toggle_language")}</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => logout()}
          className="rounded-full border-border hover:border-primary/50 hover:text-primary transition-all"
        >
          <LogOut className="h-4 w-4" />
        </Button>
        
        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-purple-500 text-white flex items-center justify-center text-sm font-bold shadow-md ring-2 ring-white cursor-pointer">
          {userInitials}
        </div>
      </div>
    </header>
  );
}
