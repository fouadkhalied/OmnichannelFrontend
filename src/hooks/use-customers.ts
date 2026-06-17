import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

export function useToggleAi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "active" | "paused" }) => {
      const url = buildUrl(api.customers.toggleAi.path, { id });
      const res = await fetch(url, {
        method: api.customers.toggleAi.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ai_status: status }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to toggle AI");
      return api.customers.toggleAi.responses[200].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      // Invalidate specific conversation which usually holds customer data too
      queryClient.invalidateQueries({
        queryKey: [api.conversations.get.path],
      });
      queryClient.invalidateQueries({
        queryKey: [api.conversations.list.path],
      });
    },
  });
}
