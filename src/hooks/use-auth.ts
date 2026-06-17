import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { UserRole } from "@shared/roles";

export type WorkspaceOption = {
  organizationId: string;
  storeId: string;
  role: string;
  organizationName: string | null;
  storeName: string | null;
};

export type AuthUser = {
  id: string;
  email: string | null;
  displayName: string | null;
  isActivated: boolean;
  role: UserRole;
  activeWorkspace: WorkspaceOption | null;
  workspaces: WorkspaceOption[];
};

async function fetchUser(): Promise<AuthUser | null> {
  const response = await fetch("/api/auth/user", {
    credentials: "include",
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`${response.status}: ${response.statusText}`);
  }

  return response.json();
}

async function logoutRequest(): Promise<void> {
  await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "include",
  });
}

export function useAuth() {
  const queryClient = useQueryClient();
  const { data: user, isLoading } = useQuery<AuthUser | null>({
    queryKey: ["/api/auth/user"],
    queryFn: fetchUser,
    retry: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const logoutMutation = useMutation({
    mutationFn: logoutRequest,
    onSettled: () => {
      queryClient.setQueryData(["/api/auth/user"], null);
      window.location.href = "/login";
    },
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    logout: logoutMutation.mutate,
    isLoggingOut: logoutMutation.isPending,
  };
}
