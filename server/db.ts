import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import type {
  CropSettings,
  ImageAssignment,
  ImageCategory,
  InquiryPayload,
  InquiryRecord,
  MediaAsset,
  SiteContentBundle,
} from '../src/types/cms';
import {
  SEED_IMAGE_ASSIGNMENTS,
  SEED_MEDIA_LIBRARY,
  SEED_SITE_CONTENT,
} from './seedData';

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'manish_astrology.db');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS admin_users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS site_documents (
    doc_key TEXT PRIMARY KEY,
    json_data TEXT NOT NULL,
    is_published INTEGER NOT NULL DEFAULT 1,
    published_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS media_library (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    alt_hi TEXT NOT NULL,
    alt_en TEXT NOT NULL,
    description_hi TEXT NOT NULL,
    description_en TEXT NOT NULL,
    category TEXT NOT NULL,
    section_key TEXT NOT NULL,
    url TEXT NOT NULL,
    mobile_url TEXT,
    mime_type TEXT NOT NULL,
    file_size_bytes INTEGER NOT NULL DEFAULT 0,
    width INTEGER NOT NULL DEFAULT 0,
    height INTEGER NOT NULL DEFAULT 0,
    crop_json TEXT NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS image_assignments (
    slot_key TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    category TEXT NOT NULL,
    media_id TEXT NOT NULL,
    mobile_media_id TEXT,
    crop_override_json TEXT,
    dimension_hint TEXT,
    is_visible INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS inquiries (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    whatsapp TEXT NOT NULL,
    date_of_birth TEXT NOT NULL,
    time_of_birth TEXT NOT NULL,
    place_of_birth TEXT NOT NULL,
    approximate_birth_time INTEGER NOT NULL DEFAULT 0,
    consultation_topic TEXT NOT NULL,
    preferred_format TEXT NOT NULL,
    preferred_date TEXT NOT NULL,
    preferred_time TEXT NOT NULL,
    detailed_question TEXT NOT NULL,
    consent_accepted INTEGER NOT NULL DEFAULT 1,
    language TEXT NOT NULL DEFAULT 'hi',
    status TEXT NOT NULL DEFAULT 'new',
    admin_notes TEXT NOT NULL DEFAULT '',
    notified_email TEXT NOT NULL DEFAULT '',
    email_delivery_status TEXT NOT NULL DEFAULT 'logged',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS email_notifications (
    id TEXT PRIMARY KEY,
    inquiry_id TEXT NOT NULL,
    recipient_email TEXT NOT NULL,
    subject TEXT NOT NULL,
    body_preview TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS site_meta (
    meta_key TEXT PRIMARY KEY,
    meta_value TEXT NOT NULL
  );
`);

function seedDatabaseIfEmpty(): void {
  const now = new Date().toISOString();

  const mediaCountRow = db.prepare('SELECT COUNT(*) as cnt FROM media_library').get() as {
    cnt: number;
  };
  if (mediaCountRow.cnt === 0) {
    const insertMedia = db.prepare(`
      INSERT INTO media_library (
        id, title, alt_hi, alt_en, description_hi, description_en,
        category, section_key, url, mobile_url, mime_type, file_size_bytes,
        width, height, crop_json, display_order, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of SEED_MEDIA_LIBRARY) {
      insertMedia.run(
        item.id,
        item.title,
        item.altHi,
        item.altEn,
        item.descriptionHi,
        item.descriptionEn,
        item.category,
        item.sectionKey,
        item.url,
        item.mobileUrl ?? null,
        item.mimeType,
        item.fileSizeBytes,
        item.width,
        item.height,
        JSON.stringify(item.crop),
        item.displayOrder,
        item.isActive ? 1 : 0,
        item.createdAt,
        item.updatedAt
      );
    }
  }

  const assignCountRow = db.prepare('SELECT COUNT(*) as cnt FROM image_assignments').get() as {
    cnt: number;
  };
  if (assignCountRow.cnt === 0) {
    const insertAssign = db.prepare(`
      INSERT INTO image_assignments (
        slot_key, label, category, media_id, mobile_media_id,
        crop_override_json, dimension_hint, is_visible, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const a of SEED_IMAGE_ASSIGNMENTS) {
      insertAssign.run(
        a.slotKey,
        a.label,
        a.category,
        a.mediaId,
        a.mobileMediaId ?? null,
        a.cropOverride ? JSON.stringify(a.cropOverride) : null,
        a.dimensionHint ?? null,
        a.isVisible ? 1 : 0,
        now
      );
    }
  }

  const draftRow = db.prepare("SELECT doc_key FROM site_documents WHERE doc_key = 'draft'").get();
  if (!draftRow) {
    const serialized = JSON.stringify(SEED_SITE_CONTENT);
    db.prepare(`
      INSERT INTO site_documents (doc_key, json_data, is_published, published_at, updated_at)
      VALUES ('draft', ?, 1, ?, ?)
    `).run(serialized, now, now);
    db.prepare(`
      INSERT INTO site_documents (doc_key, json_data, is_published, published_at, updated_at)
      VALUES ('published', ?, 1, ?, ?)
    `).run(serialized, now, now);
  }
}

seedDatabaseIfEmpty();

function runOneTimeMigrations(): void {
  const migrated = db
    .prepare("SELECT meta_value FROM site_meta WHERE meta_key = 'default_lang_en_v1'")
    .get() as { meta_value: string } | undefined;

  if (!migrated) {
    const now = new Date().toISOString();
    for (const docKey of ['draft', 'published'] as const) {
      const row = db
        .prepare('SELECT json_data FROM site_documents WHERE doc_key = ?')
        .get(docKey) as { json_data: string } | undefined;
      if (row) {
        try {
          const parsed = JSON.parse(row.json_data) as SiteContentBundle;
          if (parsed && parsed.settings) {
            parsed.settings.defaultLanguage = 'en';
            parsed.settings.enableEnglish = true;
            parsed.settings.enableHindi = true;
            db.prepare('UPDATE site_documents SET json_data = ?, updated_at = ? WHERE doc_key = ?').run(
              JSON.stringify(parsed),
              now,
              docKey
            );
          }
        } catch {
          // ignore malformed doc
        }
      }
    }
    db.prepare(
      "INSERT OR REPLACE INTO site_meta (meta_key, meta_value) VALUES ('default_lang_en_v1', ?)"
    ).run(now);
  }

  const logoMigrated = db
    .prepare("SELECT meta_value FROM site_meta WHERE meta_key = 'logo_svg_v3'")
    .get() as { meta_value: string } | undefined;

  if (!logoMigrated) {
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE media_library
      SET url = '/seed-assets/manish-logo.svg?v=3',
          width = 460,
          height = 72,
          updated_at = ?
      WHERE id = 'media-logo-main' AND url LIKE '/seed-assets/manish-logo.svg%'
    `).run(now);
    db.prepare(
      "INSERT OR REPLACE INTO site_meta (meta_key, meta_value) VALUES ('logo_svg_v3', ?)"
    ).run(now);
  }
}

runOneTimeMigrations();

function rowToMediaAsset(row: Record<string, unknown>): MediaAsset {
  let crop: CropSettings = { x: 50, y: 50, zoom: 1 };
  try {
    crop = JSON.parse(String(row.crop_json || '{}'));
  } catch {
    crop = { x: 50, y: 50, zoom: 1 };
  }
  return {
    id: String(row.id),
    title: String(row.title),
    altHi: String(row.alt_hi),
    altEn: String(row.alt_en),
    descriptionHi: String(row.description_hi),
    descriptionEn: String(row.description_en),
    category: String(row.category) as ImageCategory,
    sectionKey: String(row.section_key),
    url: String(row.url),
    mobileUrl: row.mobile_url ? String(row.mobile_url) : undefined,
    mimeType: String(row.mime_type),
    fileSizeBytes: Number(row.file_size_bytes || 0),
    width: Number(row.width || 0),
    height: Number(row.height || 0),
    crop,
    displayOrder: Number(row.display_order || 0),
    isActive: Number(row.is_active) === 1,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function getMediaLibrary(): MediaAsset[] {
  const rows = db
    .prepare('SELECT * FROM media_library ORDER BY display_order ASC, created_at DESC')
    .all() as Array<Record<string, unknown>>;
  return rows.map(rowToMediaAsset);
}

export function getMediaById(id: string): MediaAsset | null {
  const row = db.prepare('SELECT * FROM media_library WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? rowToMediaAsset(row) : null;
}

export function createMediaAsset(asset: MediaAsset): MediaAsset {
  db.prepare(`
    INSERT INTO media_library (
      id, title, alt_hi, alt_en, description_hi, description_en,
      category, section_key, url, mobile_url, mime_type, file_size_bytes,
      width, height, crop_json, display_order, is_active, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    asset.id,
    asset.title,
    asset.altHi,
    asset.altEn,
    asset.descriptionHi,
    asset.descriptionEn,
    asset.category,
    asset.sectionKey,
    asset.url,
    asset.mobileUrl ?? null,
    asset.mimeType,
    asset.fileSizeBytes,
    asset.width,
    asset.height,
    JSON.stringify(asset.crop),
    asset.displayOrder,
    asset.isActive ? 1 : 0,
    asset.createdAt,
    asset.updatedAt
  );
  return asset;
}

export function updateMediaAsset(
  id: string,
  patch: Partial<Omit<MediaAsset, 'id' | 'createdAt'>>
): MediaAsset | null {
  const existing = getMediaById(id);
  if (!existing) return null;
  const updated: MediaAsset = {
    ...existing,
    ...patch,
    crop: patch.crop ? { ...existing.crop, ...patch.crop } : existing.crop,
    updatedAt: new Date().toISOString(),
  };
  db.prepare(`
    UPDATE media_library SET
      title = ?, alt_hi = ?, alt_en = ?, description_hi = ?, description_en = ?,
      category = ?, section_key = ?, url = ?, mobile_url = ?, mime_type = ?,
      file_size_bytes = ?, width = ?, height = ?, crop_json = ?,
      display_order = ?, is_active = ?, updated_at = ?
    WHERE id = ?
  `).run(
    updated.title,
    updated.altHi,
    updated.altEn,
    updated.descriptionHi,
    updated.descriptionEn,
    updated.category,
    updated.sectionKey,
    updated.url,
    updated.mobileUrl ?? null,
    updated.mimeType,
    updated.fileSizeBytes,
    updated.width,
    updated.height,
    JSON.stringify(updated.crop),
    updated.displayOrder,
    updated.isActive ? 1 : 0,
    updated.updatedAt,
    id
  );
  return updated;
}

export function getImageAssignments(): ImageAssignment[] {
  const rows = db
    .prepare('SELECT * FROM image_assignments ORDER BY slot_key ASC')
    .all() as Array<Record<string, unknown>>;
  return rows.map((row) => {
    let cropOverride: CropSettings | undefined;
    if (row.crop_override_json) {
      try {
        cropOverride = JSON.parse(String(row.crop_override_json));
      } catch {
        cropOverride = undefined;
      }
    }
    return {
      slotKey: String(row.slot_key),
      label: String(row.label),
      category: String(row.category) as ImageCategory,
      mediaId: String(row.media_id),
      mobileMediaId: row.mobile_media_id ? String(row.mobile_media_id) : undefined,
      cropOverride,
      dimensionHint: row.dimension_hint ? String(row.dimension_hint) : undefined,
      isVisible: Number(row.is_visible) === 1,
    };
  });
}

function applySlotToBundle(bundle: SiteContentBundle, assignment: ImageAssignment): SiteContentBundle {
  const next: SiteContentBundle = {
    ...bundle,
    hero: { ...bundle.hero },
    settings: { ...bundle.settings },
    chartBridge: { ...bundle.chartBridge },
    astrologer: { ...bundle.astrologer },
  };
  switch (assignment.slotKey) {
    case 'hero_portrait':
      next.hero.heroImageMediaId = assignment.mediaId;
      next.hero.heroMobileImageMediaId = assignment.mobileMediaId || '';
      next.hero.showPortrait = assignment.isVisible;
      break;
    case 'brand_logo':
    case 'footer_emblem':
      next.settings.logoMediaId = assignment.mediaId;
      break;
    case 'chart_bridge':
      next.chartBridge.imageMediaId = assignment.mediaId;
      next.chartBridge.isVisible = assignment.isVisible;
      break;
    case 'astrologer_main':
      next.astrologer.mainImageMediaId = assignment.mediaId;
      break;
    case 'faq_side':
      next.astrologer.faqSideImageMediaId = assignment.mediaId;
      break;
    case 'promo_banner':
      next.settings.promoBannerMediaId = assignment.mediaId;
      break;
    default:
      break;
  }
  return next;
}

export function upsertImageAssignment(assignment: ImageAssignment): ImageAssignment {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO image_assignments (
      slot_key, label, category, media_id, mobile_media_id,
      crop_override_json, dimension_hint, is_visible, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slot_key) DO UPDATE SET
      label = excluded.label,
      category = excluded.category,
      media_id = excluded.media_id,
      mobile_media_id = excluded.mobile_media_id,
      crop_override_json = excluded.crop_override_json,
      dimension_hint = excluded.dimension_hint,
      is_visible = excluded.is_visible,
      updated_at = excluded.updated_at
  `).run(
    assignment.slotKey,
    assignment.label,
    assignment.category,
    assignment.mediaId,
    assignment.mobileMediaId ?? null,
    assignment.cropOverride ? JSON.stringify(assignment.cropOverride) : null,
    assignment.dimensionHint ?? null,
    assignment.isVisible ? 1 : 0,
    now
  );

  // Keep draft and published site bundles synchronized with slot assignments
  for (const docKey of ['draft', 'published'] as const) {
    const row = db
      .prepare('SELECT json_data FROM site_documents WHERE doc_key = ?')
      .get(docKey) as { json_data: string } | undefined;
    if (row) {
      try {
        const parsed = JSON.parse(row.json_data) as SiteContentBundle;
        const synced = applySlotToBundle(parsed, assignment);
        db.prepare('UPDATE site_documents SET json_data = ?, updated_at = ? WHERE doc_key = ?').run(
          JSON.stringify(synced),
          now,
          docKey
        );
      } catch {
        // ignore malformed doc
      }
    }
  }

  return assignment;
}

export function getMediaUsage(mediaId: string): string[] {
  const usages: string[] = [];
  const assignments = getImageAssignments();
  for (const a of assignments) {
    if (a.mediaId === mediaId || a.mobileMediaId === mediaId) {
      usages.push(`Slot: ${a.label} (${a.slotKey})`);
    }
  }
  const bundle = getDraftBundle();
  if (bundle.hero.heroImageMediaId === mediaId || bundle.hero.heroMobileImageMediaId === mediaId) {
    usages.push('Hero Section');
  }
  if (bundle.settings.logoMediaId === mediaId) usages.push('Website Logo');
  if (bundle.settings.faviconMediaId === mediaId) usages.push('Website Favicon');
  if (bundle.settings.promoBannerMediaId === mediaId) usages.push('Promo Banner');
  if (bundle.chartBridge.imageMediaId === mediaId) usages.push('Chart Bridge Section');
  if (bundle.urgentPackage.imageMediaId === mediaId) usages.push('Urgent Consultation');
  if (bundle.astrologer.mainImageMediaId === mediaId) usages.push('Astrologer Main Portrait');
  if (bundle.astrologer.faqSideImageMediaId === mediaId) usages.push('FAQ Side Portrait');
  if (bundle.seo.ogImageMediaId === mediaId) usages.push('SEO OpenGraph Image');

  bundle.services.forEach((s) => {
    if (s.imageMediaId === mediaId) usages.push(`Service: ${s.title.en}`);
  });
  bundle.packages.forEach((p) => {
    if (p.imageMediaId === mediaId) usages.push(`Package: ${p.title.en}`);
  });
  bundle.processSteps.forEach((st) => {
    if (st.imageMediaId === mediaId) usages.push(`Process Step ${st.stepNumber}`);
  });
  bundle.appearances.forEach((ap) => {
    if (ap.imageMediaId === mediaId) usages.push(`Public Appearance: ${ap.caption.en}`);
  });
  bundle.mediaCoverage.forEach((mc) => {
    if (mc.imageMediaId === mediaId) usages.push(`Media Coverage: ${mc.publicationName}`);
  });
  bundle.testimonials.forEach((t) => {
    if (t.imageMediaId === mediaId) usages.push(`Testimonial: ${t.clientName}`);
  });

  return Array.from(new Set(usages));
}

export function deleteMediaAssetById(mediaId: string): boolean {
  const result = db.prepare('DELETE FROM media_library WHERE id = ?').run(mediaId);
  return result.changes > 0;
}

export function getDraftBundle(): SiteContentBundle {
  const row = db
    .prepare("SELECT json_data FROM site_documents WHERE doc_key = 'draft'")
    .get() as { json_data: string };
  return JSON.parse(row.json_data) as SiteContentBundle;
}

export function getPublishedBundle(): {
  content: SiteContentBundle;
  isPublished: boolean;
  publishedAt: string;
} {
  const row = db
    .prepare("SELECT json_data, is_published, published_at FROM site_documents WHERE doc_key = 'published'")
    .get() as { json_data: string; is_published: number; published_at: string };
  return {
    content: JSON.parse(row.json_data) as SiteContentBundle,
    isPublished: Number(row.is_published) === 1,
    publishedAt: row.published_at,
  };
}

export function saveDraftBundle(bundle: SiteContentBundle): void {
  const now = new Date().toISOString();
  db.prepare("UPDATE site_documents SET json_data = ?, updated_at = ? WHERE doc_key = 'draft'").run(
    JSON.stringify(bundle),
    now
  );
}

export function publishDraftBundle(): string {
  const now = new Date().toISOString();
  const draft = getDraftBundle();
  db.prepare(`
    UPDATE site_documents
    SET json_data = ?, is_published = 1, published_at = ?, updated_at = ?
    WHERE doc_key = 'published'
  `).run(JSON.stringify(draft), now, now);

  // Sync draft slot media references into image_assignments so Hero/Astrologer/Settings edits take effect live
  const slotMappings: Array<{
    slotKey: string;
    mediaId: string | undefined;
    mobileMediaId?: string;
    isVisible?: boolean;
  }> = [
    {
      slotKey: 'hero_portrait',
      mediaId: draft.hero.heroImageMediaId,
      mobileMediaId: draft.hero.heroMobileImageMediaId || undefined,
      isVisible: draft.hero.showPortrait,
    },
    { slotKey: 'brand_logo', mediaId: draft.settings.logoMediaId },
    { slotKey: 'footer_emblem', mediaId: draft.settings.logoMediaId },
    {
      slotKey: 'chart_bridge',
      mediaId: draft.chartBridge.imageMediaId,
      isVisible: draft.chartBridge.isVisible,
    },
    { slotKey: 'astrologer_main', mediaId: draft.astrologer.mainImageMediaId },
    { slotKey: 'faq_side', mediaId: draft.astrologer.faqSideImageMediaId },
    { slotKey: 'promo_banner', mediaId: draft.settings.promoBannerMediaId },
  ];

  const updateSlotStmt = db.prepare(`
    UPDATE image_assignments
    SET media_id = ?,
        mobile_media_id = CASE WHEN slot_key = 'hero_portrait' THEN ? ELSE COALESCE(?, mobile_media_id) END,
        is_visible = COALESCE(?, is_visible),
        updated_at = ?
    WHERE slot_key = ?
  `);

  for (const mapping of slotMappings) {
    if (mapping.mediaId) {
      updateSlotStmt.run(
        mapping.mediaId,
        mapping.mobileMediaId ?? null,
        mapping.mobileMediaId ?? null,
        typeof mapping.isVisible === 'boolean' ? (mapping.isVisible ? 1 : 0) : null,
        now,
        mapping.slotKey
      );
    }
  }

  return now;
}

export function unpublishBundle(): void {
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE site_documents SET is_published = 0, updated_at = ? WHERE doc_key = 'published'
  `).run(now);
}

export function hasUnpublishedChanges(): boolean {
  const draft = db.prepare("SELECT json_data FROM site_documents WHERE doc_key = 'draft'").get() as {
    json_data: string;
  };
  const pub = db
    .prepare("SELECT json_data FROM site_documents WHERE doc_key = 'published'")
    .get() as { json_data: string };
  return draft.json_data !== pub.json_data;
}

export function createInquiryRecord(
  payload: InquiryPayload,
  notifiedEmail: string,
  emailDeliveryStatus: string
): InquiryRecord {
  const id = `INQ-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const createdAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO inquiries (
      id, full_name, email, phone, whatsapp, date_of_birth, time_of_birth,
      place_of_birth, approximate_birth_time, consultation_topic, preferred_format,
      preferred_date, preferred_time, detailed_question, consent_accepted,
      language, status, admin_notes, notified_email, email_delivery_status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', '', ?, ?, ?)
  `).run(
    id,
    payload.fullName.trim(),
    payload.email.trim(),
    payload.phone.trim(),
    payload.whatsapp.trim(),
    payload.dateOfBirth.trim(),
    payload.timeOfBirth.trim(),
    payload.placeOfBirth.trim(),
    payload.approximateBirthTime ? 1 : 0,
    payload.consultationTopic.trim(),
    payload.preferredFormat.trim(),
    payload.preferredDate.trim(),
    payload.preferredTime.trim(),
    payload.detailedQuestion.trim(),
    payload.consentAccepted ? 1 : 0,
    payload.language === 'en' ? 'en' : 'hi',
    notifiedEmail,
    emailDeliveryStatus,
    createdAt
  );

  const logId = `EML-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  db.prepare(`
    INSERT INTO email_notifications (id, inquiry_id, recipient_email, subject, body_preview, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    logId,
    id,
    notifiedEmail,
    `New Consultation Inquiry (${id}) — ${payload.fullName.trim()}`,
    `Topic: ${payload.consultationTopic} | Format: ${payload.preferredFormat} | Date: ${payload.preferredDate}`,
    emailDeliveryStatus,
    createdAt
  );

  return {
    ...payload,
    id,
    status: 'new',
    adminNotes: '',
    notifiedEmail,
    emailDeliveryStatus,
    createdAt,
  };
}

export function listInquiries(): InquiryRecord[] {
  const rows = db
    .prepare('SELECT * FROM inquiries ORDER BY created_at DESC')
    .all() as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    id: String(row.id),
    fullName: String(row.full_name),
    email: String(row.email),
    phone: String(row.phone),
    whatsapp: String(row.whatsapp),
    dateOfBirth: String(row.date_of_birth),
    timeOfBirth: String(row.time_of_birth),
    placeOfBirth: String(row.place_of_birth),
    approximateBirthTime: Number(row.approximate_birth_time) === 1,
    consultationTopic: String(row.consultation_topic),
    preferredFormat: String(row.preferred_format),
    preferredDate: String(row.preferred_date),
    preferredTime: String(row.preferred_time),
    detailedQuestion: String(row.detailed_question),
    consentAccepted: Number(row.consent_accepted) === 1,
    language: String(row.language) === 'en' ? 'en' : 'hi',
    status: String(row.status) as InquiryRecord['status'],
    adminNotes: String(row.admin_notes || ''),
    notifiedEmail: String(row.notified_email || ''),
    emailDeliveryStatus: String(row.email_delivery_status || ''),
    createdAt: String(row.created_at),
  }));
}

export function updateInquiryRecord(
  id: string,
  patch: { status?: InquiryRecord['status']; adminNotes?: string }
): InquiryRecord | null {
  const existing = listInquiries().find((i) => i.id === id);
  if (!existing) return null;
  const nextStatus = patch.status ?? existing.status;
  const nextNotes = patch.adminNotes ?? existing.adminNotes;
  db.prepare('UPDATE inquiries SET status = ?, admin_notes = ? WHERE id = ?').run(
    nextStatus,
    nextNotes,
    id
  );
  return { ...existing, status: nextStatus, adminNotes: nextNotes };
}

export function deleteInquiryRecord(id: string): boolean {
  const result = db.prepare('DELETE FROM inquiries WHERE id = ?').run(id);
  return result.changes > 0;
}

export function listEmailLogs() {
  const rows = db
    .prepare('SELECT * FROM email_notifications ORDER BY created_at DESC LIMIT 100')
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    inquiryId: String(r.inquiry_id),
    recipientEmail: String(r.recipient_email),
    subject: String(r.subject),
    status: String(r.status),
    createdAt: String(r.created_at),
  }));
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export function getPrimaryAdminUser(): AdminUserRow | null {
  const row = db
    .prepare('SELECT * FROM admin_users ORDER BY created_at ASC LIMIT 1')
    .get() as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function getAdminByEmail(email: string): AdminUserRow | null {
  const row = db
    .prepare('SELECT * FROM admin_users WHERE lower(email) = lower(?)')
    .get(email.trim()) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function createAdminUser(name: string, email: string, passwordHash: string): AdminUserRow {
  const now = new Date().toISOString();
  const id = `ADM-${crypto.randomBytes(4).toString('hex')}`;
  db.prepare(`
    INSERT INTO admin_users (id, name, email, password_hash, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, name.trim(), email.trim().toLowerCase(), passwordHash, now, now);
  return {
    id,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash,
    createdAt: now,
    updatedAt: now,
  };
}

export function updateAdminUserProfile(
  id: string,
  patch: { name?: string; email?: string; passwordHash?: string }
): AdminUserRow | null {
  const row = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;
  const now = new Date().toISOString();
  const nextName = patch.name?.trim() || String(row.name);
  const nextEmail = patch.email?.trim().toLowerCase() || String(row.email);
  const nextHash = patch.passwordHash || String(row.password_hash);
  db.prepare(`
    UPDATE admin_users SET name = ?, email = ?, password_hash = ?, updated_at = ? WHERE id = ?
  `).run(nextName, nextEmail, nextHash, now, id);
  return {
    id,
    name: nextName,
    email: nextEmail,
    passwordHash: nextHash,
    createdAt: String(row.created_at),
    updatedAt: now,
  };
}
