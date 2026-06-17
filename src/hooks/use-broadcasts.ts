import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";

type CreateBroadcastInput = z.infer<typeof api.broadcasts.create.input>;

export function useBroadcasts() {
  return useQuery({
    queryKey: [api.broadcasts.list.path],
    queryFn: async () => {
      const res = await fetch(api.broadcasts.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch broadcasts");
      return api.broadcasts.list.responses[200].parse(await res.json());
    },
  });
}

export function useBroadcastStats(id: string) {
  return useQuery({
    queryKey: [api.broadcasts.getStats.path, id],
    queryFn: async () => {
      const url = buildUrl(api.broadcasts.getStats.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch broadcast stats");
      return api.broadcasts.getStats.responses[200].parse(await res.json());
    },
  });
}

export function useCreateBroadcast() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateBroadcastInput) => {
      const res = await fetch(api.broadcasts.create.path, {
        method: api.broadcasts.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create broadcast");
      return api.broadcasts.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.broadcasts.list.path] });
    },
  });
}
