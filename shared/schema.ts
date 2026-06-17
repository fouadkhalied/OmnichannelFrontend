import { pgTable, text, serial, integer, boolean, timestamp, jsonb, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { organizations, users } from "./models/auth";

// Export auth models
export * from "./models/auth";

// === ENUMS ===
export const platformEnum = ["whatsapp", "facebook", "instagram", "shopify", "website"] as const;
export const messageDirectionEnum = ["inbound", "outbound", "ai", "manual", "broadcast"] as const;
export const aiStatusEnum = ["active", "paused"] as const;
export const aiModeEnum = ["auto", "assist", "human"] as const;
export const broadcastStatusEnum = ["draft", "scheduled", "completed", "failed"] as const;
export const whatsappRuntimeModeEnum = ["single", "multi"] as const;
export const whatsappOrderNotificationTypeEnum = ["confirmation", "cancellation"] as const;

export const whatsappRoutingSchema = z.object({
  primarySessionId: z.string().nullable().default(null),
  fallbackSessionIds: z.array(z.string()).default([]),
});

export const whatsappConfigSchema = z.object({
  runtimeMode: z.enum(whatsappRuntimeModeEnum).default("single"),
  orderMessages: z.object({
    enabled: z.boolean().default(false),
    confirmationTemplate: z.string().default(
      "Hi {{name}}, your order {{order_id}} from {{store_name}} is confirmed.\nTotal: {{total_price}} {{currency}}\nTrack order: {{order_status_url}}\nStore: {{store_url}}",
    ),
    cancellationTemplate: z.string().default(
      "Hi {{name}}, your order has been cancelled. Let us know if you need help.",
    ),
    routing: whatsappRoutingSchema.default({
      primarySessionId: null,
      fallbackSessionIds: [],
    }),
  }).default({
    enabled: false,
    confirmationTemplate:
      "Hi {{name}}, your order {{order_id}} from {{store_name}} is confirmed.\nTotal: {{total_price}} {{currency}}\nTrack order: {{order_status_url}}\nStore: {{store_url}}",
    cancellationTemplate:
      "Hi {{name}}, your order has been cancelled. Let us know if you need help.",
    routing: {
      primarySessionId: null,
      fallbackSessionIds: [],
    },
  }),
  aiAutoReply: z.object({
    enabled: z.boolean().default(false),
    allowedSessionIds: z.array(z.string()).default([]),
    failureFallbackMessage: z
      .string()
      .default("Thanks for your message. Our team will get back to you shortly."),
  }).default({
    enabled: false,
    allowedSessionIds: [],
    failureFallbackMessage: "Thanks for your message. Our team will get back to you shortly.",
  }),
});

export type WhatsAppConfig = z.infer<typeof whatsappConfigSchema>;

export const defaultWhatsAppConfig: WhatsAppConfig = whatsappConfigSchema.parse({});

export const productCategoryIntentEntrySchema = z.object({
  key: z.string().min(1).max(64),
  queryTokens: z.array(z.string().min(1).max(80)).min(1).max(80),
  productTokens: z.array(z.string().min(1).max(80)).min(1).max(80),
});

export const productCategoryIntentsSchema = z.array(productCategoryIntentEntrySchema).max(200);

export type ProductCategoryIntentEntry = z.infer<typeof productCategoryIntentEntrySchema>;

export const defaultProductCategoryIntents: ProductCategoryIntentEntry[] = [
  {
    key: "necklace",
    queryTokens: [
      "necklace",
      "necklaces",
      "neckelos",
      "necklos",
      "سلسلة",
      "سلسله",
      "سلاسل",
      "السلاسل",
      "قلادة",
      "قلاده",
      "قلادات",
    ],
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

// === TABLES ===

export const customers = pgTable("customers", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  email: text("email"),
  platform: text("platform", { enum: platformEnum }).notNull(),
  aiStatus: text("ai_status", { enum: aiStatusEnum }).default("active").notNull(),
  notes: text("notes"),
  lastActive: timestamp("last_active").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const customerComments = pgTable("customer_comments", {
  id: serial("id").primaryKey(),
  customerId: varchar("customer_id").notNull(),
  content: text("content").notNull(),
  createdBy: varchar("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const conversations = pgTable("conversations", {
  id: varchar("id").primaryKey(),
  customerId: varchar("customer_id").notNull(),
  platform: text("platform", { enum: platformEnum }).notNull(),
  aiMode: text("ai_mode", { enum: aiModeEnum }).default("auto"),
  escalationState: text("escalation_state").default("none"),
  assigneeId: varchar("assignee_id"),
  unreadCount: integer("unread_count").default(0),
  lastMessagePreview: text("last_message_preview"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey(),
  conversationId: varchar("conversation_id").notNull(),
  direction: text("direction", { enum: messageDirectionEnum }).notNull(),
  content: text("content").notNull(),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const broadcasts = pgTable("broadcasts", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  message: text("message").notNull(),
  platforms: text("platforms").array(),
  status: text("status", { enum: broadcastStatusEnum }).default("draft"),
  sentCount: integer("sent_count").default(0),
  deliveredCount: integer("delivered_count").default(0),
  failedCount: integer("failed_count").default(0),
  scheduledAt: timestamp("scheduled_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  organizationId: varchar("organization_id").references(() => organizations.id),
  storeId: varchar("store_id"),
  aiApiKey: text("ai_api_key"),
  openAiApiKey: text("openai_api_key"),
  geminiApiKey: text("gemini_api_key"),
  deepseekApiKey: text("deepseek_api_key"),
  autoResponseEnabled: boolean("auto_response_enabled").default(true).notNull(),
  bufferSeconds: integer("buffer_seconds").default(20),
  businessHoursMessage: text("business_hours_message"),
  productCategoryIntents: jsonb("product_category_intents").$type<ProductCategoryIntentEntry[]>(),
  whatsappConfig: jsonb("whatsapp_config").$type<WhatsAppConfig>(),
  playbookText: text("playbook_text"),
  playbookFileName: text("playbook_file_name"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// === SCHEMAS ===

export const insertCustomerSchema = createInsertSchema(customers);
export const insertConversationSchema = createInsertSchema(conversations);
export const insertMessageSchema = createInsertSchema(messages);
export const insertBroadcastSchema = createInsertSchema(broadcasts);
export const insertCustomerCommentSchema = createInsertSchema(customerComments).omit({ id: true, createdAt: true });
export const insertSettingsSchema = createInsertSchema(settings).omit({ id: true, createdAt: true, updatedAt: true });

// === TYPES ===

export type Customer = typeof customers.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Broadcast = typeof broadcasts.$inferSelect;
export type Settings = typeof settings.$inferSelect;
export type CustomerComment = typeof customerComments.$inferSelect;
export type InsertCustomerComment = z.infer<typeof insertCustomerCommentSchema>;

// Derived types for API responses
export type ConversationWithCustomer = Conversation & {
  customerName: string;
  customerPhone?: string;
};

export type CustomerWithComments = Customer & {
  comments: CustomerComment[];
};

export type BroadcastStats = {
  sent: number;
  delivered: number;
  failed: number;
};
