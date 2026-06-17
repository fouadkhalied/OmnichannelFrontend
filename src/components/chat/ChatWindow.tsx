import { useState, useEffect, useRef } from "react";
import { useConversation, useSendMessage, useSetConversationAiMode } from "@/hooks/use-conversations";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Send, Bot, User, Radio, Smile, Paperclip, MoreVertical, CheckCircle2, XCircle, ChevronLeft, ExternalLink, Sparkles, Siren } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

interface ChatWindowProps {
  conversationId: string;
  onBackToList?: () => void;
}

export function ChatWindow({ conversationId, onBackToList }: ChatWindowProps) {
  const { data, isLoading } = useConversation(conversationId);
  const { mutate: sendMessage, isPending: isSending } = useSendMessage();
  const { mutate: setAiMode, isPending: isUpdatingAiMode } = useSetConversationAiMode(conversationId);
  const { t, isRTL } = useLanguage();
  const { toast } = useToast();
  const [input, setInput] = useState("");
  const [isGeneratingSuggestion, setIsGeneratingSuggestion] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [isEscalating, setIsEscalating] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [data?.messages]);

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim()) return;
    sendMessage(
      { conversation_id: conversationId, message: input },
      {
        onError: (error) => {
          const message = error instanceof Error ? error.message : "Failed to send message";
          toast({
            title: isRTL ? "تعذر الإرسال" : "Send failed",
            description: message,
            variant: "destructive",
          });
        },
      },
    );
    setInput("");
  };

  const handleOrderTemplateSend = (messageType: "confirmation" | "cancellation") => {
    if (isSending) return;
    sendMessage(
      {
        conversation_id: conversationId,
        message:
          messageType === "confirmation"
            ? confirmationMessage
            : cancellationMessage,
        messageType,
      },
      {
        onError: (error) => {
          const message = error instanceof Error ? error.message : "Failed to send message";
          toast({
            title: isRTL ? "تعذر الإرسال" : "Send failed",
            description: message,
            variant: "destructive",
          });
        },
      },
    );
  };

  const handleGenerateSuggestion = async () => {
    if (isGeneratingSuggestion) return;
    setIsGeneratingSuggestion(true);
    try {
      const res = await fetch(`/api/conversations/${encodeURIComponent(conversationId)}/assist-suggestions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error("Failed to generate suggestion");
      const payload = await res.json();
      setSuggestion(payload.suggestion ?? null);
    } catch {
      setSuggestion(null);
    } finally {
      setIsGeneratingSuggestion(false);
    }
  };

  const handleEscalate = async () => {
    if (isEscalating) return;
    setIsEscalating(true);
    try {
      await fetch("/api/escalations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          conversationId,
          queue: "support",
          reason: "manual_human_takeover",
          summary: data?.conversation.lastMessagePreview ?? "",
        }),
      });
      setAiMode({ aiMode: "human" });
    } finally {
      setIsEscalating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-card h-full">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="text-muted-foreground text-sm">Loading conversation...</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { conversation, customer, messages } = data;
  const aiMode = (conversation as any).aiMode ?? (customer.aiStatus === "paused" ? "human" : "auto");
  const confirmationMessage = t("confirmation_message", { name: customer.name });
  const cancellationMessage = t("cancellation_message", { name: customer.name });
  const customerHref = `/customers?customerId=${encodeURIComponent(customer.id)}&conversationId=${encodeURIComponent(conversation.id)}`;

  return (
    <div className="flex-1 flex flex-col h-full bg-muted/40 relative">
      {/* Header */}
      <div className="bg-card px-6 py-3 border-b border-border flex items-center justify-between shadow-sm z-20">
        <div className="flex items-center gap-4">
          {onBackToList && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onBackToList}
              className="h-8 w-8 md:hidden"
              data-testid="button-conversation-back"
            >
              <ChevronLeft className={cn("h-4 w-4", isRTL && "rotate-180")} />
            </Button>
          )}
          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground font-bold">
            {customer.name.charAt(0)}
          </div>
          <div>
            <h2 className="font-bold text-foreground flex items-center gap-2">
              {customer.name}
              <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] text-muted-foreground font-medium uppercase border border-border">
                {customer.platform}
              </span>
              {(conversation as any).escalationState && (conversation as any).escalationState !== "none" ? (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-[10px] text-amber-700 font-medium uppercase border border-amber-200">
                  {(conversation as any).escalationState}
                </span>
              ) : null}
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse"></span>
              {t("online")}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-muted px-2 py-1 rounded-full border border-border">
            <Bot className={cn("h-4 w-4", aiMode !== "human" ? "text-primary" : "text-muted-foreground")} />
            <div className="flex items-center gap-1">
              {[
                { key: "auto", label: "AUTO" },
                { key: "assist", label: "ASSIST" },
                { key: "human", label: "HUMAN" },
              ].map((mode) => (
                <Button
                  key={mode.key}
                  type="button"
                  variant={aiMode === mode.key ? "default" : "ghost"}
                  size="sm"
                  className="h-7 px-2 text-[10px] rounded-full"
                  onClick={() => setAiMode({ aiMode: mode.key as "auto" | "assist" | "human" })}
                  disabled={isUpdatingAiMode}
                >
                  {mode.label}
                </Button>
              ))}
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="hidden md:inline-flex gap-1"
            onClick={handleGenerateSuggestion}
            disabled={isGeneratingSuggestion}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isGeneratingSuggestion ? "..." : isRTL ? "اقتراح" : "Suggest"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="hidden md:inline-flex gap-1"
            onClick={handleEscalate}
            disabled={isEscalating}
          >
            <Siren className="h-3.5 w-3.5" />
            {isEscalating ? "..." : isRTL ? "تصعيد" : "Escalate"}
          </Button>
          <Button asChild variant="outline" size="sm" className="hidden md:inline-flex gap-2">
            <Link href={customerHref}>
              <ExternalLink className="h-3.5 w-3.5" />
              {isRTL ? "ملف العميل" : "Customer"}
            </Link>
          </Button>
          <Button asChild variant="ghost" size="icon" className="md:hidden">
            <Link href={customerHref} aria-label={isRTL ? "فتح ملف العميل" : "Open customer profile"}>
              <ExternalLink className="h-4 w-4" />
            </Link>
          </Button>
          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
            <MoreVertical className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Messages Area */}
      <div 
        className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4"
        style={{
          backgroundImage: "url('https://site-assets.fontawesome.com/releases/v6.5.1/svgs/solid/message-lines.svg')",
          backgroundSize: "200px",
          backgroundBlendMode: "soft-light",
          backgroundColor: "hsl(var(--muted))",
        }}
        ref={scrollRef}
      >
        <div className="text-center my-6">
          <span className="bg-card/80 backdrop-blur-sm px-4 py-1 rounded-full text-xs text-muted-foreground shadow-sm border border-border/60">
            Today
          </span>
        </div>

        {messages.map((msg) => {
          const isOutbound = msg.direction === "outbound" || msg.direction === "manual" || msg.direction === "broadcast" || msg.direction === "ai";
          const isAi = msg.direction === "ai";
          const isBroadcast = msg.direction === "broadcast";
          const attachments = Array.isArray((msg as any).attachments) ? (msg as any).attachments : [];
          const hasAttachments = attachments.length > 0;
          const normalizedContent = String(msg.content ?? "").trim().toLowerCase();
          const shouldHidePlaceholderText =
            hasAttachments &&
            (normalizedContent === "customer sent an image." ||
              normalizedContent === "customer sent a video." ||
              normalizedContent === "customer sent a document." ||
              normalizedContent === "voice note received. transcription unavailable in current session.");
          
          return (
            <div
              key={msg.id}
              className={cn(
                "flex w-full",
                isOutbound ? "justify-end" : "justify-start"
              )}
            >
              <div className={cn(
                "max-w-[80%] md:max-w-[60%] flex gap-2",
                isOutbound ? "flex-row-reverse" : "flex-row"
              )}>
                {/* Avatar */}
                <div className="flex-shrink-0 mt-auto">
                  {isOutbound ? (
                    isAi ? (
                      <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                        <Bot className="h-3.5 w-3.5 text-primary" />
                      </div>
                    ) : (
                      <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                    )
                  ) : (
                    <div className="h-6 w-6 rounded-full bg-card border border-border flex items-center justify-center">
                      <span className="text-[10px] font-bold text-muted-foreground">{customer.name.charAt(0)}</span>
                    </div>
                  )}
                </div>

                {/* Bubble */}
                <div className={cn(
                  "relative px-4 py-2.5 rounded-2xl text-sm shadow-sm",
                  isOutbound 
                    ? isAi 
                      ? "bg-card border border-primary/20 text-foreground rounded-br-none" 
                      : isBroadcast
                        ? "bg-amber-50 border border-amber-200 text-amber-900 rounded-br-none dark:bg-amber-500/15 dark:border-amber-500/30 dark:text-amber-200"
                        : "bg-primary text-primary-foreground rounded-br-none"
                    : "bg-card border border-border text-foreground rounded-bl-none"
                )}>
                  {isBroadcast && (
                    <div className="flex items-center gap-1 mb-1 text-[10px] font-bold text-amber-600 uppercase tracking-wider dark:text-amber-300">
                      <Radio className="h-3 w-3" /> Broadcast
                    </div>
                  )}
                  {isAi && (
                    <div className="flex items-center gap-1 mb-1 text-[10px] font-bold text-primary uppercase tracking-wider">
                      <Bot className="h-3 w-3" /> AI Assistant
                    </div>
                  )}
                  
                  {attachments.map((attachment: any) => {
                    if (!attachment?.url) return null;
                    if (attachment.mediaType === "image") {
                      return (
                        <img
                          key={attachment.id}
                          src={attachment.url}
                          alt={attachment.caption || "WhatsApp image"}
                          className="mb-2 max-h-72 w-auto rounded-lg border border-border object-contain"
                        />
                      );
                    }
                    if (attachment.mediaType === "video") {
                      return (
                        <video
                          key={attachment.id}
                          src={attachment.url}
                          controls
                          className="mb-2 max-h-72 w-full rounded-lg border border-border bg-black"
                        />
                      );
                    }
                    if (attachment.mediaType === "audio") {
                      return (
                        <audio
                          key={attachment.id}
                          src={attachment.url}
                          controls
                          className="mb-2 min-w-[300px] w-[300px] min-w-[300px]! w-[300px]!"
                        />
                      );
                    }
                    return (
                      <a
                        key={attachment.id}
                        href={attachment.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mb-2 block text-xs underline"
                      >
                        Download attachment
                      </a>
                    );
                  })}

                  {!shouldHidePlaceholderText ? (
                    <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  ) : null}
                  
                  <div className={cn(
                    "text-[10px] mt-1 flex items-center gap-1 opacity-70",
                    isOutbound && !isAi && !isBroadcast ? "text-primary-foreground" : "text-muted-foreground",
                    "justify-end"
                  )}>
                    {format(new Date(msg.createdAt || Date.now()), "h:mm a")}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {suggestion ? (
        <div className="mx-4 mb-2 rounded-xl border border-primary/25 bg-primary/5 p-3 text-xs">
          <div className="mb-1 flex items-center gap-1 font-medium text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            {isRTL ? "اقتراح الذكاء الاصطناعي" : "AI Suggestion"}
          </div>
          <p className="leading-relaxed whitespace-pre-wrap">{suggestion}</p>
        </div>
      ) : null}

      {/* Input Area */}
      <div className="bg-card p-4 border-t border-border z-20">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handleOrderTemplateSend("confirmation")}
            disabled={isSending}
            className="rounded-full"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {t("send_confirmation")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handleOrderTemplateSend("cancellation")}
            disabled={isSending}
            className="rounded-full"
          >
            <XCircle className="h-4 w-4 text-rose-600" />
            {t("send_cancellation")}
          </Button>
        </div>
        <form onSubmit={handleSend} className="flex items-end gap-2 bg-muted p-2 rounded-2xl border border-border focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition-all shadow-sm">
          <Button type="button" size="icon" variant="ghost" className="text-muted-foreground hover:text-primary rounded-full h-10 w-10 flex-shrink-0">
            <Smile className="h-5 w-5" />
          </Button>
          <Button type="button" size="icon" variant="ghost" className="text-muted-foreground hover:text-primary rounded-full h-10 w-10 flex-shrink-0">
            <Paperclip className="h-5 w-5" />
          </Button>
          
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={t("type_message")}
            className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-2.5 min-h-[44px] max-h-32 text-sm"
            rows={1}
          />

          <Button 
            type="submit" 
            disabled={!input.trim() || isSending}
            className={cn(
              "h-10 w-10 rounded-xl flex-shrink-0 transition-all duration-200",
              input.trim() 
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:scale-105 active:scale-95" 
                : "bg-muted text-muted-foreground"
            )}
          >
            {isSending ? (
              <div className="h-4 w-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
            ) : (
              <Send className={cn("h-5 w-5", isRTL && "rtl-flip")} />
            )}
          </Button>
        </form>
        <div className="text-center mt-2">
          <p className="text-[10px] text-muted-foreground">
            Press <kbd className="px-1 py-0.5 bg-muted border border-border rounded text-muted-foreground font-sans">Enter</kbd> to send
          </p>
        </div>
      </div>
    </div>
  );
}
