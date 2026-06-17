import { useState, useEffect, useMemo, useRef, useDeferredValue } from "react";
import { Layout } from "@/components/layout/Layout";
import { ChatList } from "@/components/chat/ChatList";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { useConversations } from "@/hooks/use-conversations";
import { useLanguage } from "@/hooks/use-language";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { MessageSquare, Instagram, Facebook, Store, Globe } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { getSocket } from "@/lib/socket";
import { cn } from "@/lib/utils";
import { useLocation } from "wouter";

const KNOWN_PLATFORM_FILTERS = new Set(["whatsapp", "instagram", "facebook", "shopify", "website"]);

export default function ConversationsPage() {
  const { data: conversations, isLoading } = useConversations();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { t } = useLanguage();
  const [platformFilter, setPlatformFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const queryClient = useQueryClient();
  const [location] = useLocation();
  const deferredSearchTerm = useDeferredValue(searchTerm.trim().toLowerCase());
  const hasAppliedDeepLink = useRef(false);

  const queryParams = useMemo(() => {
    if (typeof window === "undefined") {
      return new URLSearchParams();
    }
    return new URLSearchParams(window.location.search);
  }, [location]);
  const deepLinkConversationId = queryParams.get("conversationId");
  const deepLinkCustomerId = queryParams.get("customerId");

  const filteredConversations = useMemo(() => {
    if (!conversations) {
      return [];
    }

    const byPlatform = platformFilter === "all"
      ? conversations
      : conversations.filter((conv) => conv.platform === platformFilter);

    if (!deferredSearchTerm) {
      return byPlatform;
    }

    return byPlatform.filter((conv) => {
      const haystack = `${conv.customerName} ${conv.lastMessagePreview ?? ""} ${conv.customerId}`.toLowerCase();
      return haystack.includes(deferredSearchTerm);
    });
  }, [conversations, platformFilter, deferredSearchTerm]);

  useEffect(() => {
    if (hasAppliedDeepLink.current || !conversations?.length) {
      return;
    }

    let preferredConversation = deepLinkConversationId
      ? conversations.find((conv) => conv.id === deepLinkConversationId)
      : undefined;

    if (!preferredConversation && deepLinkCustomerId) {
      preferredConversation = conversations.find((conv) => conv.customerId === deepLinkCustomerId);
    }

    if (preferredConversation) {
      setSelectedId(preferredConversation.id);
      if (KNOWN_PLATFORM_FILTERS.has(preferredConversation.platform)) {
        setPlatformFilter(preferredConversation.platform);
      }
    }

    hasAppliedDeepLink.current = true;
  }, [conversations, deepLinkConversationId, deepLinkCustomerId]);

  // Select first conversation by default on load
  useEffect(() => {
    if (filteredConversations.length === 0) {
      if (selectedId !== null) {
        setSelectedId(null);
      }
      return;
    }

    const stillVisible = filteredConversations.some((conv) => conv.id === selectedId);
    if (!selectedId || !stillVisible) {
      setSelectedId(filteredConversations[0].id);
    }
  }, [filteredConversations, selectedId]);

  useEffect(() => {
    const socket = getSocket();

    const handleRealtimeConversationEvent = (payload?: { conversationId?: string }) => {
      queryClient.invalidateQueries({ queryKey: [api.conversations.list.path] });
      if (payload?.conversationId) {
        queryClient.invalidateQueries({
          queryKey: [api.conversations.get.path, payload.conversationId],
        });
      }
    };

    socket.on("new_message", handleRealtimeConversationEvent);
    socket.on("conversation_update", handleRealtimeConversationEvent);

    return () => {
      socket.off("new_message", handleRealtimeConversationEvent);
      socket.off("conversation_update", handleRealtimeConversationEvent);
    };
  }, [queryClient]);

  const showMobileList = !selectedId;
  const emptyConversationsLabel = deferredSearchTerm
    ? "No conversations match your search."
    : "No conversations available for this filter.";

  return (
    <Layout title={t("conversations")}>
      <div className="flex h-[calc(100vh-8rem)] bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
        {isLoading ? (
          <div className="w-full h-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <>
            <div className={cn(
              "flex flex-col w-full md:w-80 border-r border-border bg-card",
              showMobileList ? "flex" : "hidden md:flex",
            )}>
              <div className="p-3 border-b border-border">
                <ToggleGroup
                  type="single"
                  value={platformFilter}
                  onValueChange={(value) => value && setPlatformFilter(value)}
                  variant="outline"
                  size="sm"
                  className="flex flex-wrap justify-start gap-2"
                >
                  <ToggleGroupItem value="all" className="gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide">All</span>
                  </ToggleGroupItem>
                  <ToggleGroupItem value="whatsapp">
                    <MessageSquare className="h-4 w-4 text-[#25D366]" />
                    <span className="text-xs font-medium">WhatsApp</span>
                  </ToggleGroupItem>
                  <ToggleGroupItem value="instagram">
                    <Instagram className="h-4 w-4 text-[#E1306C]" />
                    <span className="text-xs font-medium">Instagram</span>
                  </ToggleGroupItem>
                  <ToggleGroupItem value="facebook">
                    <Facebook className="h-4 w-4 text-[#1877F2]" />
                    <span className="text-xs font-medium">Messenger</span>
                  </ToggleGroupItem>
                  <ToggleGroupItem value="shopify">
                    <Store className="h-4 w-4 text-emerald-600" />
                    <span className="text-xs font-medium">Shopify</span>
                  </ToggleGroupItem>
                  <ToggleGroupItem value="website">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    <span className="text-xs font-medium">Website</span>
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
              <ChatList 
                conversations={filteredConversations} 
                selectedId={selectedId} 
                onSelect={setSelectedId}
                searchTerm={searchTerm}
                onSearchTermChange={setSearchTerm}
                searchPlaceholder={t("search")}
                emptyLabel={emptyConversationsLabel}
                className="flex-1 border-r-0"
              />
            </div>
            
            <div className={cn("flex-1 h-full", selectedId ? "block" : "hidden md:block")}>
              {selectedId ? (
                <ChatWindow
                  conversationId={selectedId}
                  onBackToList={() => setSelectedId(null)}
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground bg-muted/40">
                  <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
                    <MessageSquare className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <p className="font-medium">Select a conversation to start chatting</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
