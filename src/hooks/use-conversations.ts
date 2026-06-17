import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";

type SendMessageInput = z.infer<typeof api.messages.sendManual.input>;
type SetAiModeInput = z.infer<typeof api.conversations.setAiMode.input>;
const DETAIL_POLL_INTERVAL_MS = 8000;

export function useConversations(platform?: string) {
  return useQuery({
    queryKey: [api.conversations.list.path, platform],
    queryFn: async () => {
      // Build query string manually or via helper if complex
      const path = api.conversations.list.path;
      const url = platform ? `${path}?platform=${platform}` : path;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch conversations");
      return api.conversations.list.responses[200].parse(await res.json());
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: [api.conversations.get.path, id],
    enabled: !!id,
    queryFn: async () => {
      if (!id) throw new Error("ID required");
      const url = buildUrl(api.conversations.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch conversation");
      return api.conversations.get.responses[200].parse(await res.json());
    },
    placeholderData: (previousData) => previousData,
    refetchInterval: () => (
      typeof document !== "undefined" && document.visibilityState === "visible"
        ? DETAIL_POLL_INTERVAL_MS
        : false
    ),
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: SendMessageInput) => {
      const res = await fetch(api.messages.sendManual.path, {
        method: api.messages.sendManual.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        const message =
          payload && typeof payload.message === "string" && payload.message.trim()
            ? payload.message
            : "Failed to send message";
        throw new Error(message);
      }
      return api.messages.sendManual.responses[200].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [api.conversations.get.path, variables.conversation_id],
      });
      queryClient.invalidateQueries({
        queryKey: [api.conversations.list.path],
      });
    },
  });
}

export function useSetConversationAiMode(id: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: SetAiModeInput) => {
      if (!id) throw new Error("Conversation ID is required");
      const url = buildUrl(api.conversations.setAiMode.path, { id });
      const res = await fetch(url, {
        method: api.conversations.setAiMode.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update AI mode");
      return api.conversations.setAiMode.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({
          queryKey: [api.conversations.get.path, id],
        });
      }
      queryClient.invalidateQueries({
        queryKey: [api.conversations.list.path],
      });
    },
  });
}
