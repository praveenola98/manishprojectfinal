import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { createServer as createViteServer } from 'vite';
import {
  extractBearerToken,
  hashPassword,
  requireAdminAuth,
  signAdminToken,
  verifyAdminToken,
  verifyEnvAdminPasscode,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth';
import {
  createAdminUser,
  createInquiryRecord,
  createMediaAsset,
  deleteInquiryRecord,
  deleteMediaAssetById,
  getAdminByEmail,
  getDraftBundle,
  getImageAssignments,
  getMediaById,
  getMediaLibrary,
  getMediaUsage,
  getPrimaryAdminUser,
  getPublishedBundle,
  hasUnpublishedChanges,
  listEmailLogs,
  listInquiries,
  publishDraftBundle,
  saveDraftBundle,
  unpublishBundle,
  updateAdminUserProfile,
  updateInquiryRecord,
  updateMediaAsset,
  upsertImageAssignment,
} from './server/db';
import {
  imageUploadMiddleware,
  safeDeleteUploadedFile,
  saveValidatedImage,
  UPLOAD_DIR,
} from './server/upload';
import { isSafeHttpOrRelativeUrl, validateInquiryPayload } from './src/utils/cmsValidation';
import type {
  CropSettings,
  ImageAssignment,
  ImageCategory,
  InquiryPayload,
  MediaAsset,
  SiteContentBundle,
} from './src/types/cms';

const PORT = Number(process.env.PORT) || 3000;

async function dispatchInquiryEmail(
  recipientEmail: string,
  subject: string,
  textBody: string
): Promise<string> {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const port = Number(process.env.SMTP_PORT || 587);

  if (!host || !user || !pass) {
    return 'logged_for_admin_portal';
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    await transporter.sendMail({
      from: user,
      to: recipientEmail,
      subject,
      text: textBody,
    });
    return 'sent_via_smtp';
  } catch {
    return 'smtp_failed_logged';
  }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  // Ensure live CMS & Admin API responses are never stale-cached
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  // Serve uploaded media safely
  app.use(
    '/uploads',
    express.static(UPLOAD_DIR, {
      maxAge: '7d',
      fallthrough: false,
    })
  );

  // Serve seed assets from /public/seed-assets
  app.use(
    '/seed-assets',
    express.static(path.resolve(process.cwd(), 'public/seed-assets'), {
      maxAge: '7d',
    })
  );

  // SEO robots.txt & XML sitemap
  app.get('/robots.txt', (req, res) => {
    const baseUrl =
      process.env.APP_URL?.trim() || `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
        `Sitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = (
      process.env.APP_URL?.trim() || `${req.protocol}://${req.get('host') || 'localhost:3000'}`
    ).replace(/\/$/, '');
    const { publishedAt } = getPublishedBundle();
    const urls = ['/', '/privacy-policy', '/terms-and-conditions'];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeXml(baseUrl + u)}</loc>
    <lastmod>${escapeXml(publishedAt.slice(0, 10))}</lastmod>
    <changefreq>weekly</changefreq>
  </url>`
  )
  .join('\n')}
</urlset>`;
    res.type('application/xml').send(xml);
  });

  // Public site payload
  app.get('/api/site', (_req, res) => {
    const { content, isPublished, publishedAt } = getPublishedBundle();
    const media = getMediaLibrary();
    const assignmentsList = getImageAssignments();
    const mediaById: Record<string, MediaAsset> = {};
    for (const m of media) {
      mediaById[m.id] = m;
    }
    const assignments: Record<string, ImageAssignment> = {};
    for (const a of assignmentsList) {
      assignments[a.slotKey] = a;
    }
    res.json({
      content,
      isPublished,
      publishedAt,
      mediaById,
      assignments,
    });
  });

  // Public inquiry submission (does NOT auto-confirm appointment)
  app.post('/api/inquiries', async (req, res) => {
    const body = req.body as Partial<InquiryPayload>;
    const validation = validateInquiryPayload(body);
    if (!validation.valid) {
      res.status(400).json({ error: 'Validation failed', errors: validation.errors });
      return;
    }

    const { content } = getPublishedBundle();
    const notifyEmail =
      process.env.ADMIN_NOTIFY_EMAIL?.trim() ||
      content.settings.adminNotifyEmail ||
      'consultations@manishastrology.com';

    const subject = `New Consultation Inquiry from ${body.fullName?.trim()}`;
    const textBody = [
      `Name: ${body.fullName}`,
      `Email: ${body.email}`,
      `Phone: ${body.phone}`,
      `WhatsApp: ${body.whatsapp}`,
      `Birth Date: ${body.dateOfBirth}`,
      `Birth Time: ${body.approximateBirthTime ? 'Approximate' : body.timeOfBirth}`,
      `Birth Place: ${body.placeOfBirth}`,
      `Topic: ${body.consultationTopic}`,
      `Format: ${body.preferredFormat}`,
      `Preferred Date & Time: ${body.preferredDate} (${body.preferredTime})`,
      `Question: ${body.detailedQuestion}`,
    ].join('\n');

    const deliveryStatus = await dispatchInquiryEmail(notifyEmail, subject, textBody);
    const saved = createInquiryRecord(
      body as InquiryPayload,
      notifyEmail,
      deliveryStatus
    );

    res.status(201).json({
      inquiryId: saved.id,
      status: saved.status,
      message: 'Inquiry received. Appointment will be confirmed separately by the team.',
    });
  });

  // Admin Auth status
  app.get('/api/admin/auth/status', (req, res) => {
    const primaryAdmin = getPrimaryAdminUser();
    const envPasscodeActive = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const needsSetup = !primaryAdmin && !envPasscodeActive;

    const token = extractBearerToken(req);
    const verified = token ? verifyAdminToken(token) : null;

    res.json({
      needsSetup,
      envPasscodeActive,
      authenticated: Boolean(verified),
      admin: verified
        ? { id: verified.sub, name: verified.name, email: verified.email }
        : null,
    });
  });

  // One-time Admin Setup / Claim route (locked once claimed or if ADMIN_PASSCODE is set)
  app.post('/api/admin/auth/setup', (req, res) => {
    const existing = getPrimaryAdminUser();
    const envPasscodeActive = Boolean(process.env.ADMIN_PASSCODE?.trim());
    if (existing || envPasscodeActive) {
      res.status(409).json({ error: 'Admin account is already configured. Please sign in.' });
      return;
    }

    const { name, email, password } = req.body as {
      name?: string;
      email?: string;
      password?: string;
    };
    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: 'Please enter an administrator name.' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid administrator email.' });
      return;
    }
    if (!password || password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }

    const passwordHash = hashPassword(password);
    const created = createAdminUser(name, email, passwordHash);
    const token = signAdminToken({
      sub: created.id,
      email: created.email,
      name: created.name,
    });

    res.status(201).json({
      token,
      admin: { id: created.id, name: created.name, email: created.email },
    });
  });

  // Admin Login
  app.post('/api/admin/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!password) {
      res.status(400).json({ error: 'Please enter your password.' });
      return;
    }

    // Optional ADMIN_PASSCODE override check
    if (verifyEnvAdminPasscode(password)) {
      const existing = getPrimaryAdminUser();
      const sub = existing?.id || 'env-admin';
      const adminEmail = existing?.email || email?.trim() || 'admin@manishastrology.com';
      const adminName = existing?.name || 'Manish Astrology Admin';
      const token = signAdminToken({ sub, email: adminEmail, name: adminName });
      res.json({
        token,
        admin: { id: sub, name: adminName, email: adminEmail },
      });
      return;
    }

    const primaryAdmin = getPrimaryAdminUser();
    if (!primaryAdmin) {
      res.status(401).json({ error: 'No admin account configured yet.' });
      return;
    }

    const targetAdmin = email?.trim() ? getAdminByEmail(email) : primaryAdmin;
    if (!targetAdmin || !verifyPassword(password, targetAdmin.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAdminToken({
      sub: targetAdmin.id,
      email: targetAdmin.email,
      name: targetAdmin.name,
    });

    res.json({
      token,
      admin: { id: targetAdmin.id, name: targetAdmin.name, email: targetAdmin.email },
    });
  });

  // Protected Admin Endpoints
  app.get('/api/admin/site', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const draft = getDraftBundle();
    const { content: published, publishedAt } = getPublishedBundle();
    const mediaLibrary = getMediaLibrary();
    const assignments = getImageAssignments();
    const inquiries = listInquiries();
    const emailLogs = listEmailLogs();
    const primaryAdmin = getPrimaryAdminUser();

    res.json({
      draft,
      published,
      hasUnpublishedChanges: hasUnpublishedChanges(),
      publishedAt,
      mediaLibrary,
      assignments,
      inquiries,
      emailLogs,
      adminProfile: primaryAdmin
        ? {
            id: primaryAdmin.id,
            name: primaryAdmin.name,
            email: primaryAdmin.email,
            updatedAt: primaryAdmin.updatedAt,
          }
        : {
            id: req.adminUser?.sub || 'env-admin',
            name: req.adminUser?.name || 'Admin',
            email: req.adminUser?.email || 'admin@manishastrology.com',
            updatedAt: new Date().toISOString(),
          },
    });
  });

  // Save draft section or full draft + optional immediate publish
  app.put('/api/admin/draft', requireAdminAuth, (req, res) => {
    const { content, publish } = req.body as {
      content?: SiteContentBundle;
      publish?: boolean;
    };
    if (!content || typeof content !== 'object' || !content.hero || !content.settings) {
      res.status(400).json({ error: 'Invalid content payload.' });
      return;
    }

    // Validate any external article URLs in media coverage
    for (const item of content.mediaCoverage || []) {
      if (item.articleUrl && !isSafeHttpOrRelativeUrl(item.articleUrl)) {
        res.status(400).json({
          error: `Unsafe URL for media coverage "${item.publicationName}". Use http:// or https://.`,
        });
        return;
      }
    }

    saveDraftBundle(content);
    let publishedAt: string | undefined;
    if (publish) {
      publishedAt = publishDraftBundle();
    }
    res.json({
      ok: true,
      hasUnpublishedChanges: hasUnpublishedChanges(),
      publishedAt,
    });
  });

  app.post('/api/admin/publish', requireAdminAuth, (_req, res) => {
    const publishedAt = publishDraftBundle();
    res.json({ ok: true, publishedAt, hasUnpublishedChanges: false });
  });

  app.post('/api/admin/unpublish', requireAdminAuth, (_req, res) => {
    unpublishBundle();
    res.json({ ok: true });
  });

  // Media Library: Upload new image (with optional mobile variant)
  app.post(
    '/api/admin/media/upload',
    requireAdminAuth,
    imageUploadMiddleware.fields([
      { name: 'file', maxCount: 1 },
      { name: 'mobileFile', maxCount: 1 },
    ]),
    (req, res) => {
      try {
        const files = req.files as Record<string, Express.Multer.File[]> | undefined;
        const primaryFile = files?.file?.[0];
        if (!primaryFile) {
          res.status(400).json({ error: 'Please select an image file to upload.' });
          return;
        }

        const savedDesktop = saveValidatedImage(
          primaryFile.buffer,
          primaryFile.originalname,
          'astro'
        );

        let mobileUrl: string | undefined;
        const mobileFile = files?.mobileFile?.[0];
        if (mobileFile) {
          const savedMobile = saveValidatedImage(
            mobileFile.buffer,
            mobileFile.originalname,
            'astro-mob'
          );
          mobileUrl = savedMobile.url;
        }

        const now = new Date().toISOString();
        const id = `media-${crypto.randomBytes(5).toString('hex')}`;
        let crop: CropSettings = { x: 50, y: 50, zoom: 1 };
        if (req.body.crop) {
          try {
            crop = JSON.parse(String(req.body.crop));
          } catch {
            crop = { x: 50, y: 50, zoom: 1 };
          }
        }

        const asset: MediaAsset = {
          id,
          title: String(req.body.title || primaryFile.originalname || 'Uploaded Image').slice(0, 120),
          altHi: String(req.body.altHi || req.body.title || 'मनीष ज्योतिष चित्र').slice(0, 200),
          altEn: String(req.body.altEn || req.body.title || 'Manish Astrology image').slice(0, 200),
          descriptionHi: String(req.body.descriptionHi || '').slice(0, 400),
          descriptionEn: String(req.body.descriptionEn || '').slice(0, 400),
          category: (String(req.body.category || 'other') as ImageCategory),
          sectionKey: String(req.body.sectionKey || 'custom').slice(0, 80),
          url: savedDesktop.url,
          mobileUrl,
          mimeType: savedDesktop.mimeType,
          fileSizeBytes: savedDesktop.fileSizeBytes,
          width: Number(req.body.width || 0),
          height: Number(req.body.height || 0),
          crop,
          displayOrder: Number(req.body.displayOrder || getMediaLibrary().length + 1),
          isActive: req.body.isActive !== 'false',
          createdAt: now,
          updatedAt: now,
        };

        createMediaAsset(asset);
        res.status(201).json({ asset });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Image upload failed.',
        });
      }
    }
  );

  // Media Library: Replace underlying file for an existing MediaAsset without breaking references!
  app.post(
    '/api/admin/media/:id/replace',
    requireAdminAuth,
    imageUploadMiddleware.fields([
      { name: 'file', maxCount: 1 },
      { name: 'mobileFile', maxCount: 1 },
    ]),
    (req, res) => {
      try {
        const existing = getMediaById(String(req.params.id));
        if (!existing) {
          res.status(404).json({ error: 'Media item not found.' });
          return;
        }
        const files = req.files as Record<string, Express.Multer.File[]> | undefined;
        const primaryFile = files?.file?.[0];
        const mobileFile = files?.mobileFile?.[0];

        if (!primaryFile && !mobileFile) {
          res.status(400).json({ error: 'Please select a replacement image file.' });
          return;
        }

        let nextUrl = existing.url;
        let nextMime = existing.mimeType;
        let nextSize = existing.fileSizeBytes;
        let nextMobileUrl = existing.mobileUrl;

        if (primaryFile) {
          const saved = saveValidatedImage(
            primaryFile.buffer,
            primaryFile.originalname,
            'astro-rep'
          );
          if (existing.url.startsWith('/uploads/')) {
            safeDeleteUploadedFile(existing.url);
          }
          nextUrl = saved.url;
          nextMime = saved.mimeType;
          nextSize = saved.fileSizeBytes;
        }

        if (mobileFile) {
          const savedMob = saveValidatedImage(
            mobileFile.buffer,
            mobileFile.originalname,
            'astro-mob'
          );
          if (existing.mobileUrl && existing.mobileUrl.startsWith('/uploads/')) {
            safeDeleteUploadedFile(existing.mobileUrl);
          }
          nextMobileUrl = savedMob.url;
        }

        let nextCrop = existing.crop;
        if (req.body.crop) {
          try {
            nextCrop = JSON.parse(String(req.body.crop));
          } catch {
            // keep existing
          }
        }

        const updated = updateMediaAsset(existing.id, {
          url: nextUrl,
          mobileUrl: nextMobileUrl,
          mimeType: nextMime,
          fileSizeBytes: nextSize,
          width: Number(req.body.width || existing.width),
          height: Number(req.body.height || existing.height),
          crop: nextCrop,
          title: req.body.title ? String(req.body.title) : existing.title,
          altHi: req.body.altHi ? String(req.body.altHi) : existing.altHi,
          altEn: req.body.altEn ? String(req.body.altEn) : existing.altEn,
        });

        res.json({ asset: updated });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Failed to replace image.',
        });
      }
    }
  );

  app.put('/api/admin/media/:id', requireAdminAuth, (req, res) => {
    const id = String(req.params.id);
    const body = (req.body || {}) as Partial<MediaAsset>;
    const safePatch: Partial<Omit<MediaAsset, 'id' | 'createdAt'>> = {};
    if (typeof body.title === 'string') safePatch.title = body.title.slice(0, 120);
    if (typeof body.altHi === 'string') safePatch.altHi = body.altHi.slice(0, 200);
    if (typeof body.altEn === 'string') safePatch.altEn = body.altEn.slice(0, 200);
    if (typeof body.descriptionHi === 'string') safePatch.descriptionHi = body.descriptionHi.slice(0, 400);
    if (typeof body.descriptionEn === 'string') safePatch.descriptionEn = body.descriptionEn.slice(0, 400);
    if (typeof body.category === 'string') safePatch.category = body.category as ImageCategory;
    if (typeof body.sectionKey === 'string') safePatch.sectionKey = body.sectionKey.slice(0, 80);
    if (body.crop && typeof body.crop === 'object') {
      safePatch.crop = {
        x: Number.isFinite(Number(body.crop.x)) ? Math.min(100, Math.max(0, Number(body.crop.x))) : 50,
        y: Number.isFinite(Number(body.crop.y)) ? Math.min(100, Math.max(0, Number(body.crop.y))) : 50,
        zoom: Number.isFinite(Number(body.crop.zoom)) ? Math.min(2.5, Math.max(1, Number(body.crop.zoom))) : 1,
      };
    }
    if (typeof body.displayOrder === 'number' && Number.isFinite(body.displayOrder)) {
      safePatch.displayOrder = body.displayOrder;
    }
    if (typeof body.isActive === 'boolean') safePatch.isActive = body.isActive;

    const updated = updateMediaAsset(id, safePatch);
    if (!updated) {
      res.status(404).json({ error: 'Media item not found.' });
      return;
    }
    res.json({ asset: updated });
  });

  app.get('/api/admin/media/:id/usage', requireAdminAuth, (req, res) => {
    const usages = getMediaUsage(String(req.params.id));
    res.json({ usages });
  });

  app.delete('/api/admin/media/:id', requireAdminAuth, (req, res) => {
    const id = String(req.params.id);
    const existing = getMediaById(id);
    if (!existing) {
      res.status(404).json({ error: 'Media item not found.' });
      return;
    }
    const usages = getMediaUsage(id);
    const force = req.query.force === 'true';
    if (usages.length > 0 && !force) {
      res.status(409).json({
        error: 'This image is currently used on the website. Confirm deletion to clear its references safely.',
        usages,
      });
      return;
    }

    if (existing.url.startsWith('/uploads/')) {
      safeDeleteUploadedFile(existing.url);
    }
    if (existing.mobileUrl && existing.mobileUrl.startsWith('/uploads/')) {
      safeDeleteUploadedFile(existing.mobileUrl);
    }

    deleteMediaAssetById(id);
    res.json({ ok: true, usagesCleared: usages });
  });

  app.put('/api/admin/image-assignments', requireAdminAuth, (req, res) => {
    const assignment = req.body as ImageAssignment;
    if (!assignment.slotKey || !assignment.mediaId) {
      res.status(400).json({ error: 'slotKey and mediaId are required.' });
      return;
    }
    const saved = upsertImageAssignment(assignment);
    res.json({ assignment: saved });
  });

  // Inquiry management
  app.patch('/api/admin/inquiries/:id', requireAdminAuth, (req, res) => {
    const updated = updateInquiryRecord(String(req.params.id), req.body);
    if (!updated) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    res.json({ inquiry: updated });
  });

  app.delete('/api/admin/inquiries/:id', requireAdminAuth, (req, res) => {
    const deleted = deleteInquiryRecord(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Admin Profile update
  app.put('/api/admin/profile', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const primary = getPrimaryAdminUser();
    const { name, email, newPassword } = req.body as {
      name?: string;
      email?: string;
      newPassword?: string;
    };

    if (!primary) {
      if (!newPassword || newPassword.length < 8) {
        res.status(400).json({ error: 'Please provide a password (min 8 chars) to save a profile.' });
        return;
      }
      const created = createAdminUser(
        name || 'Manish Astrology Admin',
        email || 'admin@manishastrology.com',
        hashPassword(newPassword)
      );
      res.json({
        profile: {
          id: created.id,
          name: created.name,
          email: created.email,
          updatedAt: created.updatedAt,
        },
      });
      return;
    }

    const updated = updateAdminUserProfile(primary.id, {
      name,
      email,
      passwordHash: newPassword && newPassword.length >= 8 ? hashPassword(newPassword) : undefined,
    });

    res.json({
      profile: updated
        ? {
            id: updated.id,
            name: updated.name,
            email: updated.email,
            updatedAt: updated.updatedAt,
          }
        : null,
    });
  });

  // Serve Vite in development or static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Manish Astrology server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
