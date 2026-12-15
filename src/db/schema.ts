import {
  pgTable,
  pgEnum,
  uuid,
  text,
  varchar,
  char,
  serial,
  bigserial,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ==========================================
// 1. TIPOS TYPESCRIPT PARA COLUNAS JSONB
// ==========================================
export type EducationItem = {
  institution: string;
  course: string;
  level: "fundamental" | "medio" | "tecnico" | "superior" | "pos";
  status: "cursando" | "concluido" | "incompleto";
  endYear?: string;
};

export type ExperienceItem = {
  company: string;
  role: string;
  startDate: string; // ex: "2024-03"
  endDate?: string;  // vazio = emprego atual
  description: string;
};

export type CourseItem = {
  name: string;
  institution: string;
  hours?: number;
  year?: string;
};

export type ResumeSnapshot = {
  fullName: string;
  phone: string;
  neighborhoodName: string;
  objective: string;
  education: EducationItem[];
  experiences: ExperienceItem[];
  courses: CourseItem[];
  skills: string[];
};

// ==========================================
// 2. ENUMS DO POSTGRESQL (VALORES FECHADOS)
// ==========================================
export const userRoleEnum = pgEnum("user_role", [
  "candidate",
  "entrepreneur",
  "admin",
]);

export const businessStatusEnum = pgEnum("business_status", [
  "pending",
  "verified",
  "changes_requested",
  "suspended",
]);

export const contractTypeEnum = pgEnum("contract_type", [
  "clt",
  "temporario",
  "estagio",
  "jovem_aprendiz",
  "freelancer",
]);

export const shiftEnum = pgEnum("shift", [
  "manha",
  "tarde",
  "noite",
  "comercial",
  "escala",
]);

export const jobStatusEnum = pgEnum("job_status", [
  "active",
  "paused",
  "expired",
  "filled",
]);

export const applicationStatusEnum = pgEnum("application_status", [
  "received",
  "reviewing",
  "interview",
  "closed",
]);

export const eventTypeEnum = pgEnum("event_type", [
  "course",
  "fair",
  "workshop",
]);

export const eventStatusEnum = pgEnum("event_status", [
  "open",
  "closed",
  "finished",
]);

export const analyticsEventTypeEnum = pgEnum("analytics_event_type", [
  "whatsapp_click",
  "profile_view",
  "search_query",
]);

// ==========================================
// 3. TABELAS DO SISTEMA (11 ENTIDADES)
// ==========================================

// M1: Usuários e Perfis (RBAC + Better Auth)
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  role: userRoleEnum("role").default("candidate").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }), // LGPD: soft delete/anonimização
});

// M1 (Better Auth): Sessões ativas ligadas aos cookies HttpOnly
export const sessions = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
});

// M1 (Better Auth): Provedores de login e armazenamento seguro do hash de senha
export const accounts = pgTable("accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// M1 (Better Auth): Tokens temporários de confirmação de e-mail e reset de senha
export const verifications = pgTable("verifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Domínio Geográfico: Bairros de São Lourenço da Mata
export const neighborhoods = pgTable("neighborhoods", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  zone: varchar("zone", { length: 60 }).notNull(), // ex: "Sede", "Distrito", "Zona Rural"
});

// Domínio Econômico: Categorias de MEIs
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  icon: varchar("icon", { length: 50 }).notNull(), // nome do ícone no Lucide Icons
});

// M2: Vitrine MEI e Comércio Local
export const businesses = pgTable(
  "businesses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    cnpj: char("cnpj", { length: 14 }).notNull().unique(), // Apenas números
    tradeName: varchar("trade_name", { length: 150 }).notNull(),
    legalName: varchar("legal_name", { length: 180 }).notNull(),
    slug: varchar("slug", { length: 180 }).notNull().unique(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
    neighborhoodId: integer("neighborhood_id")
      .notNull()
      .references(() => neighborhoods.id),
    description: text("description").notNull(),
    openingHours: varchar("opening_hours", { length: 200 }).notNull(),
    whatsappNumber: varchar("whatsapp_number", { length: 15 }).notNull(),
    instagramUrl: varchar("instagram_url", { length: 255 }),
    logoUrl: text("logo_url"),
    galleryUrls: jsonb("gallery_urls").$type<string[]>().default([]).notNull(),
    status: businessStatusEnum("status").default("pending").notNull(),
    rejectionReason: text("rejection_reason"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    // Índices GIN com pg_trgm para busca tolerante a erros de digitação
    index("businesses_trade_name_trgm_idx").using(
      "gin",
      sql`${table.tradeName} gin_trgm_ops`
    ),
    index("businesses_description_trgm_idx").using(
      "gin",
      sql`${table.description} gin_trgm_ops`
    ),
    index("businesses_public_filter_idx").on(
      table.status,
      table.neighborhoodId,
      table.categoryId
    ),
  ]
);

// M3: Balcão de Vagas Locais
export const jobs = pgTable(
  "jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 150 }).notNull(),
    description: text("description").notNull(),
    requirements: text("requirements").notNull(),
    neighborhoodId: integer("neighborhood_id")
      .notNull()
      .references(() => neighborhoods.id),
    contractType: contractTypeEnum("contract_type").notNull(),
    shift: shiftEnum("shift").notNull(),
    salaryRange: varchar("salary_range", { length: 80 }),
    status: jobStatusEnum("status").default("active").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("jobs_active_search_idx").on(
      table.status,
      table.expiresAt,
      table.neighborhoodId
    ),
  ]
);

// M3: Currículo Estruturado do Candidato (1:1 com users)
export const resumes = pgTable("resumes", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  fullName: varchar("full_name", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  neighborhoodId: integer("neighborhood_id")
    .notNull()
    .references(() => neighborhoods.id),
  objective: text("objective").notNull(),
  education: jsonb("education").$type<EducationItem[]>().default([]).notNull(),
  experiences: jsonb("experiences").$type<ExperienceItem[]>().default([]).notNull(),
  courses: jsonb("courses").$type<CourseItem[]>().default([]).notNull(),
  skills: text("skills").array().default(sql`'{}'::text[]`).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// M3: Candidaturas (com snapshot imutável do currículo)
export const jobApplications = pgTable(
  "job_applications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    candidateId: uuid("candidate_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    resumeSnapshot: jsonb("resume_snapshot").$type<ResumeSnapshot>().notNull(),
    status: applicationStatusEnum("status").default("received").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    // Impede no próprio banco que o candidato se inscreva 2x na mesma vaga
    uniqueIndex("unique_job_candidate_idx").on(table.jobId, table.candidateId),
  ]
);

// M5: Mural de Capacitações, Cursos e Feiras
export const events = pgTable("events", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 160 }).notNull(),
  description: text("description").notNull(),
  eventType: eventTypeEnum("event_type").notNull(),
  location: varchar("location", { length: 200 }).notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  maxSpots: integer("max_spots"), // null = vagas ilimitadas
  status: eventStatusEnum("status").default("open").notNull(),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => users.id),
});

// M5: Pré-inscrições nos Eventos
export const eventRegistrations = pgTable(
  "event_registrations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    participantName: varchar("participant_name", { length: 120 }).notNull(),
    phone: varchar("phone", { length: 20 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    cnpj: char("cnpj", { length: 14 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("unique_event_email_idx").on(table.eventId, table.email),
  ]
);

// M6: Telemetria Anônima (Cliques WhatsApp e Buscas)
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    eventType: analyticsEventTypeEnum("event_type").notNull(),
    businessId: uuid("business_id").references(() => businesses.id, {
      onDelete: "set null",
    }),
    metadata: jsonb("metadata")
      .$type<{ query?: string; neighborhood?: string; resultsCount?: number }>()
      .default({}),
    visitorHash: char("visitor_hash", { length: 64 }).notNull(), // SHA-256 anônimo
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("analytics_type_date_idx").on(table.eventType, table.createdAt),
  ]
);

// M6: Trilha de Auditoria da Sala do Empreendedor (append-only)
export const auditLogs = pgTable("audit_logs", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  actorId: uuid("actor_id")
    .notNull()
    .references(() => users.id),
  action: varchar("action", { length: 80 }).notNull(), // ex: "BUSINESS_VERIFIED"
  targetType: varchar("target_type", { length: 50 }).notNull(), // ex: "business"
  targetId: varchar("target_id", { length: 64 }).notNull(),
  details: jsonb("details").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});