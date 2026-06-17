import { ConversationWithCustomer } from "@shared/schema";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { MessageSquare, Instagram, Facebook, Store, Globe, Search } from "lucide-react";

interface ChatListProps {
  conversations: ConversationWithCustomer[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  searchTerm: string;
  onSearchTermChange: (value: string) => void;
  className?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
}

const PlatformIcon = ({ platform }: { platform: string }) => {
  switch (platform) {
    case 'whatsapp':
      return <div className="h-4 w-4 rounded-full bg-[#25D366] flex items-center justify-center"><MessageSquare className="h-2.5 w-2.5 text-white" /></div>;
    case 'instagram':
      return <div className="h-4 w-4 rounded-full bg-[#E1306C] flex items-center justify-center"><Instagram className="h-2.5 w-2.5 text-white" /></div>;
    case 'facebook':
      return <div className="h-4 w-4 rounded-full bg-[#1877F2] flex items-center justify-center"><Facebook className="h-2.5 w-2.5 text-white" /></div>;
    case 'shopify':
      return <div className="h-4 w-4 rounded-full bg-emerald-600 flex items-center justify-center"><Store className="h-2.5 w-2.5 text-white" /></div>;
    case 'website':
      return <div className="h-4 w-4 rounded-full bg-slate-500 flex items-center justify-center"><Globe className="h-2.5 w-2.5 text-white" /></div>;
    default:
      return <div className="h-4 w-4 rounded-full bg-gray-400 flex items-center justify-center"><MessageSquare className="h-2.5 w-2.5 text-white" /></div>;
  }
};

export function ChatList({
  conversations,
  selectedId,
  onSelect,
  searchTerm,
  onSearchTermChange,
  className,
  searchPlaceholder = "Search conversations...",
  emptyLabel = "No conversations found.",
}: ChatListProps) {
  return (
    <div className={cn("flex flex-col h-full bg-card border-r border-border overflow-y-auto w-full md:w-80", className)}>
      <div className="p-4 border-b border-border sticky top-0 bg-card z-10">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => onSearchTermChange(event.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-lg border border-border bg-muted py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            data-testid="input-conversations-search"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-sm text-muted-foreground">
            {emptyLabel}
          </div>
        ) : (
          conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => onSelect(conv.id)}
              className={cn(
                "flex items-start p-4 cursor-pointer hover:bg-muted/60 transition-colors border-b border-border/40",
                selectedId === conv.id && "bg-primary/10 hover:bg-primary/15 border-l-4 border-l-primary"
              )}
            >
              <div className="relative flex-shrink-0">
                <div className="h-12 w-12 rounded-full bg-gradient-to-br from-muted to-muted/80 flex items-center justify-center text-muted-foreground font-bold text-lg">
                  {conv.customerName.charAt(0)}
                </div>
                <div className="absolute -bottom-1 -right-1 ring-2 ring-white rounded-full">
                  <PlatformIcon platform={conv.platform} />
                </div>
              </div>

              <div className="ml-3 rtl:mr-3 rtl:ml-0 flex-1 min-w-0">
                <div className="flex justify-between items-baseline mb-1">
                  <h3 className={cn("text-sm font-semibold truncate", selectedId === conv.id ? "text-primary" : "text-foreground")}>
                    {conv.customerName}
                  </h3>
                  {conv.updatedAt && (
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {format(new Date(conv.updatedAt), "HH:mm")}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate font-medium">
                  {conv.lastMessagePreview || "No messages yet"}
                </p>
              </div>

              {conv.unreadCount !== null && conv.unreadCount! > 0 && (
                <div className="ml-2 rtl:mr-2 rtl:ml-0 h-5 min-w-[1.25rem] px-1 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                  {conv.unreadCount}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
