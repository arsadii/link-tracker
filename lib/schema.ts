import {
  pgTable,
  text,
  uuid,
  timestamp,
  index,
  uniqueIndex,
  boolean,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  // NULL until the User proves ownership of the email address
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // SHA-256 of the raw token; the raw token is only ever sent in the email link
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("verification_tokens_user_id_idx").on(table.userId)],
);

export const links = pgTable(
  "links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    targetUrl: text("target_url").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    // case-insensitive unique index on lower(slug)
    uniqueIndex("links_lower_slug_unique").on(sql`lower(${table.slug})`),
    index("links_user_id_idx").on(table.userId),
  ],
);

export const clicks = pgTable(
  "clicks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    linkId: uuid("link_id")
      .notNull()
      .references(() => links.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    timestamp: timestamp("timestamp", { withTimezone: true })
      .defaultNow()
      .notNull(),
    // Geo via Vercel headers (nullable, NULL = unknown)
    country: text("country"),
    region: text("region"),
    city: text("city"),
    latitude: text("latitude"),
    longitude: text("longitude"),
    // Social source
    referer: text("referer"),
    source: text("source").notNull().default("direct"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    // Device / Browser (minimal taxonomy)
    deviceType: text("device_type").notNull().default("desktop"),
    browser: text("browser").notNull().default("other"),
    browserVersion: text("browser_version"),
    os: text("os"),
    osVersion: text("os_version"),
    isBot: boolean("is_bot").notNull().default(false),
    userAgent: text("user_agent"),
  },
  (table) => [
    index("clicks_link_id_idx").on(table.linkId),
    index("clicks_timestamp_idx").on(table.timestamp),
    index("clicks_slug_idx").on(table.slug),
    index("clicks_country_idx").on(table.country),
    index("clicks_city_idx").on(table.city),
    index("clicks_source_idx").on(table.source),
    index("clicks_device_idx").on(table.deviceType),
    index("clicks_browser_idx").on(table.browser),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type VerificationToken = typeof verificationTokens.$inferSelect;
export type Link = typeof links.$inferSelect;
export type NewLink = typeof links.$inferInsert;
export type Click = typeof clicks.$inferSelect;
export type NewClick = typeof clicks.$inferInsert;
