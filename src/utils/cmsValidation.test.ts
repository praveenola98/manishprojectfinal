import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterMediaLibrary,
  formatInrPrice,
  isSafeHttpOrRelativeUrl,
  pickLocalized,
  resolveMediaAsset,
  sortAndFilterActive,
  validateInquiryPayload,
} from './cmsValidation';
import type { MediaAsset } from '../types/cms';

test('pickLocalized defaults to Hindi and falls back gracefully', () => {
  assert.equal(pickLocalized({ hi: 'मनीष ज्योतिष', en: 'Manish Astrology' }, 'hi'), 'मनीष ज्योतिष');
  assert.equal(pickLocalized({ hi: 'मनीष ज्योतिष', en: 'Manish Astrology' }, 'en'), 'Manish Astrology');
  assert.equal(pickLocalized({ hi: '', en: 'Fallback' }, 'hi'), 'Fallback');
});

test('isSafeHttpOrRelativeUrl rejects javascript: and data: XSS URLs', () => {
  assert.equal(isSafeHttpOrRelativeUrl('/uploads/hero.webp'), true);
  assert.equal(isSafeHttpOrRelativeUrl('https://example.com/article'), true);
  assert.equal(isSafeHttpOrRelativeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpOrRelativeUrl('data:text/html,<script>'), false);
  assert.equal(isSafeHttpOrRelativeUrl('//evil.example/a'), false);
});

test('sortAndFilterActive hides inactive entries and sorts by displayOrder', () => {
  const items = [
    { id: 'c', displayOrder: 3, isActive: true },
    { id: 'a', displayOrder: 1, isActive: true },
    { id: 'b', displayOrder: 2, isActive: false },
  ];
  assert.deepEqual(
    sortAndFilterActive(items).map((x) => x.id),
    ['a', 'c']
  );
});

test('validateInquiryPayload validates required fields, birth time option, and consent', () => {
  const invalid = validateInquiryPayload({
    fullName: 'A',
    email: 'not-an-email',
    phone: '123',
    whatsapp: '123',
    dateOfBirth: '',
    timeOfBirth: '',
    approximateBirthTime: false,
    placeOfBirth: '',
    consultationTopic: '',
    preferredFormat: '',
    preferredDate: '',
    preferredTime: '',
    detailedQuestion: 'Hi',
    consentAccepted: false,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.timeOfBirth);
  assert.ok(invalid.errors.consentAccepted);

  const validWithApprox = validateInquiryPayload({
    fullName: 'Rahul Sharma',
    email: 'rahul@example.com',
    phone: '+91 9876543210',
    whatsapp: '+91 9876543210',
    dateOfBirth: '1994-05-12',
    timeOfBirth: '',
    approximateBirthTime: true,
    placeOfBirth: 'Jaipur, Rajasthan',
    consultationTopic: 'Career & business',
    preferredFormat: 'Video consultation',
    preferredDate: '2026-12-20',
    preferredTime: 'Morning (10 AM - 1 PM)',
    detailedQuestion: 'I am considering a career transition early next year and need guidance.',
    consentAccepted: true,
    language: 'hi',
  });
  assert.equal(validWithApprox.valid, true);
});

test('resolveMediaAsset prefers mobile override on mobile viewports and falls back safely when inactive', () => {
  const baseAsset: MediaAsset = {
    id: 'm1',
    title: 'Hero Portrait',
    altHi: 'मनीष जी',
    altEn: 'Manish',
    descriptionHi: '',
    descriptionEn: '',
    category: 'homepage',
    sectionKey: 'hero_portrait',
    url: '/uploads/desktop.webp',
    mobileUrl: '/uploads/mobile.webp',
    mimeType: 'image/webp',
    fileSizeBytes: 1024,
    width: 900,
    height: 1200,
    crop: { x: 45, y: 25, zoom: 1.1 },
    displayOrder: 1,
    isActive: true,
    createdAt: '',
    updatedAt: '',
  };
  const resolvedDesktop = resolveMediaAsset({ m1: baseAsset }, 'm1', { isMobile: false });
  assert.equal(resolvedDesktop.url, '/uploads/desktop.webp');
  assert.equal(resolvedDesktop.objectPosition, '45% 25%');

  const resolvedMobile = resolveMediaAsset({ m1: baseAsset }, 'm1', { isMobile: true });
  assert.equal(resolvedMobile.url, '/uploads/mobile.webp');

  const inactiveAsset = { ...baseAsset, isActive: false };
  const resolvedInactive = resolveMediaAsset({ m1: inactiveAsset }, 'm1');
  assert.equal(resolvedInactive.url, null);

  const slotReplacement: MediaAsset = {
    ...baseAsset,
    id: 'm2',
    url: '/uploads/replaced-hero.webp',
    mobileUrl: undefined,
    crop: { x: 20, y: 10, zoom: 1.2 },
  };
  const slotAssignment = {
    slotKey: 'hero_portrait',
    label: 'Hero',
    category: 'homepage' as const,
    mediaId: 'm2',
    isVisible: true,
    cropOverride: { x: 80, y: 35, zoom: 1.3 },
  };
  const resolvedViaAssignment = resolveMediaAsset(
    { m1: baseAsset, m2: slotReplacement },
    slotAssignment.mediaId || 'm1',
    { isMobile: false, assignment: slotAssignment }
  );
  assert.equal(resolvedViaAssignment.url, '/uploads/replaced-hero.webp');
  assert.equal(resolvedViaAssignment.objectPosition, '80% 35%');
  assert.equal(resolvedViaAssignment.scale, 1.3);

  const resolvedViaAssignmentMobile = resolveMediaAsset(
    { m1: baseAsset, m2: slotReplacement },
    slotAssignment.mediaId || 'm1',
    { isMobile: true, assignment: slotAssignment }
  );
  assert.equal(resolvedViaAssignmentMobile.url, '/uploads/replaced-hero.webp');
});

test('filterMediaLibrary filters by category and search query and formatInrPrice formats Indian currency', () => {
  const assets: MediaAsset[] = [
    {
      id: '1',
      title: 'Hero Manish',
      altHi: 'मुख्य चित्र',
      altEn: 'Hero Portrait',
      descriptionHi: '',
      descriptionEn: '',
      category: 'homepage',
      sectionKey: 'hero',
      url: '/a.jpg',
      mimeType: 'image/jpeg',
      fileSizeBytes: 100,
      width: 100,
      height: 100,
      crop: { x: 50, y: 50, zoom: 1 },
      displayOrder: 1,
      isActive: true,
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '2',
      title: 'Hindustan Times Feature',
      altHi: 'मीडिया',
      altEn: 'Press Card',
      descriptionHi: '',
      descriptionEn: '',
      category: 'media',
      sectionKey: 'media',
      url: '/b.svg',
      mimeType: 'image/svg+xml',
      fileSizeBytes: 100,
      width: 100,
      height: 100,
      crop: { x: 50, y: 50, zoom: 1 },
      displayOrder: 2,
      isActive: true,
      createdAt: '',
      updatedAt: '',
    },
  ];

  assert.equal(filterMediaLibrary(assets, 'media', '').length, 1);
  assert.equal(filterMediaLibrary(assets, 'all', 'manish').length, 1);
  assert.equal(formatInrPrice(51000), '₹51,000');
});
