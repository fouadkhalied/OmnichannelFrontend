import { useEffect, useMemo, useState } from "react";
import { SettingsShell } from "./settings/SettingsShell";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Sparkles, FileText, Upload, Bot, Database, RefreshCcw } from "lucide-react";

type KnowledgeDbSnapshot = {
  summary: {
    totalDocuments: number;
    activeDocuments: number;
    archivedDocuments: number;
    totalChunks: number;
    totalEmbeddings: number;
    sourceTypeCounts: Array<{
      sourceType: string;
      count: number;
    }>;
  };
  documents: Array<{
    id: string;
    title: string;
    sourceType: string;
    status: string;
    language: string;
    updatedAt: string | null;
    chunkCount: number;
  }>;
  chunks: Array<{
    id: string;
    documentId: string;
    sourceType: string;
    externalId: string | null;
    customerId: string | null;
    language: string;
    productAvailability: boolean;
    createdAt: string | null;
    text: string;
    textPreview: string;
  }>;
};

type CategoryIntentEntry = {
  key: string;
  queryTokens: string[];
  productTokens: string[];
};

const DEFAULT_CATEGORY_INTENTS: CategoryIntentEntry[] = [
  {
    key: "necklace",
    queryTokens: ["necklace", "necklaces", "neckelos", "necklos", "سلسلة", "سلسله", "سلاسل", "السلاسل", "قلادة", "قلاده", "قلادات"],
    productTokens: ["necklace", "necklaces", "pendant", "chain"],
  },
  {
    key: "bracelet",
    queryTokens: ["bracelet", "bracelets", "bangle", "سوار", "اسوره", "اساور"],
    productTokens: ["bracelet", "bracelets", "bangle", "charm"],
  },
  {
    key: "shorts",
    queryTokens: ["short", "shorts", "شورت", "شورتات"],
    productTokens: ["short", "shorts"],
  },
];

export default function SettingsPage() {
  const { isRTL } = useLanguage();
  const { toast } = useToast();
  const [aiApiKey, setAiApiKey] = useState("");
  const [openAiApiKey, setOpenAiApiKey] = useState("");
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [deepseekApiKey, setDeepseekApiKey] = useState("");
  const [autoResponseEnabled, setAutoResponseEnabled] = useState(true);
  const [bufferSeconds, setBufferSeconds] = useState(20);
  const [businessHoursMessage, setBusinessHoursMessage] = useState(
    isRTL ? "أهلاً بك! كيف يمكنني مساعدتك اليوم؟" : "Welcome! How can I help you today?"
  );
  const [supportModeratorNumbers, setSupportModeratorNumbers] = useState("");
  const [productCategoryIntentsJson, setProductCategoryIntentsJson] = useState(
    JSON.stringify(DEFAULT_CATEGORY_INTENTS, null, 2),
  );
  const [playbookFile, setPlaybookFile] = useState<File | null>(null);
  const [playbookName, setPlaybookName] = useState("sales_playbook_v2.pdf");
  const [playbookText, setPlaybookText] = useState("");
  const [testPrompt, setTestPrompt] = useState("");
  const [testResponse, setTestResponse] = useState("");
  const [testMeta, setTestMeta] = useState<{ provider: string; model?: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [testPhoneNumber, setTestPhoneNumber] = useState("");
  const [isSendingTestMessage, setIsSendingTestMessage] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [knowledgeDb, setKnowledgeDb] = useState<KnowledgeDbSnapshot | null>(null);
  const [isLoadingKnowledgeDb, setIsLoadingKnowledgeDb] = useState(false);
  const [knowledgeActionKey, setKnowledgeActionKey] = useState<string | null>(null);
  const [newChunkDocumentId, setNewChunkDocumentId] = useState("");
  const [newChunkText, setNewChunkText] = useState("");
  const [newChunkSourceType, setNewChunkSourceType] = useState("faq");
  const [editingChunkId, setEditingChunkId] = useState<string | null>(null);
  const [editingChunkText, setEditingChunkText] = useState("");
  const [editingChunkSourceType, setEditingChunkSourceType] = useState("faq");

  const playbookWordCount = useMemo(() => {
    const trimmed = playbookText.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [playbookText]);

  const isPlaybookValid = playbookWordCount >= 500 && playbookWordCount <= 10000;

  useEffect(() => {
    let isActive = true;

    const loadSettings = async () => {
      try {
        const [settingsResponse, policiesResponse] = await Promise.all([
          fetch("/api/settings", { credentials: "include" }),
          fetch("/api/escalations/policies", { credentials: "include" }),
        ]);
        if (!settingsResponse.ok) {
          throw new Error("Failed to load settings");
        }
        const data = await settingsResponse.json();
        if (!isActive) return;

        setAiApiKey(data.aiApiKey ?? "");
        setOpenAiApiKey(data.openAiApiKey ?? "");
        setGeminiApiKey(data.geminiApiKey ?? "");
        setDeepseekApiKey(data.deepseekApiKey ?? "");
        setAutoResponseEnabled(data.autoResponseEnabled ?? true);
        setBufferSeconds(typeof data.bufferSeconds === "number" ? data.bufferSeconds : 20);
        setBusinessHoursMessage(
          data.businessHoursMessage ??
            (isRTL ? "أهلاً بك! كيف يمكنني مساعدتك اليوم؟" : "Welcome! How can I help you today?")
        );
        setProductCategoryIntentsJson(
          JSON.stringify(
            Array.isArray(data.productCategoryIntents) && data.productCategoryIntents.length
              ? data.productCategoryIntents
              : DEFAULT_CATEGORY_INTENTS,
            null,
            2,
          ),
        );
        setPlaybookText(data.playbookText ?? "");
        if (data.playbookFileName) {
          setPlaybookName(data.playbookFileName);
        }

        if (policiesResponse.ok) {
          const policiesPayload = await policiesResponse.json().catch(() => ({ policies: [] }));
          const supportPolicy = Array.isArray(policiesPayload?.policies)
            ? policiesPayload.policies.find((policy: any) => policy.queue === "support")
            : null;
          setSupportModeratorNumbers(
            Array.isArray(supportPolicy?.moderatorPhones)
              ? supportPolicy.moderatorPhones.join(", ")
              : "",
          );
        }
      } catch (error) {
        if (!isActive) return;
        toast({
          title: isRTL ? "تعذر التحميل" : "Failed to load",
          description: isRTL ? "تعذر تحميل إعداداتك." : "Unable to load your settings.",
          variant: "destructive",
        });
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    loadSettings();

    return () => {
      isActive = false;
    };
  }, [isRTL, toast]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === "application/pdf") {
      setPlaybookFile(file);
      setPlaybookName(file.name);
      toast({
        title: isRTL ? "تم رفع الملف" : "File Uploaded",
        description: isRTL ? "تم رفع الملف بنجاح" : "Your playbook has been uploaded successfully",
      });
    } else if (file) {
      toast({
        title: isRTL ? "خطأ" : "Error",
        description: isRTL ? "يرجى اختيار ملف PDF" : "Please select a PDF file",
        variant: "destructive",
      });
    }
  };

  const handleTryAgent = async () => {
    if (!testPrompt.trim()) {
      toast({
        title: isRTL ? "أدخل رسالة" : "Add a message",
        description: isRTL ? "يرجى كتابة رسالة لاختبار المساعد" : "Please type a prompt to test the AI agent",
        variant: "destructive",
      });
      return;
    }
    if (playbookText.trim() && !isPlaybookValid) {
      toast({
        title: isRTL ? "عدد الكلمات غير صحيح" : "Invalid word count",
        description: isRTL
          ? "يجب أن يكون دليل المبيعات بين 500 و 10000 كلمة."
          : "Playbook must be between 500 and 10000 words.",
        variant: "destructive",
      });
      return;
    }

    setIsTesting(true);
    setTestResponse("");
    setTestMeta(null);

    try {
      const apiKeys = {
        ...(aiApiKey.trim() ? { aiApiKey: aiApiKey.trim() } : {}),
        ...(openAiApiKey.trim() ? { openAiApiKey: openAiApiKey.trim() } : {}),
        ...(geminiApiKey.trim() ? { geminiApiKey: geminiApiKey.trim() } : {}),
        ...(deepseekApiKey.trim() ? { deepseekApiKey: deepseekApiKey.trim() } : {}),
      };

      const response = await fetch("/api/ai/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          prompt: testPrompt.trim(),
          playbookText: playbookText.trim() ? playbookText.trim() : undefined,
          apiKeys: Object.keys(apiKeys).length ? apiKeys : undefined,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.message || "Failed to test AI agent");
      }

      setTestResponse(payload.reply ?? "");
      setTestMeta({
        provider: payload.provider ?? "ai",
        model: payload.model,
      });

      toast({
        title: isRTL ? "تم الإرسال" : "Sent",
        description: isRTL ? "تم إرسال الرسالة لاختبار المساعد" : "Your message has been sent to the AI agent",
      });
    } catch (error) {
      toast({
        title: isRTL ? "تعذر الاختبار" : "Test failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "حدث خطأ أثناء تجربة المساعد."
              : "Something went wrong while testing the AI agent.",
        variant: "destructive",
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = async () => {
    if (!isPlaybookValid) {
      toast({
        title: isRTL ? "عدد الكلمات غير صحيح" : "Invalid word count",
        description: isRTL
          ? "يجب أن يكون دليل المبيعات بين 500 و 10000 كلمة."
          : "Playbook must be between 500 and 10000 words.",
        variant: "destructive",
      });
      return;
    }

    try {
      const parsedCategoryIntents = JSON.parse(productCategoryIntentsJson || "[]");
      if (!Array.isArray(parsedCategoryIntents)) {
        throw new Error("Product category intents must be a JSON array.");
      }
      const isValidIntentsShape = parsedCategoryIntents.every((item) =>
        item &&
        typeof item === "object" &&
        typeof item.key === "string" &&
        item.key.trim().length > 0 &&
        Array.isArray(item.queryTokens) &&
        item.queryTokens.every((token: unknown) => typeof token === "string" && token.trim().length > 0) &&
        Array.isArray(item.productTokens) &&
        item.productTokens.every((token: unknown) => typeof token === "string" && token.trim().length > 0),
      );
      if (!isValidIntentsShape) {
        throw new Error("Each intent must include: key, queryTokens[], productTokens[].");
      }

      const payload = {
        aiApiKey: aiApiKey.trim() ? aiApiKey.trim() : null,
        openAiApiKey: openAiApiKey.trim() ? openAiApiKey.trim() : null,
        geminiApiKey: geminiApiKey.trim() ? geminiApiKey.trim() : null,
        deepseekApiKey: deepseekApiKey.trim() ? deepseekApiKey.trim() : null,
        autoResponseEnabled,
        bufferSeconds: Math.max(5, Math.min(120, Math.round(bufferSeconds || 20))),
        businessHoursMessage,
        productCategoryIntents: parsedCategoryIntents,
        playbookText,
        playbookFileName: playbookName,
      };

      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Failed to save settings");
      }

      await fetch("/api/escalations/policies/support", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          moderatorPhones: supportModeratorNumbers
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean),
        }),
      }).catch(() => null);

      toast({
        title: isRTL ? "تم الحفظ" : "Saved",
        description: isRTL ? "تم حفظ إعدادات الذكاء الاصطناعي" : "AI settings have been saved successfully",
      });
    } catch (error) {
      toast({
        title: isRTL ? "خطأ" : "Error",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "تعذر حفظ الإعدادات."
              : "Failed to save settings.",
        variant: "destructive",
      });
    }
  };

  const handleSendTestMessage = async () => {
    const phone = testPhoneNumber.trim();
    if (!phone) {
      toast({
        title: isRTL ? "أدخل الرقم" : "Enter phone",
        description: isRTL ? "يرجى إدخال رقم الهاتف لإرسال رسالة اختبار." : "Please enter a phone number to send a test message.",
        variant: "destructive",
      });
      return;
    }

    setIsSendingTestMessage(true);
    try {
      const response = await fetch("/api/whatsapp/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ phone }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.message || "Failed to send test message");
      }

      const status = payload?.status || "sent";
      toast({
        title: isRTL ? "تم الإرسال" : "Sent",
        description:
          status === "pending"
            ? isRTL
              ? "تعذر الإرسال الآن. تأكد من ربط واتساب ثم أعد المحاولة."
              : "Not connected yet. Link WhatsApp and try again."
            : isRTL
              ? "تم إرسال رسالة اختبار عبر واتساب."
              : "Test WhatsApp message sent successfully.",
      });
    } catch (error) {
      toast({
        title: isRTL ? "تعذر الإرسال" : "Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "حدث خطأ أثناء إرسال رسالة الاختبار."
              : "Something went wrong while sending the test message.",
        variant: "destructive",
      });
    } finally {
      setIsSendingTestMessage(false);
    }
  };

  const loadKnowledgeDb = async (silent = false) => {
    if (!silent) {
      setIsLoadingKnowledgeDb(true);
    }
    try {
      const response = await fetch("/api/ai/knowledge/db?limit=20", {
        credentials: "include",
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.message || "Failed to load knowledge DB");
      }

      const snapshot = payload as KnowledgeDbSnapshot;
      setKnowledgeDb(snapshot);
      if (!newChunkDocumentId && snapshot.documents.length > 0) {
        setNewChunkDocumentId(snapshot.documents[0].id);
      }
    } catch (error) {
      if (!silent) {
        toast({
          title: isRTL ? "تعذر التحميل" : "Failed",
          description:
            error instanceof Error
              ? error.message
              : isRTL
                ? "تعذر تحميل قاعدة المعرفة."
                : "Unable to load knowledge base snapshot.",
          variant: "destructive",
        });
      }
    } finally {
      if (!silent) {
        setIsLoadingKnowledgeDb(false);
      }
    }
  };

  const handleDeleteKnowledgeDocument = async (documentId: string) => {
    const confirmed = window.confirm(
      isRTL
        ? "هل تريد حذف هذا المستند من قاعدة المعرفة؟"
        : "Delete this document from the knowledge base?",
    );
    if (!confirmed) return;

    setKnowledgeActionKey(`delete-doc-${documentId}`);
    try {
      const response = await fetch(`/api/ai/knowledge/${encodeURIComponent(documentId)}`, {
        method: "DELETE",
        credentials: "include",
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.message || "Failed to delete knowledge document");
      }

      await loadKnowledgeDb(true);
      toast({
        title: isRTL ? "تم الحذف" : "Deleted",
        description: isRTL ? "تم حذف المستند." : "Knowledge document deleted.",
      });
    } catch (error) {
      toast({
        title: isRTL ? "فشل الحذف" : "Delete Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "تعذر حذف المستند."
              : "Unable to delete knowledge document.",
        variant: "destructive",
      });
    } finally {
      setKnowledgeActionKey(null);
    }
  };

  const handleAddKnowledgeChunk = async () => {
    if (!newChunkDocumentId.trim() || !newChunkText.trim()) {
      toast({
        title: isRTL ? "بيانات ناقصة" : "Missing Data",
        description: isRTL
          ? "أدخل documentId ونص الجزء."
          : "Provide a document ID and chunk text.",
        variant: "destructive",
      });
      return;
    }

    setKnowledgeActionKey("add-chunk");
    try {
      const response = await fetch("/api/ai/knowledge/chunks", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: newChunkDocumentId.trim(),
          text: newChunkText.trim(),
          sourceType: newChunkSourceType.trim() || "faq",
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.message || "Failed to add chunk");
      }

      setNewChunkText("");
      await loadKnowledgeDb(true);
      toast({
        title: isRTL ? "تمت الإضافة" : "Added",
        description: isRTL ? "تمت إضافة الجزء بنجاح." : "Chunk added successfully.",
      });
    } catch (error) {
      toast({
        title: isRTL ? "فشل الإضافة" : "Add Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "تعذر إضافة الجزء."
              : "Unable to add chunk.",
        variant: "destructive",
      });
    } finally {
      setKnowledgeActionKey(null);
    }
  };

  const startChunkEdit = (chunk: KnowledgeDbSnapshot["chunks"][number]) => {
    setEditingChunkId(chunk.id);
    setEditingChunkText(chunk.text);
    setEditingChunkSourceType(chunk.sourceType || "faq");
  };

  const cancelChunkEdit = () => {
    setEditingChunkId(null);
    setEditingChunkText("");
    setEditingChunkSourceType("faq");
  };

  const handleSaveChunkEdit = async () => {
    if (!editingChunkId || !editingChunkText.trim()) {
      return;
    }

    setKnowledgeActionKey(`save-chunk-${editingChunkId}`);
    try {
      const response = await fetch(`/api/ai/knowledge/chunks/${encodeURIComponent(editingChunkId)}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: editingChunkText.trim(),
          sourceType: editingChunkSourceType.trim() || "faq",
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.message || "Failed to update chunk");
      }

      cancelChunkEdit();
      await loadKnowledgeDb(true);
      toast({
        title: isRTL ? "تم التحديث" : "Updated",
        description: isRTL ? "تم تحديث الجزء." : "Chunk updated successfully.",
      });
    } catch (error) {
      toast({
        title: isRTL ? "فشل التحديث" : "Update Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "تعذر تحديث الجزء."
              : "Unable to update chunk.",
        variant: "destructive",
      });
    } finally {
      setKnowledgeActionKey(null);
    }
  };

  const handleDeleteChunk = async (chunkId: string) => {
    const confirmed = window.confirm(
      isRTL ? "هل تريد حذف هذا الجزء؟" : "Delete this chunk?",
    );
    if (!confirmed) return;

    setKnowledgeActionKey(`delete-chunk-${chunkId}`);
    try {
      const response = await fetch(`/api/ai/knowledge/chunks/${encodeURIComponent(chunkId)}`, {
        method: "DELETE",
        credentials: "include",
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.message || "Failed to delete chunk");
      }

      if (editingChunkId === chunkId) {
        cancelChunkEdit();
      }
      await loadKnowledgeDb(true);
      toast({
        title: isRTL ? "تم الحذف" : "Deleted",
        description: isRTL ? "تم حذف الجزء." : "Chunk deleted successfully.",
      });
    } catch (error) {
      toast({
        title: isRTL ? "فشل الحذف" : "Delete Failed",
        description:
          error instanceof Error
            ? error.message
            : isRTL
              ? "تعذر حذف الجزء."
              : "Unable to delete chunk.",
        variant: "destructive",
      });
    } finally {
      setKnowledgeActionKey(null);
    }
  };

  useEffect(() => {
    void loadKnowledgeDb(true);
  }, []);

  return (
    <SettingsShell
      title={isRTL ? "إعدادات الذكاء الاصطناعي" : "AI Configuration"}
      description={isRTL ? "اضبط إعدادات المساعد وملف التدريب" : "Configure the AI assistant and its training playbook"}
    >
      <Card className="rounded-2xl shadow-sm border border-border">
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>{isRTL ? "المساعد الذكي" : "AI Assistant"}</CardTitle>
              <CardDescription>
                {isRTL ? "مفاتيح الـ API والردود الذكية" : "API keys and auto-reply behavior"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>{isRTL ? "مفتاح API العام" : "Primary AI API Key"}</Label>
            <Input
              type="password"
              value={aiApiKey}
              onChange={(e) => setAiApiKey(e.target.value)}
              placeholder={isRTL ? "أدخل مفتاح الـ API" : "Enter API key"}
              className="rounded-xl"
              data-testid="input-ai-api-key"
            />
            <p className="text-xs text-muted-foreground">
              {isRTL ? "يستخدم كمفتاح افتراضي إن لم يتم تعيين مفاتيح مخصصة." : "Used as a fallback if provider keys are not set."}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>{isRTL ? "مفتاح OpenAI" : "OpenAI API Key"}</Label>
              <Input
                type="password"
                value={openAiApiKey}
                onChange={(e) => setOpenAiApiKey(e.target.value)}
                placeholder={isRTL ? "أدخل مفتاح OpenAI" : "Enter OpenAI API key"}
                className="rounded-xl"
                data-testid="input-openai-api-key"
              />
            </div>
            <div className="space-y-2">
              <Label>{isRTL ? "مفتاح Gemini" : "Gemini API Key"}</Label>
              <Input
                type="password"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder={isRTL ? "أدخل مفتاح Gemini" : "Enter Gemini API key"}
                className="rounded-xl"
                data-testid="input-gemini-api-key"
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{isRTL ? "مفتاح DeepSeek" : "DeepSeek API Key"}</Label>
              <Input
                type="password"
                value={deepseekApiKey}
                onChange={(e) => setDeepseekApiKey(e.target.value)}
                placeholder={isRTL ? "أدخل مفتاح DeepSeek" : "Enter DeepSeek API key"}
                className="rounded-xl"
                data-testid="input-deepseek-api-key"
              />
            </div>
          </div>
          <div className="flex items-center justify-between p-4 bg-muted rounded-xl border border-border">
            <div className="space-y-1">
              <Label className="text-base">{isRTL ? "الرد التلقائي" : "Auto-Response"}</Label>
              <p className="text-sm text-muted-foreground">
                {isRTL ? "السماح للذكاء الاصطناعي بالرد تلقائياً" : "Allow AI to reply to customers immediately"}
              </p>
            </div>
            <Switch
              checked={autoResponseEnabled}
              onCheckedChange={setAutoResponseEnabled}
              data-testid="switch-auto-response"
            />
          </div>
          <div className="space-y-2">
            <Label>{isRTL ? "رسالة ساعات العمل" : "Business Hours Message"}</Label>
            <Input
              value={businessHoursMessage}
              onChange={(e) => setBusinessHoursMessage(e.target.value)}
              className="rounded-xl"
              data-testid="input-business-hours-message"
            />
          </div>
          <div className="space-y-2">
            <Label>{isRTL ? "وقت تجميع الرسائل (ثانية)" : "Message Buffer Time (seconds)"}</Label>
            <Input
              type="number"
              min={5}
              max={120}
              value={String(bufferSeconds)}
              onChange={(e) => setBufferSeconds(Number(e.target.value || 20))}
              className="rounded-xl"
              data-testid="input-buffer-seconds"
            />
            <p className="text-xs text-muted-foreground">
              {isRTL
                ? "يؤخر الرد ليجمع الرسائل المتتابعة في طلب واحد."
                : "Delays AI reply to merge rapid consecutive messages into one request."}
            </p>
          </div>
          <div className="space-y-2">
            <Label>{isRTL ? "أرقام مشرف الدعم (مفصولة بفاصلة)" : "Support Moderator Numbers (comma separated)"}</Label>
            <Input
              value={supportModeratorNumbers}
              onChange={(e) => setSupportModeratorNumbers(e.target.value)}
              className="rounded-xl"
              placeholder="+201001234567, +201234567890"
              data-testid="input-support-moderator-numbers"
            />
          </div>
          <div className="space-y-2">
            <Label>{isRTL ? "قواعد تصنيف المنتجات (JSON)" : "Product Category Intents (JSON)"}</Label>
            <Textarea
              value={productCategoryIntentsJson}
              onChange={(e) => setProductCategoryIntentsJson(e.target.value)}
              className="min-h-[190px] rounded-xl font-mono text-xs"
              data-testid="textarea-product-category-intents"
            />
            <p className="text-xs text-muted-foreground">
              {isRTL
                ? "عدّل الكلمات المفتاحية لكل فئة. الشكل المطلوب: [{ key, queryTokens[], productTokens[] }]."
                : "Customize query/product tokens per category. Format: [{ key, queryTokens[], productTokens[] }]."}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm border border-border">
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>{isRTL ? "دليل المبيعات" : "Sales Playbook"}</CardTitle>
              <CardDescription>
                {isRTL ? "ارفع ملف التدريب الخاص بالمساعد" : "Upload the training playbook for the AI agent"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* {playbookName && (
            <div className="flex items-center gap-3 p-4 bg-muted rounded-xl border border-border">
              <FileText className="h-8 w-8 text-red-500" />
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{playbookName}</p>
                <p className="text-xs text-muted-foreground">
                  {isRTL ? "ملف PDF - جاهز للاستخدام" : "PDF Document - Ready to use"}
                </p>
              </div>
              <Check className="h-5 w-5 text-green-500" />
            </div>
          )} */}

          <div className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:border-primary/50 transition-colors">
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileChange}
              className="hidden"
              id="playbook-upload"
              data-testid="input-playbook-upload"
            />
            <label htmlFor="playbook-upload" className="cursor-pointer">
              <Upload className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="font-medium">
                {isRTL ? "اسحب الملف هنا أو اضغط للاختيار" : "Drag file here or click to browse"}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {isRTL ? "ملفات PDF فقط (حد أقصى 10 ميجابايت)" : "PDF files only (max 10MB)"}
              </p>
            </label>
          </div>

          <div className="space-y-2">
            <Label>{isRTL ? "نص الدليل (500 - 10000 كلمة)" : "Playbook Text (500 - 10000 words)"}</Label>
            <Textarea
              value={playbookText}
              onChange={(e) => setPlaybookText(e.target.value)}
              placeholder={
                isRTL
                  ? "الصق هنا محتوى دليل المبيعات ليستخدمه المساعد..."
                  : "Paste your playbook content here for the AI agent..."
              }
              className="min-h-[160px] rounded-xl"
              data-testid="textarea-playbook-content"
            />
            <div className="flex items-center justify-between text-xs">
              <span className={isPlaybookValid ? "text-muted-foreground" : "text-destructive"}>
                {isRTL
                  ? `عدد الكلمات: ${playbookWordCount}`
                  : `Word count: ${playbookWordCount}`}
              </span>
              <span className="text-muted-foreground">
                {isRTL ? "المطلوب 500 - 10000 كلمة" : "Required: 500 - 10000 words"}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm border border-border">
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>{isRTL ? "جرّب المساعد" : "Try the AI Agent"}</CardTitle>
              <CardDescription>
                {isRTL ? "اختبر رد المساعد على رسالة تجريبية" : "Test the agent with a sample customer message"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Label>{isRTL ? "رسالة تجريبية" : "Test Message"}</Label>
          <Textarea
            value={testPrompt}
            onChange={(e) => setTestPrompt(e.target.value)}
            placeholder={isRTL ? "اكتب رسالة من عميل هنا..." : "Type a customer message here..."}
            className="min-h-[120px] rounded-xl"
          />
          <div className="flex justify-end">
            <Button onClick={handleTryAgent} className="rounded-xl" disabled={isTesting}>
              {isTesting
                ? isRTL
                  ? "جاري الاختبار..."
                  : "Running..."
                : isRTL
                  ? "تشغيل الاختبار"
                  : "Run Test"}
            </Button>
          </div>
          {testResponse ? (
            <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">{isRTL ? "رد المساعد" : "Agent response"}</p>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{testMeta?.provider ?? "AI"}</Badge>
                  {testMeta?.model ? <Badge variant="secondary">{testMeta.model}</Badge> : null}
                </div>
              </div>
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
                {testResponse}
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>
      {/* <Card className="rounded-2xl shadow-sm border border-border">
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>{isRTL ? "اختبار واتساب" : "WhatsApp Test"}</CardTitle>
              <CardDescription>
                {isRTL
                  ? "أرسل رسالة اختبار إلى رقم محدد للتأكد من الاتصال"
                  : "Send a test message to confirm WhatsApp connectivity"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>{isRTL ? "رقم الهاتف" : "Phone number"}</Label>
            <Input
              value={testPhoneNumber}
              onChange={(e) => setTestPhoneNumber(e.target.value)}
              placeholder={isRTL ? "مثال: 201001234567" : "Example: 201001234567"}
              className="rounded-xl"
              data-testid="input-whatsapp-test-number"
            />
            <p className="text-xs text-muted-foreground">
              {isRTL
                ? "أدخل الرقم مع كود الدولة بدون رموز خاصة."
                : "Enter the number with country code, digits only."}
            </p>
          </div>
          <div className="flex justify-end">
            <Button
              onClick={handleSendTestMessage}
              className="rounded-xl"
              disabled={isSendingTestMessage}
              data-testid="button-send-whatsapp-test"
            >
              {isSendingTestMessage
                ? isRTL
                  ? "جاري الإرسال..."
                  : "Sending..."
                : isRTL
                  ? "إرسال اختبار"
                  : "Send Test"}
            </Button>
          </div>
        </CardContent>
      </Card> */}

      <Card className="rounded-2xl shadow-sm border border-border">
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-cyan-100 flex items-center justify-center text-cyan-700">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <CardTitle>{isRTL ? "قاعدة المعرفة (DB)" : "Knowledge Base DB"}</CardTitle>
                <CardDescription>
                  {isRTL
                    ? "اعرض البيانات التي يعتمد عليها المساعد في الإجابات."
                    : "Inspect the data currently used by the AI retrieval layer."}
                </CardDescription>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => {
                void loadKnowledgeDb();
              }}
              disabled={isLoadingKnowledgeDb}
              data-testid="button-refresh-knowledge-db"
            >
              {isLoadingKnowledgeDb ? (
                <div className="h-4 w-4 border-2 border-foreground/40 border-t-foreground rounded-full animate-spin" />
              ) : (
                <RefreshCcw className="h-4 w-4" />
              )}
              {isRTL ? "تحديث" : "Refresh"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-sm">
            <div>{isRTL ? "المستندات" : "Documents"}: {knowledgeDb?.summary.totalDocuments ?? 0}</div>
            <div>{isRTL ? "النشطة" : "Active"}: {knowledgeDb?.summary.activeDocuments ?? 0}</div>
            <div>{isRTL ? "الأرشيف" : "Archived"}: {knowledgeDb?.summary.archivedDocuments ?? 0}</div>
            <div>{isRTL ? "الأجزاء" : "Chunks"}: {knowledgeDb?.summary.totalChunks ?? 0}</div>
            <div>{isRTL ? "المتجهات" : "Embeddings"}: {knowledgeDb?.summary.totalEmbeddings ?? 0}</div>
          </div>

          {knowledgeDb?.summary.sourceTypeCounts?.length ? (
            <div className="flex flex-wrap gap-2">
              {knowledgeDb.summary.sourceTypeCounts.map((item) => (
                <Badge key={`source-type-${item.sourceType}`} variant="secondary">
                  {item.sourceType}: {item.count}
                </Badge>
              ))}
            </div>
          ) : null}

          <div className="space-y-2">
            <p className="text-sm font-medium">{isRTL ? "أحدث المستندات" : "Latest Documents"}</p>
            <div className="rounded-xl border border-border p-3 max-h-52 overflow-auto space-y-2">
              {(knowledgeDb?.documents ?? []).map((doc) => (
                <div key={doc.id} className="rounded-md border border-border p-2 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-medium">{doc.title}</div>
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-lg h-7 px-2 text-[11px]"
                      onClick={() => {
                        void handleDeleteKnowledgeDocument(doc.id);
                      }}
                      disabled={knowledgeActionKey === `delete-doc-${doc.id}`}
                      data-testid={`button-delete-knowledge-doc-${doc.id}`}
                    >
                      {knowledgeActionKey === `delete-doc-${doc.id}`
                        ? isRTL
                          ? "جاري..."
                          : "..."
                        : isRTL
                          ? "حذف"
                          : "Delete"}
                    </Button>
                  </div>
                  <div className="text-muted-foreground break-all">
                    ID: {doc.id} | {isRTL ? "النوع" : "Type"}: {doc.sourceType} | {isRTL ? "الأجزاء" : "Chunks"}: {doc.chunkCount}
                  </div>
                </div>
              ))}
              {!knowledgeDb?.documents?.length ? (
                <div className="text-xs text-muted-foreground">
                  {isRTL ? "لا توجد مستندات معرفة حالياً." : "No knowledge documents found yet."}
                </div>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">{isRTL ? "أحدث الأجزاء" : "Latest Chunks"}</p>
            <div className="rounded-xl border border-border p-3 space-y-3">
              <div className="text-xs font-medium">
                {isRTL ? "إضافة جزء جديد" : "Add New Chunk"}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <Input
                  value={newChunkDocumentId}
                  onChange={(e) => setNewChunkDocumentId(e.target.value)}
                  placeholder={isRTL ? "Document ID" : "Document ID"}
                  className="rounded-xl"
                  data-testid="input-knowledge-new-chunk-document-id"
                />
                <Input
                  value={newChunkSourceType}
                  onChange={(e) => setNewChunkSourceType(e.target.value)}
                  placeholder={isRTL ? "Source Type (product)" : "Source Type (product)"}
                  className="rounded-xl"
                  data-testid="input-knowledge-new-chunk-source-type"
                />
              </div>
              <Textarea
                value={newChunkText}
                onChange={(e) => setNewChunkText(e.target.value)}
                placeholder={isRTL ? "نص الجزء" : "Chunk text"}
                className="min-h-[90px] rounded-xl"
                data-testid="textarea-knowledge-new-chunk-text"
              />
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => {
                    void handleAddKnowledgeChunk();
                  }}
                  disabled={knowledgeActionKey === "add-chunk"}
                  data-testid="button-add-knowledge-chunk"
                >
                  {knowledgeActionKey === "add-chunk"
                    ? isRTL
                      ? "جاري..."
                      : "Adding..."
                    : isRTL
                      ? "إضافة جزء"
                      : "Add Chunk"}
                </Button>
              </div>
            </div>
            <div className="rounded-xl border border-border p-3 max-h-56 overflow-auto space-y-2">
              {(knowledgeDb?.chunks ?? []).map((chunk) => (
                <div key={chunk.id} className="rounded-md border border-border p-2 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-muted-foreground break-all">
                      {isRTL ? "المصدر" : "Source"}: {chunk.sourceType} | {isRTL ? "المستند" : "Doc"}: {chunk.documentId}
                    </div>
                    <div className="flex items-center gap-1">
                      {editingChunkId === chunk.id ? (
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-lg h-7 px-2 text-[11px]"
                          onClick={() => {
                            void handleSaveChunkEdit();
                          }}
                          disabled={knowledgeActionKey === `save-chunk-${chunk.id}`}
                          data-testid={`button-save-knowledge-chunk-${chunk.id}`}
                        >
                          {knowledgeActionKey === `save-chunk-${chunk.id}`
                            ? isRTL
                              ? "جاري..."
                              : "..."
                            : isRTL
                              ? "حفظ"
                              : "Save"}
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-lg h-7 px-2 text-[11px]"
                          onClick={() => {
                            startChunkEdit(chunk);
                          }}
                          data-testid={`button-edit-knowledge-chunk-${chunk.id}`}
                        >
                          {isRTL ? "تعديل" : "Edit"}
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        className="rounded-lg h-7 px-2 text-[11px]"
                        onClick={() => {
                          void handleDeleteChunk(chunk.id);
                        }}
                        disabled={knowledgeActionKey === `delete-chunk-${chunk.id}`}
                        data-testid={`button-delete-knowledge-chunk-${chunk.id}`}
                      >
                        {knowledgeActionKey === `delete-chunk-${chunk.id}`
                          ? isRTL
                            ? "جاري..."
                            : "..."
                          : isRTL
                            ? "حذف"
                            : "Delete"}
                      </Button>
                    </div>
                  </div>
                  {editingChunkId === chunk.id ? (
                    <div className="space-y-2">
                      <Input
                        value={editingChunkSourceType}
                        onChange={(e) => setEditingChunkSourceType(e.target.value)}
                        className="rounded-xl"
                        placeholder={isRTL ? "Source Type" : "Source Type"}
                        data-testid={`input-edit-knowledge-chunk-source-${chunk.id}`}
                      />
                      <Textarea
                        value={editingChunkText}
                        onChange={(e) => setEditingChunkText(e.target.value)}
                        className="min-h-[100px] rounded-xl"
                        data-testid={`textarea-edit-knowledge-chunk-${chunk.id}`}
                      />
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          className="rounded-lg h-7 px-2 text-[11px]"
                          onClick={cancelChunkEdit}
                        >
                          {isRTL ? "إلغاء" : "Cancel"}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="leading-relaxed whitespace-pre-wrap">{chunk.textPreview}</div>
                  )}
                </div>
              ))}
              {!knowledgeDb?.chunks?.length ? (
                <div className="text-xs text-muted-foreground">
                  {isRTL ? "لا توجد أجزاء معرفة حالياً." : "No chunks found yet."}
                </div>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={isLoading}
          className="bg-primary text-primary-foreground rounded-xl px-8 shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 transition-all"
          data-testid="button-save-ai-settings"
        >
          {isRTL ? "حفظ التغييرات" : "Save Changes"}
        </Button>
      </div>
    </SettingsShell>
  );
}
