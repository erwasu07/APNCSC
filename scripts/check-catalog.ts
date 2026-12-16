/**
 * Catalog & Homepage Feed Integrity Check
 * Verifies preservation of the 76 CSC services, static Sarkari catalog (> 234 articles),
 * authoritative fee calculation, and procurement/tender exclusion on homepage buckets.
 *
 * Run with: npx tsx scripts/check-catalog.ts
 */

import assert from 'node:assert/strict';
import { SERVICES_LIST, CATEGORY_LABELS } from '../src/servicesData';
import { SARKARI_DATA } from '../src/data/sarkariData';
import { computeServicePricingBreakdown } from '../src/utils/servicePricing';
import { buildHomepageFeedData } from '../src/utils/homepageFeed';
import { detectProcurementOrVendorNotice } from '../src/utils/noticeClassification';
import { checkServiceCheckoutEligibility, calculateAuthoritativePrice } from '../src/server/payu';
import type { SarkariItem } from '../src/data/sarkariMeta';

let passed = 0;
function check(name: string, fn: () => void): void {
  fn();
  passed += 1;
  console.log(`  [PASS] ${name}`);
}

console.log('Running CSC Dost catalog & homepage feed checks...');

check('Preserves exact 76 CSC services with unique IDs and valid categories', () => {
  assert.equal(SERVICES_LIST.length, 76, `Expected 76 services, found ${SERVICES_LIST.length}`);
  const ids = new Set<string>();
  for (const svc of SERVICES_LIST) {
    assert.ok(svc.id && svc.id.trim().length > 0, 'Service missing id');
    assert.ok(!ids.has(svc.id), `Duplicate service id: ${svc.id}`);
    ids.add(svc.id);
    assert.ok(svc.name && svc.name.trim().length > 0, `Service ${svc.id} missing name`);
    assert.ok(svc.description && svc.description.trim().length > 0, `Service ${svc.id} missing description`);
    assert.ok(svc.category in CATEGORY_LABELS, `Unknown category "${svc.category}" on ${svc.id}`);
    assert.ok(Array.isArray(svc.requirements) && svc.requirements.length > 0, `Missing requirements on ${svc.id}`);
  }
});

check('Authoritative server fee calculation matches catalog pricing without double-counting', () => {
  const eligibles = SERVICES_LIST.filter(
    (s) => !s.checkoutBlocked && !s.complianceReviewRequired && !s.officialVerificationPending
  );
  assert.ok(eligibles.length > 0, 'Expected at least one checkout-eligible service');

  for (const svc of eligibles.slice(0, 15)) {
    const breakdown = computeServicePricingBreakdown(svc);
    const serverPrice = calculateAuthoritativePrice(svc.id, 'General/OBC', 'digital', SERVICES_LIST);
    assert.ok(Number.isFinite(serverPrice.totalAmount) && serverPrice.totalAmount > 0);
    if (!breakdown.isMultiRate && breakdown.finalCustomerPriceNumeric !== null) {
      assert.equal(serverPrice.totalAmount, Math.max(1, breakdown.finalCustomerPriceNumeric));
    }
    const elig = checkServiceCheckoutEligibility(svc.id, SERVICES_LIST);
    assert.equal(elig.allowed, true);
  }
});

check('Static Sarkari catalog preserves >= 234 articles with unique IDs', () => {
  assert.ok(SARKARI_DATA.length >= 234, `Expected >= 234 articles, found ${SARKARI_DATA.length}`);
  const ids = new Set<string>();
  for (const item of SARKARI_DATA) {
    assert.ok(item.id && item.id.trim().length > 0, 'Article missing id');
    assert.ok(!ids.has(item.id), `Duplicate article id: ${item.id}`);
    ids.add(item.id);
    assert.ok(item.title && item.title.trim().length > 0, `Article ${item.id} missing title`);
  }
});

check('Homepage feed excludes injected procurement/tender items and IBPS RHEL notice across all buckets', () => {
  const syntheticProcurement: SarkariItem = {
    id: 'test-ibps-redhat-tender-2026',
    title: 'IBPS Request for Proposal (RFP) for Red Hat Enterprise Linux Server Licence Renewal 2026',
    category: 'banking_jobs',
    postDate: '15/12/2026',
    startDate: '15/12/2026',
    lastDate: '29/12/2026',
    shortInfo: 'Notice inviting sealed quotation and tender bids from authorized OEM partners for Red Hat Enterprise Linux license renewal.',
    eligibility: 'Registered Red Hat Premier Partner / Vendor',
    officialLink: 'https://www.ibps.in/tender-rhel-2026',
    isNew: true,
    publicationStatus: 'published',
  };

  assert.equal(
    detectProcurementOrVendorNotice({
      title: syntheticProcurement.title,
      shortInfo: syntheticProcurement.shortInfo,
    }).isProcurement,
    true
  );

  const feed = buildHomepageFeedData([...SARKARI_DATA, syntheticProcurement]);
  const bucketItems = [
    ...feed.buckets.jobs,
    ...feed.buckets.admit_card,
    ...feed.buckets.results,
    ...feed.buckets.answer_key,
    ...feed.buckets.admission,
  ];
  assert.equal(
    bucketItems.some((item) => item.id === syntheticProcurement.id),
    false,
    'Procurement notice must never appear in homepage buckets'
  );
  assert.equal(
    feed.closingSoonDeadlines.some((entry) => entry.item.id === syntheticProcurement.id),
    false,
    'Procurement notice must never appear in Closing Soon deadlines'
  );
  assert.ok(feed.buckets.jobs.length > 0, 'Homepage jobs bucket should remain populated');
});

console.log(`Catalog verification passed (${passed}/${passed} checks).`);
