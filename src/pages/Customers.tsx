import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Search, Phone, Mail, MessageSquare, Send, User, StickyNote, ExternalLink } from "lucide-react";
import { SiWhatsapp, SiFacebook, SiInstagram } from "react-icons/si";
import { Globe } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Layout } from "@/components/layout/Layout";
import type { Customer, CustomerComment, Conversation } from "@shared/schema";
import { Link, useLocation } from "wouter";

const CUSTOMERS_LIST_QUERY_KEY = "/api/customers/list";
const CUSTOMERS_DETAILS_QUERY_KEY = "/api/customers/details";

const platformIcons: Record<string, React.ElementType> = {
  whatsapp: SiWhatsapp,
  facebook: SiFacebook,
  instagram: SiInstagram,
  website: Globe,
  shopify: Globe,
};

const platformColors: Record<string, string> = {
  whatsapp: "bg-green-500",
  facebook: "bg-blue-600",
  instagram: "bg-purple-500",
  website: "bg-gray-500",
  shopify: "bg-green-600",
};

export default function CustomersPage() {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location, setLocation] = useLocation();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [newComment, setNewComment] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchQuery(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const searchParams = useMemo(() => {
    if (typeof window === "undefined") {
      return new URLSearchParams();
    }
    return new URLSearchParams(window.location.search);
  }, [location]);

  const deepLinkCustomerId = searchParams.get("customerId");
  const deepLinkConversationId = searchParams.get("conversationId");

  useEffect(() => {
    if (deepLinkCustomerId && deepLinkCustomerId !== selectedCustomerId) {
      setSelectedCustomerId(deepLinkCustomerId);
    }
  }, [deepLinkCustomerId, selectedCustomerId]);

  // Fetch customers list
  const { data: customers = [], isLoading: customersLoading, isFetching: customersFetching } = useQuery<Customer[]>({
    queryKey: [CUSTOMERS_LIST_QUERY_KEY, debouncedSearchQuery],
    queryFn: async () => {
      const url = debouncedSearchQuery
        ? `/api/customers?search=${encodeURIComponent(debouncedSearchQuery)}`
        : '/api/customers';
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch');
      return res.json();
    },
    placeholderData: (previousData) => previousData ?? [],
  });

  // Fetch selected customer details
  const { data: customerDetails, isLoading: detailsLoading } = useQuery<{
    customer: Customer;
    comments: CustomerComment[];
    conversations: Conversation[];
  }>({
    queryKey: [CUSTOMERS_DETAILS_QUERY_KEY, selectedCustomerId],
    queryFn: async () => {
      const res = await fetch(`/api/customers/${selectedCustomerId}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch');
      return res.json();
    },
    enabled: !!selectedCustomerId,
    placeholderData: (previousData) => previousData,
  });

  useEffect(() => {
    if (selectedCustomerId || customers.length === 0) {
      return;
    }

    const preferredFromDeepLink = deepLinkCustomerId
      ? customers.find((customer) => customer.id === deepLinkCustomerId)
      : null;

    setSelectedCustomerId(preferredFromDeepLink?.id ?? customers[0].id);
  }, [selectedCustomerId, customers, deepLinkCustomerId]);

  // Add comment mutation
  const addCommentMutation = useMutation({
    mutationFn: async (data: { customerId: string; content: string }) => {
      return apiRequest('POST', `/api/customers/${data.customerId}/comments`, { content: data.content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [CUSTOMERS_DETAILS_QUERY_KEY, selectedCustomerId] });
      setNewComment("");
      toast({
        title: isRTL ? "تمت الإضافة" : "Comment Added",
        description: isRTL ? "تم إضافة التعليق بنجاح" : "Your comment has been added successfully",
      });
    },
  });

  const handleAddComment = () => {
    if (!selectedCustomerId || !newComment.trim()) return;
    addCommentMutation.mutate({ customerId: selectedCustomerId, content: newComment.trim() });
  };

  const handleCustomerSelect = (customerId: string) => {
    setSelectedCustomerId(customerId);

    const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
    params.set("customerId", customerId);
    params.delete("conversationId");
    setLocation(`/customers?${params.toString()}`);
  };

  const buildConversationHref = (conversationId: string, customerId: string) =>
    `/conversations?conversationId=${encodeURIComponent(conversationId)}&customerId=${encodeURIComponent(customerId)}`;

  const sortedConversations = useMemo(() => {
    if (!customerDetails) {
      return [];
    }

    return [...customerDetails.conversations].sort((a, b) => {
      const aTs = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const bTs = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return bTs - aTs;
    });
  }, [customerDetails]);

  const primaryConversation = sortedConversations[0];
  const PlatformIcon = selectedCustomerId && customerDetails 
    ? platformIcons[customerDetails.customer.platform] || Globe 
    : Globe;

  return (
    <Layout title={isRTL ? 'العملاء' : 'Customers'}>
      <div className={`flex h-full ${isRTL ? 'flex-row-reverse' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
        {/* Customer List */}
        <div className="w-80 border-r flex flex-col bg-card">
          <div className="p-4 border-b">
            <div className="relative">
              <Search className={`absolute top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground ${isRTL ? 'right-3' : 'left-3'}`} />
              <Input
                placeholder={isRTL ? "ابحث باسم العميل أو رقمه" : "Search by customer name or phone"}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className={isRTL ? 'pr-10' : 'pl-10'}
                data-testid="input-search-customers"
              />
            </div>
          </div>
          <ScrollArea className="flex-1">
            {customersLoading ? (
              <div className="p-4 text-center text-muted-foreground">Loading...</div>
            ) : customers.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground">
                {isRTL ? 'لا يوجد عملاء' : 'No customers found'}
              </div>
            ) : (
              customers.map((customer) => {
                const Icon = platformIcons[customer.platform] || Globe;
                return (
                  <button
                    type="button"
                    key={customer.id}
                    onClick={() => handleCustomerSelect(customer.id)}
                    className={`p-4 border-b cursor-pointer hover-elevate w-[350px]  ${
                      selectedCustomerId === customer.id ? 'bg-accent' : ''
                    }`}
                    data-testid={`customer-item-${customer.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{customer.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium truncate">{customer.name}</span>
                          <div className={`w-4 h-4 rounded-full ${platformColors[customer.platform]} flex items-center justify-center`}>
                            <Icon className="h-2.5 w-2.5 text-white" />
                          </div>
                        </div>
                        {customer.phone && (
                          <p className="text-sm text-muted-foreground truncate">{customer.phone}</p>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </ScrollArea>
          <div className="px-4 py-2 border-t text-xs text-muted-foreground">
            {customersFetching
              ? (isRTL ? "يتم تحديث القائمة..." : "Updating list...")
              : (isRTL ? `${customers.length} عميل` : `${customers.length} customers`)}
          </div>
        </div>

        {/* Customer Details */}
        <div className="flex-1 flex flex-col">
          {!selectedCustomerId ? (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>{isRTL ? 'اختر عميل لعرض التفاصيل' : 'Select a customer to view details'}</p>
              </div>
            </div>
          ) : detailsLoading ? (
            <div className="flex-1 flex items-center justify-center">Loading...</div>
          ) : customerDetails ? (
            <ScrollArea className="flex-1">
              <div className="p-6 space-y-6">
                {/* Customer Info Card */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      {isRTL ? 'معلومات العميل' : 'Customer Information'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-16 w-16">
                        <AvatarFallback className="text-xl">
                          {customerDetails.customer.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h2 className="text-xl font-bold">{customerDetails.customer.name}</h2>
                        <Badge className={platformColors[customerDetails.customer.platform]}>
                          <PlatformIcon className="h-3 w-3 mr-1" />
                          {customerDetails.customer.platform}
                        </Badge>
                        <div className="mt-3">
                          {primaryConversation ? (
                            <Button asChild size="sm" className="rounded-xl">
                              <Link
                                href={buildConversationHref(primaryConversation.id, customerDetails.customer.id)}
                                data-testid="button-open-primary-conversation"
                              >
                                <ExternalLink className="h-4 w-4 mr-2" />
                                {isRTL ? "فتح أحدث محادثة" : "Open Latest Conversation"}
                              </Link>
                            </Button>
                          ) : (
                            <Button size="sm" className="rounded-xl" disabled>
                              {isRTL ? "لا توجد محادثة" : "No Conversation Yet"}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>

                    <Separator />

                    <div className="grid gap-3">
                      {customerDetails.customer.phone && (
                        <div className="flex items-center gap-2 text-sm">
                          <Phone className="h-4 w-4 text-muted-foreground" />
                          <span>{customerDetails.customer.phone}</span>
                        </div>
                      )}
                      {customerDetails.customer.email && (
                        <div className="flex items-center gap-2 text-sm">
                          <Mail className="h-4 w-4 text-muted-foreground" />
                          <span>{customerDetails.customer.email}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-sm">
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                        <span>{customerDetails.conversations.length} {isRTL ? 'محادثة' : 'conversations'}</span>
                      </div>
                    </div>

                    {customerDetails.customer.notes && (
                      <>
                        <Separator />
                        <div>
                          <h4 className="font-medium mb-2 flex items-center gap-2">
                            <StickyNote className="h-4 w-4" />
                            {isRTL ? 'ملاحظات' : 'Notes'}
                          </h4>
                          <p className="text-sm text-muted-foreground">{customerDetails.customer.notes}</p>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* Conversations Section */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MessageSquare className="h-5 w-5" />
                      {isRTL ? 'المحادثات' : 'Conversations'}
                      <Badge variant="secondary">{sortedConversations.length}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {sortedConversations.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        {isRTL ? "لا توجد محادثات لهذا العميل بعد." : "No conversations found for this customer yet."}
                      </p>
                    ) : (
                      sortedConversations.map((conversation) => {
                        const isHighlighted = deepLinkConversationId === conversation.id;
                        return (
                          <div
                            key={conversation.id}
                            className={`rounded-xl border p-3 ${isHighlighted ? "border-primary bg-primary/5" : "border-border bg-background"}`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="uppercase">
                                    {conversation.platform}
                                  </Badge>
                                  {conversation.updatedAt && (
                                    <span className="text-xs text-muted-foreground">
                                      {format(new Date(conversation.updatedAt), "MMM d, yyyy h:mm a")}
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm mt-2 text-muted-foreground truncate">
                                  {conversation.lastMessagePreview || (isRTL ? "لا توجد رسائل بعد" : "No messages yet")}
                                </p>
                              </div>
                              <Button asChild size="sm" variant="outline" className="shrink-0">
                                <Link
                                  href={buildConversationHref(conversation.id, customerDetails.customer.id)}
                                  data-testid={`button-open-conversation-${conversation.id}`}
                                >
                                  <ExternalLink className="h-4 w-4 mr-2" />
                                  {isRTL ? "فتح" : "Open"}
                                </Link>
                              </Button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </CardContent>
                </Card>

                {/* Comments Section */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MessageSquare className="h-5 w-5" />
                      {isRTL ? 'التعليقات' : 'Comments'}
                      <Badge variant="secondary">{customerDetails.comments.length}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Add Comment */}
                    <div className="flex gap-2">
                      <Textarea
                        placeholder={isRTL ? 'أضف تعليق...' : 'Add a comment...'}
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        className="min-h-[80px]"
                        data-testid="textarea-new-comment"
                      />
                    </div>
                    <Button 
                      onClick={handleAddComment}
                      disabled={!newComment.trim() || addCommentMutation.isPending}
                      className="w-full"
                      data-testid="button-add-comment"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      {isRTL ? 'إضافة تعليق' : 'Add Comment'}
                    </Button>

                    <Separator />

                    {/* Comments List */}
                    {customerDetails.comments.length === 0 ? (
                      <p className="text-center text-muted-foreground py-4">
                        {isRTL ? 'لا توجد تعليقات بعد' : 'No comments yet'}
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {customerDetails.comments.map((comment) => (
                          <div key={comment.id} className="p-3 bg-muted rounded-lg">
                            <p className="text-sm">{comment.content}</p>
                            <p className="text-xs text-muted-foreground mt-2">
                              {comment.createdAt && format(new Date(comment.createdAt), 'MMM d, yyyy h:mm a')}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </ScrollArea>
          ) : null}
        </div>
      </div>
    </Layout>
  );
}
