import { effectiveMode } from './server/publishingV8';
import fs from 'fs';
import path from 'path';
import { ContactRequest, Appointment, Announcement, GalleryItem, WebsiteSettings, AnalyticsStats } from './types';
import type { SarkariItem } from './data/sarkariMeta';
import {
  auditAndNormalizePostCategory,
  classifySarkariNotice,
  detectProcurementOrVendorNotice,
  type CanonicalNoticeType,
} from './utils/noticeClassification';

export interface StorageDiagnosticsReport {
  storageHealth: 'persistent' | 'ephemeral_warning';
  isEphemeralPath: boolean;
  explicitEnvConfigured: boolean;
  displayDataDir: string;
  displayDbPath: string;
  migrationStatus:
    | 'not_needed'
    | 'existing_preserved'
    | 'migrated_safely'
    | 'rollback_restored'
    | 'fresh_initialized'
    | 'ephemeral_fallback';
  migratedFromDisplay?: string;
  backupCount: number;
  rollbackBackupAvailable: boolean;
  lastCheckedAt: string;
  warning?: string;
}

export function maskServerPathForDisplay(fullPath: string): string {
  const normalized = String(fullPath || '').replace(/\\/g, '/');
  return normalized
    .replace(/^\/home\/[^/]+\//i, '~/')
    .replace(/^\/Users\/[^/]+\//i, '~/')
    .replace(/^[A-Za-z]:\/Users\/[^/]+\//i, '~/');
}

export function detectEphemeralHostingerPath(dirPath: string): {
  isEphemeral: boolean;
  persistentAnchorDir?: string;
  matchedPattern?: string;
} {
  const normalized = path.resolve(dirPath);
  const sep = path.sep === '\\' ? '\\\\' : '/';
  const patterns: Array<{ regex: RegExp; name: string }> = [
    { regex: new RegExp(`^(.*?)${sep}hbuilds${sep}versions${sep}[^${sep}]+(?:${sep}.*)?$`, 'i'), name: 'hbuilds/versions' },
    { regex: new RegExp(`^(.*?)${sep}hbuilds${sep}releases${sep}[^${sep}]+(?:${sep}.*)?$`, 'i'), name: 'hbuilds/releases' },
    { regex: new RegExp(`^(.*?)${sep}\\.builds${sep}source(?:${sep}.*)?$`, 'i'), name: '.builds/source' },
    { regex: new RegExp(`^(.*?)${sep}\\.builds${sep}[^${sep}]+(?:${sep}.*)?$`, 'i'), name: '.builds' },
    { regex: new RegExp(`^(.*?)${sep}releases${sep}[^${sep}]+(?:${sep}.*)?$`, 'i'), name: 'releases' },
  ];

  for (const p of patterns) {
    const m = normalized.match(p.regex);
    if (m && m[1]) {
      return {
        isEphemeral: true,
        persistentAnchorDir: path.resolve(m[1]),
        matchedPattern: p.name,
      };
    }
  }
  return { isEphemeral: false };
}

function isDirectoryWritable(dirPath: string): boolean {
  try {
    fs.mkdirSync(dirPath, { recursive: true });
    const probe = path.join(dirPath, `.csc-write-probe-${process.pid}.tmp`);
    fs.writeFileSync(probe, 'ok', 'utf-8');
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

interface ResolvedStorageSelection {
  dataDir: string;
  dbPath: string;
  explicitEnvConfigured: boolean;
  isEphemeralPath: boolean;
  ephemeralAnchorDir?: string;
  cwdDataDir: string;
  warning?: string;
}

function resolveInitialStorageSelection(): ResolvedStorageSelection {
  const cwd = process.cwd();
  const cwdDataDir = path.join(cwd, 'data');
  const envDir = (process.env.CSC_DATA_DIR || '').trim();

  if (envDir) {
    const resolved = path.resolve(envDir);
    const eph = detectEphemeralHostingerPath(resolved);
    return {
      dataDir: resolved,
      dbPath: path.join(resolved, 'db.json'),
      explicitEnvConfigured: true,
      isEphemeralPath: eph.isEphemeral,
      ephemeralAnchorDir: eph.persistentAnchorDir,
      cwdDataDir,
      warning: eph.isEphemeral
        ? 'CSC_DATA_DIR points inside a versioned deployment folder. Update CSC_DATA_DIR to a permanent folder outside hbuilds/versions.'
        : undefined,
    };
  }

  const cwdEph = detectEphemeralHostingerPath(cwd);
  if (cwdEph.isEphemeral && cwdEph.persistentAnchorDir) {
    const autoPersistentDir = path.join(cwdEph.persistentAnchorDir, 'persistent-data');
    if (isDirectoryWritable(autoPersistentDir)) {
      return {
        dataDir: autoPersistentDir,
        dbPath: path.join(autoPersistentDir, 'db.json'),
        explicitEnvConfigured: false,
        isEphemeralPath: false,
        ephemeralAnchorDir: cwdEph.persistentAnchorDir,
        cwdDataDir,
      };
    }
    return {
      dataDir: cwdDataDir,
      dbPath: path.join(cwdDataDir, 'db.json'),
      explicitEnvConfigured: false,
      isEphemeralPath: true,
      ephemeralAnchorDir: cwdEph.persistentAnchorDir,
      cwdDataDir,
      warning:
        'Application is running inside an ephemeral deployment directory and parent persistent-data folder was not writable. Set CSC_DATA_DIR in Hostinger environment variables to a permanent directory outside hbuilds/versions.',
    };
  }

  return {
    dataDir: cwdDataDir,
    dbPath: path.join(cwdDataDir, 'db.json'),
    explicitEnvConfigured: false,
    isEphemeralPath: false,
    cwdDataDir,
  };
}

const STORAGE_SELECTION = resolveInitialStorageSelection();
const DATA_DIR = STORAGE_SELECTION.dataDir;
const DB_PATH = STORAGE_SELECTION.dbPath;

let storageMigrationStatus: StorageDiagnosticsReport['migrationStatus'] = STORAGE_SELECTION.isEphemeralPath
  ? 'ephemeral_fallback'
  : 'not_needed';
let storageMigratedFromDisplay: string | undefined;
let storageRollbackBackupAvailable = false;
let storageMigrationWarning: string | undefined = STORAGE_SELECTION.warning;

export function getResolvedDataDir(): string {
  return DATA_DIR;
}

export function getResolvedDbPath(): string {
  return DB_PATH;
}

export function getStorageDiagnostics(): StorageDiagnosticsReport {
  let backupCount = 0;
  try {
    const backupDir = path.join(DATA_DIR, 'auto-backups');
    if (fs.existsSync(backupDir)) {
      backupCount = fs.readdirSync(backupDir).filter((f) => f.endsWith('.json')).length;
    }
  } catch {}
  return {
    storageHealth: STORAGE_SELECTION.isEphemeralPath ? 'ephemeral_warning' : 'persistent',
    isEphemeralPath: STORAGE_SELECTION.isEphemeralPath,
    explicitEnvConfigured: STORAGE_SELECTION.explicitEnvConfigured,
    displayDataDir: maskServerPathForDisplay(DATA_DIR),
    displayDbPath: maskServerPathForDisplay(DB_PATH),
    migrationStatus: storageMigrationStatus,
    migratedFromDisplay: storageMigratedFromDisplay,
    backupCount,
    rollbackBackupAvailable: storageRollbackBackupAvailable || backupCount > 0,
    lastCheckedAt: new Date().toISOString(),
    warning: storageMigrationWarning,
  };
}

interface DatabaseSchema {
  protectNoticeAds?: boolean;
  settings: WebsiteSettings;
  announcements: Announcement[];
  gallery: GalleryItem[];
  contactRequests: ContactRequest[];
  appointments: Appointment[];
  deletedAppointmentIds?: string[];
  views: number;
  lastIssuedTokenSeq?: number;
  customPosts?: any[];
  postThumbnails?: Record<string, { thumbnailUrl: string; supabaseUrl?: string; localUrl?: string; spec?: any; updatedAt: string }>;
  pushSubscriptions?: any[];
  pushNotifications?: any[];
  pushSettings?: { autoPublishPush: boolean; welcomePushEnabled: boolean };
  paymentTransactions?: any[];
  monitorSources?: MonitorSourceRecord[];
  reviewQueue?: ReviewQueueItem[];
  monitorRuns?: MonitorRunRecord[];
  whatsappAlertSettings?: WhatsAppAlertSettings;
  whatsappAlertState?: WhatsAppAlertState;
  whatsappAlertLogs?: WhatsAppAlertLogRecord[];
  guideStates?: Record<string, GuideVerificationState>;
  guideVerificationLogs?: GuideVerificationLog[];
  postHealthOverrides?: Record<string, PostHealthOverride>;
  serviceHealthOverrides?: Record<string, ServiceHealthOverride>;
  serviceCsvBackups?: ServiceCsvBackupMeta[];
  serviceClusterOverrides?: Record<string, ServiceClusterOverrideRecord>;
  serviceStats?: Record<string, ServiceDemandRecord>;
  approvedServiceMerges?: Record<string, ApprovedServiceMerge>;
  contentHealthLogs?: ContentHealthLog[];
  formArticleOverrides?: Record<string, FormArticleOverrideRecord>;
  formDownloadStats?: Record<string, FormDownloadStatsRecord>;
  autoSyncSettings?: AutoSyncSettings;
  autoSyncState?: AutoSyncState;
  autoSyncUniqueIndex?: AutoSyncUniqueIndex;
  autoSyncRuns?: AutoSyncRunRecord[];
  autoSyncJobs?: AutoSyncJobRecord[];
  autoSyncSourceHealth?: Record<string, AutoSyncSourceHealth>;
  autoSyncNotifications?: AutoSyncNotificationRecord[];
  autoSyncVerifiedDates?: Record<string, AutoSyncVerifiedDateRecord>;
  autoSyncHttpCache?: Record<string, AutoSyncHttpCacheEntry>;
  autoSyncDeferredRetries?: AutoSyncDeferredRetryRecord[];
  draftLifecycleLog?: DraftLifecycleEvent[];
  adsensePageControls?: Record<string, AdsensePageControlRecord>;
  socialAutomation?: Record<string, any>;
}

export interface AdsensePageControlRecord {
  id: string;
  excludeAds?: boolean;
  reviewed?: boolean;
  reviewedAt?: string;
  reviewedBy?: string;
  seoTitle?: string;
  seoDescription?: string;
  updatedAt?: string;
}

export interface DraftLifecycleEvent {
  id: string;
  postId: string;
  title: string;
  org?: string;
  category?: string;
  action: 'draft_created' | 'published' | 'deleted' | 'archived' | 'merged' | 'dismissed' | 'restored' | 'metadata_repaired';
  previousStatus?: string;
  newStatus?: string;
  timestamp: string;
  actor?: string;
  notes?: string;
}

export interface FormArticleOverrideRecord {
  slug: string;
  title?: string;
  seoTitle?: string;
  seoDescription?: string;
  shortInfo?: string;
  publicationStatus?: 'published' | 'draft';
  updatedAt?: string;
  faq?: Array<{ question: string; answer: string }>;
  formArticle?: Record<string, any>;
}

export interface FormDownloadStatsRecord {
  clicks: number;
  lastDownloadedAt?: string;
}

const DEFAULT_DB: DatabaseSchema = {
  settings: {
    cafeName: "CSC DOST",
    phone: "+91 70068 33767, +91 96821 32895",
    whatsapp: "+91 70068 33767",
    email: "urnxtfd@gmail.com",
    address: "Sangran Qazigund, Sangran Qazigund, Anantnag, Jammu and Kashmir 192221",
    officeHours: "Mon - Sat: 08:30 AM - 08:00 PM, Sun: 10:00 AM - 04:00 PM",
    googleMapsEmbed: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3501.996452296068!2d77.21833441508272!3d28.630041982417724!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390cfd3637e19e75%3A0x6b7a544f84c4f9a7!2sConnaught%20Place%2C%20New%20Delhi%2C%20Delhi%20110001!5e0!3m2!1sen!2sin!4v1680000000000!5m2!1sen!2sin",
    seoTitle: "CSC DOST",
    seoDescription: "CSC DOST (www.cscdost.com) - Authorized CSC E-Governance and Digital Services Portal. Apply for PAN, Aadhaar updates, Ayushman Bharat card, Voter ID, and digital services.",
    seoKeywords: "cscdost, CSC DOST, cscdost.com, www.cscdost.com, cyber cafe, CSC center, PAN card application, Aadhaar update, online form filling, printing"
  },
  announcements: [
    {
      "id": "ann-1",
      "title": "New PM Kisan Samman Nidhi 17th Installment KYC Open",
      "content": "All farmers registered under PM Kisan are requested to complete their e-KYC at our center before the end of this month to receive their installment seamlessly. Please bring your Aadhaar and linked mobile phone.",
      "type": "warning",
      "date": "2026-07-10T10:00:00.000Z",
      "active": true
    }
  ],
  gallery: [],
  contactRequests: [],
  appointments: [],
  deletedAppointmentIds: [],
  views: 0,
  customPosts: [],
  postThumbnails: {},
  pushSubscriptions: [],
  pushNotifications: [],
  pushSettings: { autoPublishPush: true, welcomePushEnabled: true },
  paymentTransactions: [],
  monitorSources: [],
  reviewQueue: [],
  monitorRuns: [],
  whatsappAlertSettings: {
    enabled: true,
    dailySummary: true,
    urgentAlerts: true,
    failureAlerts: true,
    quietHoursEnabled: true,
    quietStartIst: '22:00',
    quietEndIst: '06:30'
  },
  whatsappAlertState: {
    queuedDuringQuietHours: null,
    lastUrgentAlertByKey: {},
    dailySentCounts: {},
    limitReachedSentDate: '',
    lastFailureWarning: null,
    lastScheduledSlotKey: ''
  },
  whatsappAlertLogs: [],
  guideStates: {},
  guideVerificationLogs: [],
  postHealthOverrides: {},
  serviceHealthOverrides: {},
  serviceClusterOverrides: {},
  serviceStats: {},
  approvedServiceMerges: {},
  contentHealthLogs: [],
  formArticleOverrides: {},
  formDownloadStats: {},
  adsensePageControls: {},
  autoSyncSettings: {
    autoPublishEnabled: false,
    publishMode: 'draft_only',
    initialCutoffDateIst: '2026-12-11',
    overlapHours: 48,
    scheduleHoursIst: [8, 14, 20],
    maxPostsPerRun: 40,
    minAutoPublishConfidence: 95,
  },
  autoSyncState: {
    totalAutoPublished: 0,
    totalAutoUpdated: 0,
    totalDuplicatesSkipped: 0,
    totalDraftsQueued: 0,
    lastScheduledSlotKey: '',
  },
  autoSyncUniqueIndex: {
    slugs: {},
    urlHashes: {},
    pdfHashes: {},
    compositeKeys: {},
  },
  autoSyncRuns: [],
  autoSyncJobs: [],
  autoSyncSourceHealth: {},
  autoSyncNotifications: [],
  autoSyncVerifiedDates: {},
  autoSyncHttpCache: {},
  autoSyncDeferredRetries: [],
  draftLifecycleLog: [],
};

let memoryDb: DatabaseSchema | null = null;
let lastLoadedMtimeMs = 0;
let lastStatCheckedAt = 0;
let dbRevision = 0;
const dbMutationListeners = new Set<() => void>();

export function getDbRevision(): number {
  return dbRevision;
}

export function onDbMutated(listener: () => void): () => void {
  dbMutationListeners.add(listener);
  return () => {
    dbMutationListeners.delete(listener);
  };
}

function notifyDbMutated(): void {
  dbRevision += 1;
  for (const listener of dbMutationListeners) {
    try {
      listener();
    } catch {
      // Never let a cache listener break DB writes
    }
  }
}

function normalizeLoadedDb(parsed: any): DatabaseSchema {
  if (!parsed.appointments) parsed.appointments = [];
  if (!parsed.deletedAppointmentIds) parsed.deletedAppointmentIds = [];
  if (!parsed.contactRequests) parsed.contactRequests = [];
  if (!parsed.announcements) parsed.announcements = [];
  if (!parsed.gallery) parsed.gallery = [];
  if (!parsed.customPosts) parsed.customPosts = [];
  if (!parsed.postThumbnails) parsed.postThumbnails = {};
  if (!parsed.pushSubscriptions) parsed.pushSubscriptions = [];
  if (!parsed.pushNotifications) parsed.pushNotifications = [];
  if (!parsed.pushSettings) parsed.pushSettings = { autoPublishPush: true, welcomePushEnabled: true };
  if (!parsed.paymentTransactions) parsed.paymentTransactions = [];
  if (!Array.isArray(parsed.monitorSources)) parsed.monitorSources = [];
  if (!Array.isArray(parsed.reviewQueue)) parsed.reviewQueue = [];
  if (!Array.isArray(parsed.monitorRuns)) parsed.monitorRuns = [];
  if (!parsed.whatsappAlertSettings) parsed.whatsappAlertSettings = { ...DEFAULT_WHATSAPP_ALERT_SETTINGS };
  if (!parsed.whatsappAlertState) parsed.whatsappAlertState = { ...DEFAULT_WHATSAPP_ALERT_STATE };
  if (!Array.isArray(parsed.whatsappAlertLogs)) parsed.whatsappAlertLogs = [];
  if (!parsed.guideStates || typeof parsed.guideStates !== 'object') parsed.guideStates = {};
  if (!Array.isArray(parsed.guideVerificationLogs)) parsed.guideVerificationLogs = [];
  if (!parsed.postHealthOverrides || typeof parsed.postHealthOverrides !== 'object') parsed.postHealthOverrides = {};
  if (!parsed.serviceHealthOverrides || typeof parsed.serviceHealthOverrides !== 'object') parsed.serviceHealthOverrides = {};
  if (!parsed.serviceClusterOverrides || typeof parsed.serviceClusterOverrides !== 'object') parsed.serviceClusterOverrides = {};
  if (!parsed.serviceStats || typeof parsed.serviceStats !== 'object') parsed.serviceStats = {};
  if (!parsed.approvedServiceMerges || typeof parsed.approvedServiceMerges !== 'object') parsed.approvedServiceMerges = {};
  if (!Array.isArray(parsed.contentHealthLogs)) parsed.contentHealthLogs = [];
  if (!parsed.formArticleOverrides || typeof parsed.formArticleOverrides !== 'object') parsed.formArticleOverrides = {};
  if (!parsed.formDownloadStats || typeof parsed.formDownloadStats !== 'object') parsed.formDownloadStats = {};
  if (!parsed.autoSyncSettings || typeof parsed.autoSyncSettings !== 'object') {
    parsed.autoSyncSettings = { ...DEFAULT_AUTO_SYNC_SETTINGS };
  }
  if (!parsed.autoSyncState || typeof parsed.autoSyncState !== 'object') {
    parsed.autoSyncState = { ...DEFAULT_AUTO_SYNC_STATE };
  }
  if (!parsed.autoSyncUniqueIndex || typeof parsed.autoSyncUniqueIndex !== 'object') {
    parsed.autoSyncUniqueIndex = { slugs: {}, urlHashes: {}, pdfHashes: {}, compositeKeys: {} };
  } else {
    if (!parsed.autoSyncUniqueIndex.slugs) parsed.autoSyncUniqueIndex.slugs = {};
    if (!parsed.autoSyncUniqueIndex.urlHashes) parsed.autoSyncUniqueIndex.urlHashes = {};
    if (!parsed.autoSyncUniqueIndex.pdfHashes) parsed.autoSyncUniqueIndex.pdfHashes = {};
    if (!parsed.autoSyncUniqueIndex.compositeKeys) parsed.autoSyncUniqueIndex.compositeKeys = {};
  }
  if (!Array.isArray(parsed.autoSyncRuns)) parsed.autoSyncRuns = [];
  if (!Array.isArray(parsed.autoSyncJobs)) parsed.autoSyncJobs = [];
  if (!parsed.autoSyncSourceHealth || typeof parsed.autoSyncSourceHealth !== 'object') parsed.autoSyncSourceHealth = {};
  if (!Array.isArray(parsed.autoSyncNotifications)) parsed.autoSyncNotifications = [];
  if (!parsed.autoSyncVerifiedDates || typeof parsed.autoSyncVerifiedDates !== 'object') parsed.autoSyncVerifiedDates = {};
  if (!parsed.autoSyncHttpCache || typeof parsed.autoSyncHttpCache !== 'object') parsed.autoSyncHttpCache = {};
  if (!Array.isArray(parsed.autoSyncDeferredRetries)) parsed.autoSyncDeferredRetries = [];
  if (!Array.isArray(parsed.draftLifecycleLog)) parsed.draftLifecycleLog = [];
  if (!parsed.adsensePageControls || typeof parsed.adsensePageControls !== 'object') parsed.adsensePageControls = {};
  if (!parsed.socialAutomation || typeof parsed.socialAutomation !== 'object') parsed.socialAutomation = {};

  // Normalize legacy placeholder settings email on disk to urnxtfd@gmail.com
  const curEmail = String(parsed.settings?.email || '').trim().toLowerCase();
  if (
    !curEmail ||
    curEmail === 'www.khanday09@gmail.com' ||
    curEmail === 'support@cscdost.com' ||
    curEmail === 'wasimkhanday@gmail.com' ||
    curEmail === 'cscdost.support@gmail.com'
  ) {
    parsed.settings = { ...(parsed.settings || DEFAULT_DB.settings), email: 'urnxtfd@gmail.com' };
  }

  // Permanently filter any appointments matching deletedAppointmentIds
  if (Array.isArray(parsed.deletedAppointmentIds) && parsed.deletedAppointmentIds.length > 0) {
    const delSet = new Set(parsed.deletedAppointmentIds.map((s: string) => String(s).trim().toLowerCase()));
    parsed.appointments = parsed.appointments.filter((a: any) => {
      const aId = String(a.id || '').trim().toLowerCase();
      const aAppId = String(a.appId || '').trim().toLowerCase();
      const aSupaId = String(a.supabaseId || '').trim().toLowerCase();
      return !delSet.has(aId) && !delSet.has(aAppId) && (!aSupaId || !delSet.has(aSupaId));
    });
  }

  return parsed as DatabaseSchema;
}

interface ValidatedDbCandidate {
  filePath: string;
  customPostsCount: number;
  runsCount: number;
  appointmentsCount: number;
  score: number;
  mtimeMs: number;
}

function validateDbJsonFile(filePath: string): ValidatedDbCandidate | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size < 20) return null;
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (!parsed.settings || typeof parsed.settings !== 'object') return null;

    const customPostsCount = Array.isArray(parsed.customPosts) ? parsed.customPosts.length : 0;
    const runsCount = Array.isArray(parsed.autoSyncRuns) ? parsed.autoSyncRuns.length : 0;
    const appointmentsCount = Array.isArray(parsed.appointments) ? parsed.appointments.length : 0;
    const overridesCount =
      (parsed.postHealthOverrides && typeof parsed.postHealthOverrides === 'object'
        ? Object.keys(parsed.postHealthOverrides).length
        : 0) +
      (parsed.formArticleOverrides && typeof parsed.formArticleOverrides === 'object'
        ? Object.keys(parsed.formArticleOverrides).length
        : 0);
    const sourceHealthCount =
      parsed.autoSyncSourceHealth && typeof parsed.autoSyncSourceHealth === 'object'
        ? Object.keys(parsed.autoSyncSourceHealth).length
        : 0;

    // Richness score strongly prioritizes dynamic posts, then runs/appointments/overrides/health
    const score =
      customPostsCount * 1000 +
      appointmentsCount * 50 +
      runsCount * 25 +
      overridesCount * 15 +
      sourceHealthCount * 5;

    return {
      filePath,
      customPostsCount,
      runsCount,
      appointmentsCount,
      score,
      mtimeMs: stat.mtimeMs,
    };
  } catch {
    return null;
  }
}

function discoverMigrationCandidates(targetDbPath: string): ValidatedDbCandidate[] {
  const candidatePaths = new Set<string>();
  const resolvedTarget = path.resolve(targetDbPath);

  const addIfDistinct = (p: string) => {
    const r = path.resolve(p);
    if (r !== resolvedTarget) candidatePaths.add(r);
  };

  // 1. Current build bundle data/db.json (if DATA_DIR was redirected outside hbuilds/versions)
  addIfDistinct(path.join(STORAGE_SELECTION.cwdDataDir, 'db.json'));

  // 2. Sibling Hostinger build versions & parent anchor data/db.json
  const anchor = STORAGE_SELECTION.ephemeralAnchorDir;
  if (anchor) {
    addIfDistinct(path.join(anchor, 'data', 'db.json'));
    for (const sub of ['hbuilds/versions', 'hbuilds/releases', 'releases']) {
      const versionsRoot = path.join(anchor, sub);
      try {
        if (fs.existsSync(versionsRoot) && fs.statSync(versionsRoot).isDirectory()) {
          const entries = fs
            .readdirSync(versionsRoot, { withFileTypes: true })
            .filter((e) => e.isDirectory())
            .slice(0, 25);
          for (const entry of entries) {
            const candidateDb = path.resolve(versionsRoot, entry.name, 'data', 'db.json');
            if (candidateDb.startsWith(path.resolve(versionsRoot) + path.sep)) {
              addIfDistinct(candidateDb);
            }
          }
        }
      } catch {}
    }
  }

  const valid: ValidatedDbCandidate[] = [];
  for (const p of candidatePaths) {
    const info = validateDbJsonFile(p);
    if (info && info.score > 0) {
      valid.push(info);
    }
  }
  valid.sort((a, b) => b.score - a.score || b.mtimeMs - a.mtimeMs);
  return valid;
}

function attemptSafeDbMigrationOnInit(): void {
  const existingTarget = validateDbJsonFile(DB_PATH);

  // Rule A: Never overwrite a populated destination database!
  if (existingTarget && existingTarget.score > 0) {
    storageMigrationStatus = STORAGE_SELECTION.isEphemeralPath ? 'ephemeral_fallback' : 'existing_preserved';
    return;
  }

  // Rule B: If DB_PATH exists on disk but failed JSON validation, back it up instead of silently wiping it!
  if (fs.existsSync(DB_PATH) && !existingTarget) {
    try {
      const backupDir = path.join(DATA_DIR, 'auto-backups');
      fs.mkdirSync(backupDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, '').replace('T', '-');
      const corruptBackup = path.join(backupDir, `db-corrupt-${stamp}.json`);
      fs.copyFileSync(DB_PATH, corruptBackup);
      storageRollbackBackupAvailable = true;
      storageMigrationWarning =
        'Detected a malformed db.json file; a forensic backup was saved before recovery.';
      console.warn(
        `[Storage] Backed up unreadable db.json to ${maskServerPathForDisplay(corruptBackup)} before recovery.`
      );
    } catch {}
  }

  // Rule C: Look for richest valid legacy/sibling db.json to migrate safely (with backups + validation + rollback)
  const candidates = discoverMigrationCandidates(DB_PATH);
  if (candidates.length === 0) {
    return;
  }

  const best = candidates[0];
  const backupDir = path.join(DATA_DIR, 'auto-backups');
  let rollbackPath: string | null = null;

  try {
    fs.mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, '').replace('T', '-');

    // Snapshot existing empty target if present (for rollback)
    if (fs.existsSync(DB_PATH)) {
      rollbackPath = path.join(backupDir, `db-pre-migration-${stamp}.json`);
      fs.copyFileSync(DB_PATH, rollbackPath);
      storageRollbackBackupAvailable = true;
    }

    // Snapshot source candidate before migrating
    const sourceSnapshot = path.join(backupDir, `db-source-snapshot-${stamp}.json`);
    fs.copyFileSync(best.filePath, sourceSnapshot);

    // Atomic copy via temp file
    const tmpTarget = `${DB_PATH}.migrate.${process.pid}.tmp`;
    fs.copyFileSync(best.filePath, tmpTarget);
    const verifiedTmp = validateDbJsonFile(tmpTarget);
    if (!verifiedTmp || verifiedTmp.customPostsCount < best.customPostsCount) {
      try {
        fs.unlinkSync(tmpTarget);
      } catch {}
      throw new Error('Post-copy integrity validation failed');
    }

    fs.renameSync(tmpTarget, DB_PATH);
    const verifiedFinal = validateDbJsonFile(DB_PATH);
    if (!verifiedFinal) {
      throw new Error('Final migrated db.json validation failed');
    }

    storageMigrationStatus = 'migrated_safely';
    storageMigratedFromDisplay = maskServerPathForDisplay(best.filePath);
    storageRollbackBackupAvailable = true;
    console.log(
      `[Storage] Safely migrated db.json (${verifiedFinal.customPostsCount} dynamic posts, ${verifiedFinal.runsCount} runs) ` +
        `from ${storageMigratedFromDisplay} to ${maskServerPathForDisplay(DB_PATH)}`
    );
  } catch (err: any) {
    // Automatic rollback if anything failed mid-migration
    if (rollbackPath && fs.existsSync(rollbackPath)) {
      try {
        fs.copyFileSync(rollbackPath, DB_PATH);
        storageMigrationStatus = 'rollback_restored';
      } catch {}
    }
    storageMigrationWarning = `Safe migration rolled back: ${err?.message || 'validation failed'}`;
    console.warn('[Storage] Safe db.json migration rolled back:', err?.message || err);
  }
}

// Ensure the directory and file exist safely without ever clobbering existing production data
function initDb() {
  if (memoryDb) return;
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    attemptSafeDbMigrationOnInit();

    if (!fs.existsSync(DB_PATH)) {
      // Only initialize fresh DB when genuinely no existing DB or migration candidate was found
      const tmpInit = `${DB_PATH}.init.${process.pid}.tmp`;
      fs.writeFileSync(tmpInit, JSON.stringify(DEFAULT_DB, null, 2), 'utf-8');
      fs.renameSync(tmpInit, DB_PATH);
      memoryDb = JSON.parse(JSON.stringify(DEFAULT_DB));
      if (storageMigrationStatus === 'not_needed') {
        storageMigrationStatus = 'fresh_initialized';
      }
      try {
        lastLoadedMtimeMs = fs.statSync(DB_PATH).mtimeMs;
        lastStatCheckedAt = Date.now();
      } catch {}
      console.log(`[Storage] Initialized db.json at ${maskServerPathForDisplay(DB_PATH)}`);
    } else {
      const content = fs.readFileSync(DB_PATH, 'utf-8');
      memoryDb = normalizeLoadedDb(JSON.parse(content));
      try {
        lastLoadedMtimeMs = fs.statSync(DB_PATH).mtimeMs;
        lastStatCheckedAt = Date.now();
      } catch {}
    }
  } catch (err) {
    console.warn('initDb filesystem warning (falling back to memory without overwriting disk):', err);
    if (!memoryDb) {
      memoryDb = JSON.parse(JSON.stringify(DEFAULT_DB));
    }
  }
}

let deferredMetricsFlushTimer: ReturnType<typeof setTimeout> | null = null;
let pendingViewsDelta = 0;
const pendingServiceDemandDeltas = new Map<
  string,
  { views: number; clicks: number; enquiries: number; lastViewedAt: string }
>();
const pendingFormDownloadDeltas = new Map<
  string,
  { clicks: number; lastDownloadedAt: string }
>();

function hasPendingMetricDeltas(): boolean {
  return (
    pendingViewsDelta > 0 ||
    pendingServiceDemandDeltas.size > 0 ||
    pendingFormDownloadDeltas.size > 0
  );
}

function clearPendingMetricDeltas(): void {
  pendingViewsDelta = 0;
  pendingServiceDemandDeltas.clear();
  pendingFormDownloadDeltas.clear();
}

function applyPendingMetricDeltas(target: DatabaseSchema): void {
  if (pendingViewsDelta > 0) {
    target.views = (Number(target.views) || 0) + pendingViewsDelta;
  }
  if (pendingServiceDemandDeltas.size > 0) {
    if (!target.serviceStats || typeof target.serviceStats !== 'object') {
      target.serviceStats = {};
    }
    for (const [serviceId, delta] of pendingServiceDemandDeltas.entries()) {
      const prev = target.serviceStats[serviceId] || { views: 0, clicks: 0, enquiries: 0 };
      target.serviceStats[serviceId] = {
        views: (Number(prev.views) || 0) + delta.views,
        clicks: (Number(prev.clicks) || 0) + delta.clicks,
        enquiries: (Number(prev.enquiries) || 0) + delta.enquiries,
        lastViewedAt: delta.lastViewedAt || prev.lastViewedAt,
      };
    }
  }
  if (pendingFormDownloadDeltas.size > 0) {
    if (!target.formDownloadStats || typeof target.formDownloadStats !== 'object') {
      target.formDownloadStats = {};
    }
    for (const [slug, delta] of pendingFormDownloadDeltas.entries()) {
      const prev = target.formDownloadStats[slug] || { clicks: 0 };
      target.formDownloadStats[slug] = {
        clicks: (Number(prev.clicks) || 0) + delta.clicks,
        lastDownloadedAt: delta.lastDownloadedAt || prev.lastDownloadedAt,
      };
    }
  }
}

export function getDb(): DatabaseSchema {
  initDb();
  const now = Date.now();
  // Fast path: return cached in-memory DB without hitting disk on every call
  if (memoryDb && now - lastStatCheckedAt < 2000) {
    return memoryDb;
  }

  try {
    lastStatCheckedAt = now;
    if (fs.existsSync(DB_PATH)) {
      const stat = fs.statSync(DB_PATH);
      if (memoryDb && stat.mtimeMs === lastLoadedMtimeMs) {
        return memoryDb;
      }
      const content = fs.readFileSync(DB_PATH, 'utf-8');
      const parsed = normalizeLoadedDb(JSON.parse(content));
      // Preserve any unsaved debounced counter increments on top of externally updated disk data
      if (hasPendingMetricDeltas()) {
        applyPendingMetricDeltas(parsed);
      }
      memoryDb = parsed;
      lastLoadedMtimeMs = stat.mtimeMs;
      return parsed;
    }
  } catch (error) {
    console.warn('Error reading database file from disk, using memory fallback:', error);
  }
  if (!memoryDb) {
    memoryDb = JSON.parse(JSON.stringify(DEFAULT_DB));
  }
  return memoryDb;
}

function writeDbToDiskSilent(data: DatabaseSchema): void {
  try {
    initDb();
    const tempPath = `${DB_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempPath, DB_PATH);
    try {
      lastLoadedMtimeMs = fs.statSync(DB_PATH).mtimeMs;
      lastStatCheckedAt = Date.now();
    } catch {}
  } catch (err) {
    console.warn('Disk save warning (state safely saved in memory):', err);
  }
}

// Caller holds withAutoSyncDbLock. Keep recovery writes fail-closed even on read-only storage.
export function saveReviewedDrafts(expected: any[], next: any[]) {
  const db = getDb();
  const bytes = fs.readFileSync(DB_PATH);
  const disk = JSON.parse(bytes.toString());
  if (JSON.stringify(expected)!==JSON.stringify(disk.customPosts) ||
      JSON.stringify(expected)!==JSON.stringify(db.customPosts) ||
      expected.length!==next.length || next.some((p,i)=>p.id!==expected[i].id ||
        (p!==expected[i] && (p.publicationStatus!=='draft'||expected[i].publicationStatus!=='draft'))))
    throw Error('Drafts changed. Preview again.');
  const folder = path.join(DATA_DIR,'recovery-backups');
  fs.mkdirSync(folder,{recursive:true,mode:0o700});
  const name = 'v9-'+new Date().toISOString().replace(/:/g,'-')+'-'+process.pid+'.json';
  const backup = path.join(folder,name);
  fs.writeFileSync(backup,bytes,{flag:'wx',mode:0o600,flush:true});
  if (!fs.readFileSync(backup).equals(bytes)) throw Error('Unverified backup');
  const temp = DB_PATH+'.'+name+'.tmp';
  try {
    fs.writeFileSync(temp,JSON.stringify({...disk,customPosts:next},null,2),{flag:'wx',mode:0o600,flush:true});
    if (!fs.readFileSync(DB_PATH).equals(bytes)) throw Error('Concurrent update');
    fs.renameSync(temp,DB_PATH);
  } finally { fs.rmSync(temp,{force:true}); }
  db.customPosts = next;
  lastStatCheckedAt = 0;
  lastLoadedMtimeMs = -1;
  notifyDbMutated();
  return name;
}

export function saveDb(data: DatabaseSchema): void {
  memoryDb = data;
  if (deferredMetricsFlushTimer) {
    clearTimeout(deferredMetricsFlushTimer);
    deferredMetricsFlushTimer = null;
  }
  // Pending metric deltas were already applied to memoryDb (`data`), so clear before persisting
  clearPendingMetricDeltas();
  writeDbToDiskSilent(data);
  notifyDbMutated();
}

/**
 * Flush any buffered view/download/service counter deltas safely to disk.
 * Re-reads disk first if modified externally so debounced counters can NEVER
 * overwrite newer article, post, or admin database changes.
 */
export function flushPendingDbWrites(): boolean {
  if (deferredMetricsFlushTimer) {
    clearTimeout(deferredMetricsFlushTimer);
    deferredMetricsFlushTimer = null;
  }
  if (!hasPendingMetricDeltas()) {
    return false;
  }

  try {
    initDb();
    let targetDb: DatabaseSchema | null = memoryDb;
    let reloadedFromDisk = false;

    if (fs.existsSync(DB_PATH)) {
      const stat = fs.statSync(DB_PATH);
      if (!targetDb || stat.mtimeMs !== lastLoadedMtimeMs) {
        const content = fs.readFileSync(DB_PATH, 'utf-8');
        targetDb = normalizeLoadedDb(JSON.parse(content));
        reloadedFromDisk = true;
      }
    }

    if (!targetDb) {
      targetDb = JSON.parse(JSON.stringify(DEFAULT_DB));
      reloadedFromDisk = true;
    }

    if (reloadedFromDisk) {
      applyPendingMetricDeltas(targetDb);
    }

    memoryDb = targetDb;
    clearPendingMetricDeltas();
    writeDbToDiskSilent(targetDb);
    return true;
  } catch (err) {
    console.warn('Deferred metrics flush warning:', err);
    return false;
  }
}

/**
 * Debounced write for high-frequency counters (views, service clicks, download clicks)
 * so traffic spikes never trigger synchronous disk writes or flush public SSR caches.
 */
function scheduleMetricsFlush(): void {
  if (deferredMetricsFlushTimer) return;
  deferredMetricsFlushTimer = setTimeout(() => {
    deferredMetricsFlushTimer = null;
    flushPendingDbWrites();
  }, 15000);
  if (typeof (deferredMetricsFlushTimer as any).unref === 'function') {
    (deferredMetricsFlushTimer as any).unref();
  }
}

export function addContactRequest(req: Omit<ContactRequest, 'id' | 'status' | 'date'>): ContactRequest {
  const db = getDb();
  const newReq: ContactRequest = {
    ...req,
    id: `req-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    status: 'pending',
    date: new Date().toISOString()
  };
  db.contactRequests.unshift(newReq);
  saveDb(db);
  return newReq;
}

function extractTokenSeq(val: unknown): number {
  if (typeof val !== 'string') return 0;
  const match = val.match(/^CSC21251567(\d+)/i);
  if (match && match[1]) {
    const num = parseInt(match[1], 10);
    return isNaN(num) ? 0 : num;
  }
  return 0;
}

export function getNextMonotonicLocalSeq(externalHighestSeq = 0): number {
  const db = getDb();
  let maxSeq = Math.max(db.lastIssuedTokenSeq || 0, externalHighestSeq || 0);
  (db.appointments || []).forEach((a: any) => {
    const seq = Math.max(extractTokenSeq(a.appId), extractTokenSeq(a.id));
    if (seq > maxSeq) maxSeq = seq;
  });
  const nextSeq = maxSeq + 1;
  db.lastIssuedTokenSeq = nextSeq;
  saveDb(db);
  return nextSeq;
}

export function addAppointment(
  apt: Omit<Appointment, 'id' | 'status' | 'date'> & {
    id?: string;
    appId?: string;
    supabaseId?: string;
    status?: string;
    submittedAt?: string;
    createdAt?: string;
  }
): Appointment {
  const db = getDb();
  const targetAppId = apt.appId || apt.id;
  const seq = Math.max(extractTokenSeq(apt.appId), extractTokenSeq(apt.id));
  if (seq > (db.lastIssuedTokenSeq || 0)) {
    db.lastIssuedTokenSeq = seq;
  }

  const existingIdx = db.appointments.findIndex(a =>
    Boolean(
      targetAppId &&
      ((a as any).appId === targetAppId ||
        a.id === targetAppId ||
        (apt.supabaseId && (a as any).supabaseId === apt.supabaseId))
    )
  );
  if (existingIdx !== -1) {
    db.appointments[existingIdx] = {
      ...db.appointments[existingIdx],
      ...apt,
      appId: targetAppId || (db.appointments[existingIdx] as any).appId || db.appointments[existingIdx].id,
      id: db.appointments[existingIdx].id || targetAppId || `apt-${Date.now()}`,
      status: (apt.status as any) || db.appointments[existingIdx].status || 'pending'
    };
    saveDb(db);
    return db.appointments[existingIdx];
  } else {
    const finalId = apt.id || targetAppId || `apt-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newApt: Appointment = {
      ...apt,
      appId: targetAppId || finalId,
      id: finalId,
      status: (apt.status as any) || 'pending',
      date: apt.submittedAt || apt.createdAt || new Date().toISOString()
    };
    db.appointments.unshift(newApt);
    saveDb(db);
    return newApt;
  }
}

export function updateContactStatus(id: string, status: ContactRequest['status']): boolean {
  const db = getDb();
  const item = db.contactRequests.find(r => r.id === id);
  if (item) {
    item.status = status;
    saveDb(db);
    return true;
  }
  return false;
}

export function updateAppointmentStatus(id: string, status: Appointment['status']): boolean {
  const db = getDb();
  const item = db.appointments.find(
    r => r.id === id || (r as any).appId === id || (r as any).supabaseId === id
  );
  if (item) {
    item.status = status;
    saveDb(db);
    return true;
  }
  return false;
}

export function updateAppointmentPayment(
  id: string,
  paymentUpdate: {
    paymentMethod?: string;
    paymentStatus?: string;
    amountPaid?: number;
    amountDue?: number;
    utrNumber?: string;
    gatewayTxnId?: string;
    paidAt?: string;
    offlineReceiptNo?: string;
    offlineCollectedBy?: string;
  }
): boolean {
  const db = getDb();
  const item = db.appointments.find(
    r => r.id === id || (r as any).appId === id || (r as any).supabaseId === id
  );
  if (item) {
    if (paymentUpdate.paymentMethod) (item as any).paymentMethod = paymentUpdate.paymentMethod;
    if (paymentUpdate.paymentStatus) (item as any).paymentStatus = paymentUpdate.paymentStatus;
    if (paymentUpdate.amountPaid !== undefined) (item as any).amountPaid = paymentUpdate.amountPaid;
    if (paymentUpdate.amountDue !== undefined) (item as any).amountDue = paymentUpdate.amountDue;
    if (paymentUpdate.utrNumber) (item as any).utrNumber = paymentUpdate.utrNumber;
    if (paymentUpdate.gatewayTxnId) (item as any).gatewayTxnId = paymentUpdate.gatewayTxnId;
    if (paymentUpdate.paidAt) (item as any).paidAt = paymentUpdate.paidAt;
    if (paymentUpdate.offlineReceiptNo) (item as any).offlineReceiptNo = paymentUpdate.offlineReceiptNo;
    if (paymentUpdate.offlineCollectedBy) (item as any).offlineCollectedBy = paymentUpdate.offlineCollectedBy;
    saveDb(db);
    return true;
  }
  return false;
}

export function upsertPaymentTransaction(txn: any): any {
  const db = getDb();
  if (!db.paymentTransactions) db.paymentTransactions = [];
  const idx = db.paymentTransactions.findIndex((t: any) => t.txnid === txn.txnid);
  const updatedTxn = {
    ...txn,
    updatedAt: new Date().toISOString()
  };
  if (idx !== -1) {
    db.paymentTransactions[idx] = { ...db.paymentTransactions[idx], ...updatedTxn };
  } else {
    db.paymentTransactions.unshift({
      ...updatedTxn,
      createdAt: updatedTxn.createdAt || new Date().toISOString()
    });
  }
  saveDb(db);
  return db.paymentTransactions.find((t: any) => t.txnid === txn.txnid);
}

export function getPaymentTransactionByTxnId(txnid: string): any | null {
  const db = getDb();
  if (!db.paymentTransactions) return null;
  return db.paymentTransactions.find((t: any) => t.txnid === txnid) || null;
}

export function getPaymentTransactions(): any[] {
  const db = getDb();
  return db.paymentTransactions || [];
}

export function deleteAppointment(id: string, extraIds: string[] = []): boolean {
  const db = getDb();
  if (!db.deletedAppointmentIds) db.deletedAppointmentIds = [];

  const rawTargets = [id, ...extraIds]
    .filter(Boolean)
    .map(s => String(s).trim());
  const targets = new Set(rawTargets.map(s => s.toLowerCase()));
  if (targets.size === 0) return false;

  // Record highest sequence before removing so deleted sequence numbers are never re-issued
  (db.appointments || []).forEach((a: any) => {
    const seq = Math.max(extractTokenSeq(a.appId), extractTokenSeq(a.id));
    if (seq > (db.lastIssuedTokenSeq || 0)) {
      db.lastIssuedTokenSeq = seq;
    }
    // Also discover any additional aliases from matching records
    const aId = String(a.id || '').trim();
    const aAppId = String(a.appId || '').trim();
    const aSupaId = String(a.supabaseId || '').trim();
    if (
      (aId && targets.has(aId.toLowerCase())) ||
      (aAppId && targets.has(aAppId.toLowerCase())) ||
      (aSupaId && targets.has(aSupaId.toLowerCase()))
    ) {
      if (aId) rawTargets.push(aId);
      if (aAppId) rawTargets.push(aAppId);
      if (aSupaId) rawTargets.push(aSupaId);
    }
  });

  // Re-build target set with all discovered aliases
  rawTargets.forEach(t => targets.add(t.toLowerCase()));

  // Register in permanent deletedAppointmentIds list
  const existingDeleted = new Set(db.deletedAppointmentIds.map(s => String(s).trim().toLowerCase()));
  rawTargets.forEach(t => {
    if (t && !existingDeleted.has(t.toLowerCase())) {
      db.deletedAppointmentIds!.push(t);
      existingDeleted.add(t.toLowerCase());
    }
  });

  const lengthBefore = db.appointments.length;
  db.appointments = db.appointments.filter((a: any) => {
    const aId = String(a.id || '').trim().toLowerCase();
    const aAppId = String(a.appId || '').trim().toLowerCase();
    const aSupaId = String(a.supabaseId || '').trim().toLowerCase();
    return !targets.has(aId) && !targets.has(aAppId) && (!aSupaId || !targets.has(aSupaId));
  });

  // Always save so deletedAppointmentIds is permanently persisted
  saveDb(db);
  return true;
}

export function getDeletedAppointmentIds(): string[] {
  const db = getDb();
  return db.deletedAppointmentIds || [];
}

export function isAppointmentIdDeleted(id: string): boolean {
  if (!id) return false;
  const db = getDb();
  const clean = String(id).trim().toLowerCase();
  return (db.deletedAppointmentIds || []).some(d => String(d).trim().toLowerCase() === clean);
}

export function updateSettings(settings: WebsiteSettings): void {
  const db = getDb();
  db.settings = settings;
  saveDb(db);
}

export function addAnnouncement(ann: Omit<Announcement, 'id' | 'date'>): Announcement {
  const db = getDb();
  const newAnn: Announcement = {
    ...ann,
    id: `ann-${Date.now()}`,
    date: new Date().toISOString()
  };
  db.announcements.unshift(newAnn);
  saveDb(db);
  return newAnn;
}

export function updateAnnouncement(id: string, updated: Partial<Omit<Announcement, 'id' | 'date'>>): boolean {
  const db = getDb();
  const idx = db.announcements.findIndex(a => a.id === id);
  if (idx !== -1) {
    db.announcements[idx] = { ...db.announcements[idx], ...updated };
    saveDb(db);
    return true;
  }
  return false;
}

export function deleteAnnouncement(id: string): boolean {
  const db = getDb();
  const lengthBefore = db.announcements.length;
  db.announcements = db.announcements.filter(a => a.id !== id);
  if (db.announcements.length !== lengthBefore) {
    saveDb(db);
    return true;
  }
  return false;
}

export function addGalleryItem(item: Omit<GalleryItem, 'id'>): GalleryItem {
  const db = getDb();
  const newItem: GalleryItem = {
    ...item,
    id: `gal-${Date.now()}`
  };
  db.gallery.unshift(newItem);
  saveDb(db);
  return newItem;
}

export function deleteGalleryItem(id: string): boolean {
  const db = getDb();
  const lengthBefore = db.gallery.length;
  db.gallery = db.gallery.filter(g => g.id !== id);
  if (db.gallery.length !== lengthBefore) {
    saveDb(db);
    return true;
  }
  return false;
}

export function incrementViews(): number {
  const db = getDb();
  db.views = (db.views || 0) + 1;
  pendingViewsDelta += 1;
  scheduleMetricsFlush();
  return db.views;
}

export function getAnalytics(): AnalyticsStats {
  const db = getDb();
  
  const completedRequestsCount = db.contactRequests.filter(r => r.status === 'completed').length + db.appointments.filter(a => a.status === 'completed').length;
  
  // Distribute services
  const serviceDistribution: Record<string, number> = {};
  [...db.contactRequests, ...db.appointments].forEach(item => {
    serviceDistribution[item.service] = (serviceDistribution[item.service] || 0) + 1;
  });

  // Simple trends for visual charts
  const monthlyTrends = [
    { month: 'Jan', requests: 4, appointments: 2 },
    { month: 'Feb', requests: 7, appointments: 5 },
    { month: 'Mar', requests: 12, appointments: 8 },
    { month: 'Apr', requests: 18, appointments: 11 },
    { month: 'May', requests: 15, appointments: 14 },
    { month: 'Jun', requests: db.contactRequests.length, appointments: db.appointments.length }
  ];

  return {
    views: db.views,
    contactRequestsCount: db.contactRequests.length,
    appointmentsCount: db.appointments.length,
    completedRequestsCount,
    serviceDistribution,
    monthlyTrends
  };
}

export function savePostThumbnailRecord(
  postId: string,
  entry: { thumbnailUrl: string; supabaseUrl?: string; localUrl?: string; spec?: any }
) {
  const db = getDb();
  if (!db.postThumbnails) db.postThumbnails = {};
  const updatedAt = new Date().toISOString();
  db.postThumbnails[postId] = {
    ...entry,
    updatedAt,
  };
  if (Array.isArray(db.customPosts)) {
    const idx = db.customPosts.findIndex((p: any) => p && p.id === postId);
    if (idx !== -1) {
      db.customPosts[idx] = {
        ...db.customPosts[idx],
        thumbnailUrl: entry.thumbnailUrl,
        thumbnailSpec: entry.spec || db.customPosts[idx].thumbnailSpec,
      };
    }
  }
  saveDb(db);
  return db.postThumbnails[postId];
}

export function getPostThumbnailsMap(): Record<
  string,
  { thumbnailUrl: string; supabaseUrl?: string; localUrl?: string; spec?: any; updatedAt: string }
> {
  const db = getDb();
  return db.postThumbnails || {};
}

export function upsertCustomSarkariPost(post: any) {
  const db = getDb();
  if (!Array.isArray(db.customPosts)) db.customPosts = [];
  const idx = db.customPosts.findIndex((p: any) => p && p.id === post.id);
  if (idx !== -1) {
    if (db.customPosts[idx].v9Hold && (post.publicationStatus !== 'draft' || 'v9Hold' in post && post.v9Hold!==db.customPosts[idx].v9Hold))
      throw Error('Restore the held draft in V9 Recovery before publishing.');
    db.customPosts[idx] = { ...db.customPosts[idx], ...post };
  } else {
    db.customPosts.unshift(post);
  }
  if (post.thumbnailUrl && post.id) {
    if (!db.postThumbnails) db.postThumbnails = {};
    db.postThumbnails[post.id] = {
      thumbnailUrl: post.thumbnailUrl,
      spec: post.thumbnailSpec,
      updatedAt: new Date().toISOString(),
    };
  }
  saveDb(db);
  return post;
}

export function getCustomSarkariPosts(): any[] {
  const db = getDb();
  return Array.isArray(db.customPosts) ? db.customPosts : [];
}

export type WhatsAppPublishStatus =
  | 'Prepared'
  | 'Opened in WhatsApp'
  | 'Manually Confirmed'
  | 'Submitted to Provider'
  | 'Accepted'
  | 'Accepted by WhatsApp'
  | 'Sent'
  | 'Delivered'
  | 'Read'
  | 'Failed'
  | 'Not configured'
  | 'Unsupported or access not verified';

export interface WhatsAppPublishHistoryRecord {
  id: string;
  idempotencyKey?: string;
  postId: string;
  title: string;
  category: string;
  destination: string;
  destinationId?: string;
  sharingMethod: string;
  dateTime: string;
  isoTimestamp: string;
  status: WhatsAppPublishStatus;
  adminUser: string;
  canonicalUrl: string;
  confirmedAt?: string;
  confirmedBy?: string;
  providerMessageId?: string;
  errorDetails?: string;
  deliveryTimestamp?: string;
  messageRevision?: string;
}

export interface WhatsAppPublisherConfig {
  channelUrl: string;
  channelName: string;
  groupInviteUrl: string;
  groupName: string;
  updatedAt?: string;
  updatedBy?: string;
  testRecipientPhone?: string;
  officialGroupId?: string;
  templateName?: string;
  templateLanguage?: string;
  defaultDestination?: string;
}

const DEFAULT_WHATSAPP_CONFIG: WhatsAppPublisherConfig = {
  channelUrl: '',
  channelName: 'CSC DOST Official WhatsApp Channel',
  groupInviteUrl: 'https://chat.whatsapp.com/GqeYfcw1sdN0EQtGvVR1fI',
  groupName: 'CSC DOST Community Group',
  testRecipientPhone: '',
  officialGroupId: '',
  templateName: '',
  templateLanguage: 'en_US',
  defaultDestination: 'test_recipient',
};

export function normalizePhoneNumber(raw: string): string {
  if (!raw) return '';
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

export function maskPhoneNumber(phone?: string): string {
  if (!phone) return 'Not Configured';
  const clean = String(phone).replace(/\D/g, '');
  if (clean.length < 5) return clean || 'Not Configured';
  if (clean.length === 12 && clean.startsWith('91')) {
    const p1 = clean.slice(0, 7);
    const p2 = clean.slice(-2);
    return `+${p1.slice(0, 2)} ${p1.slice(2)} ***${p2}`;
  }
  const prefix = clean.slice(0, Math.max(1, clean.length - 4));
  const suffix = clean.slice(-2);
  return `+${prefix} ***${suffix}`;
}

export function getWhatsAppPublisherConfig(): WhatsAppPublisherConfig {
  const db = getDb() as any;
  return {
    ...DEFAULT_WHATSAPP_CONFIG,
    ...(db.whatsappPublisherConfig || {}),
  };
}

export function saveWhatsAppPublisherConfig(
  partial: Partial<WhatsAppPublisherConfig>
): WhatsAppPublisherConfig {
  const db = getDb() as any;
  const current = getWhatsAppPublisherConfig();
  const updated: WhatsAppPublisherConfig = {
    ...current,
    ...partial,
    updatedAt: new Date().toISOString(),
  };
  db.whatsappPublisherConfig = updated;
  saveDb(db);
  return updated;
}

export function getWhatsAppPublishHistory(): WhatsAppPublishHistoryRecord[] {
  const db = getDb() as any;
  return Array.isArray(db.whatsappPublishHistory) ? db.whatsappPublishHistory : [];
}

export function getWhatsAppHistoryByIdempotencyKey(key: string): WhatsAppPublishHistoryRecord | null {
  if (!key) return null;
  const db = getDb() as any;
  if (!Array.isArray(db.whatsappPublishHistory)) return null;
  const cleanKey = String(key).trim();
  return db.whatsappPublishHistory.find((r: any) => r && r.idempotencyKey === cleanKey) || null;
}

export function addWhatsAppPublishHistoryRecord(
  record: Omit<WhatsAppPublishHistoryRecord, 'id' | 'dateTime' | 'isoTimestamp'> & {
    id?: string;
    idempotencyKey?: string;
    destinationId?: string;
    dateTime?: string;
    isoTimestamp?: string;
  }
): WhatsAppPublishHistoryRecord {
  const db = getDb() as any;
  if (!Array.isArray(db.whatsappPublishHistory)) {
    db.whatsappPublishHistory = [];
  }

  // Idempotency check: if a record with this key already exists, return it
  if (record.idempotencyKey) {
    const cleanKey = String(record.idempotencyKey).trim();
    const existing = db.whatsappPublishHistory.find((r: any) => r && r.idempotencyKey === cleanKey);
    if (existing) {
      return existing;
    }
  }

  const now = new Date();
  const datePart = now.toLocaleDateString('en-GB');
  const timePart = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const entry: WhatsAppPublishHistoryRecord = {
    id: record.id || `wapub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    idempotencyKey: record.idempotencyKey ? String(record.idempotencyKey).trim() : undefined,
    postId: record.postId || '',
    title: record.title || 'CSC DOST Notification',
    category: record.category || 'job',
    destination: record.destination || 'WhatsApp Group',
    destinationId: record.destinationId,
    sharingMethod: record.sharingMethod || 'WhatsApp Share Link',
    dateTime: record.dateTime || `${datePart}, ${timePart}`,
    isoTimestamp: record.isoTimestamp || now.toISOString(),
    status: record.status,
    adminUser: record.adminUser || 'Authorized Staff',
    canonicalUrl: record.canonicalUrl || 'https://www.cscdost.com',
    confirmedAt: record.confirmedAt,
    confirmedBy: record.confirmedBy,
    providerMessageId: record.providerMessageId,
    errorDetails: record.errorDetails,
    messageRevision: record.messageRevision,
  };

  db.whatsappPublishHistory.unshift(entry);
  if (db.whatsappPublishHistory.length > 150) {
    db.whatsappPublishHistory = db.whatsappPublishHistory.slice(0, 150);
  }
  saveDb(db);
  return entry;
}

export function updateWhatsAppPublishHistoryByProviderMessageId(
  providerMessageId: string,
  status: WhatsAppPublishStatus,
  deliveryTimestampOrExtra?: string | Partial<WhatsAppPublishHistoryRecord>,
  errorDetails?: string
): WhatsAppPublishHistoryRecord | null {
  if (!providerMessageId) return null;
  const db = getDb() as any;
  if (!Array.isArray(db.whatsappPublishHistory)) return null;
  const cleanId = String(providerMessageId).trim();
  const idx = db.whatsappPublishHistory.findIndex(
    (item: any) => item && (item.providerMessageId === cleanId || item.id === cleanId)
  );
  if (idx === -1) return null;

  const nowIso = new Date().toISOString();
  const extraObj: Partial<WhatsAppPublishHistoryRecord> =
    typeof deliveryTimestampOrExtra === 'string'
      ? {
          deliveryTimestamp: deliveryTimestampOrExtra,
          errorDetails: errorDetails || undefined,
        }
      : deliveryTimestampOrExtra || {};

  db.whatsappPublishHistory[idx] = {
    ...db.whatsappPublishHistory[idx],
    ...extraObj,
    status,
    deliveryTimestamp:
      extraObj.deliveryTimestamp ||
      (status === 'Delivered' || status === 'Read'
        ? nowIso
        : db.whatsappPublishHistory[idx].deliveryTimestamp),
  };
  saveDb(db);
  return db.whatsappPublishHistory[idx];
}

export function updateWhatsAppPublishHistoryStatus(
  id: string,
  status: WhatsAppPublishStatus,
  adminUser?: string,
  extra?: Partial<WhatsAppPublishHistoryRecord>
): WhatsAppPublishHistoryRecord | null {
  const db = getDb() as any;
  if (!Array.isArray(db.whatsappPublishHistory)) return null;
  const idx = db.whatsappPublishHistory.findIndex((item: any) => item && item.id === id);
  if (idx === -1) return null;

  const now = new Date();
  const datePart = now.toLocaleDateString('en-GB');
  const timePart = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  db.whatsappPublishHistory[idx] = {
    ...db.whatsappPublishHistory[idx],
    ...(extra || {}),
    status,
    confirmedAt:
      status === 'Manually Confirmed'
        ? `${datePart}, ${timePart}`
        : db.whatsappPublishHistory[idx].confirmedAt,
    confirmedBy:
      status === 'Manually Confirmed'
        ? adminUser || db.whatsappPublishHistory[idx].adminUser
        : db.whatsappPublishHistory[idx].confirmedBy,
  };
  saveDb(db);
  return db.whatsappPublishHistory[idx];
}

export function clearWhatsAppPublishHistory(): void {
  const db = getDb() as any;
  db.whatsappPublishHistory = [];
  saveDb(db);
}

export function recordDraftLifecycleEvent(
  event: Omit<DraftLifecycleEvent, 'id' | 'timestamp'> & { id?: string; timestamp?: string }
): DraftLifecycleEvent {
  const db = getDb();
  if (!Array.isArray(db.draftLifecycleLog)) {
    db.draftLifecycleLog = [];
  }
  const entry: DraftLifecycleEvent = {
    id: event.id || `dlc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    postId: String(event.postId || '').trim(),
    title: String(event.title || '').trim() || String(event.postId || 'Untitled'),
    org: event.org ? String(event.org).trim() : undefined,
    category: event.category ? String(event.category).trim() : undefined,
    action: event.action,
    previousStatus: event.previousStatus,
    newStatus: event.newStatus,
    timestamp: event.timestamp || new Date().toISOString(),
    actor: event.actor ? String(event.actor).trim() : undefined,
    notes: event.notes ? String(event.notes).trim() : undefined,
  };
  db.draftLifecycleLog.unshift(entry);
  if (db.draftLifecycleLog.length > 500) {
    db.draftLifecycleLog = db.draftLifecycleLog.slice(0, 500);
  }
  saveDb(db);
  return entry;
}

export function deleteCustomSarkariPost(postId: string, actor?: string): boolean {
  const db = getDb();
  let changed = false;
  let removedPost: any = null;
  if (Array.isArray(db.customPosts)) {
    const before = db.customPosts.length;
    removedPost = db.customPosts.find((p: any) => p && p.id === postId) || null;
    db.customPosts = db.customPosts.filter((p: any) => p && p.id !== postId);
    if (db.customPosts.length !== before) {
      changed = true;
    }
  }
  if (db.postThumbnails && db.postThumbnails[postId]) {
    delete db.postThumbnails[postId];
    changed = true;
  }
  if (changed) {
    if (removedPost) {
      if (!Array.isArray(db.draftLifecycleLog)) {
        db.draftLifecycleLog = [];
      }
      db.draftLifecycleLog.unshift({
        id: `dlc_del_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        postId,
        title: String(removedPost.title || postId),
        org: removedPost.org || removedPost.department || removedPost.institution || undefined,
        category: removedPost.category || undefined,
        action: 'deleted',
        previousStatus: removedPost.publicationStatus || 'published',
        newStatus: 'deleted',
        timestamp: new Date().toISOString(),
        actor: actor || 'Admin Delete API',
        notes: removedPost.autoSynced
          ? 'Auto-synced record deleted via /api/posts/:id'
          : 'Dynamic post deleted via /api/posts/:id',
      });
      if (db.draftLifecycleLog.length > 500) {
        db.draftLifecycleLog = db.draftLifecycleLog.slice(0, 500);
      }
    }
    saveDb(db);
  }
  return changed;
}

// ============================================================
// WEB PUSH SUBSCRIPTIONS & NOTIFICATIONS
// ============================================================

export interface PushSubscriptionPreferences {
  jobs: boolean;
  schemes: boolean;
  exams: boolean;
  updates: boolean;
}

export interface PushSubscriptionRecord {
  id: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  deviceType: 'android' | 'ios' | 'desktop' | 'unknown';
  userAgent?: string;
  subscribedFrom?: string;
  preferences: PushSubscriptionPreferences;
  status: 'active' | 'inactive' | 'expired';
  createdAt: string;
  lastSeen: string;
  updatedAt: string;
  lastDeliveryAt?: string;
  failureCount: number;
}

export interface PushNotificationRecord {
  id: string;
  title: string;
  body: string;
  category: 'jobs' | 'schemes' | 'exams' | 'updates' | 'all';
  url: string;
  postId?: string;
  tag?: string;
  icon?: string;
  image?: string;
  sentAt: string;
  sentBy?: string;
  stats: {
    totalTargeted: number;
    accepted: number;
    failed: number;
    expiredCleaned: number;
  };
  isTest?: boolean;
}

export interface PushServerSettings {
  autoPublishPush: boolean;
  welcomePushEnabled: boolean;
}

export function upsertPushSubscription(payload: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  deviceType?: 'android' | 'ios' | 'desktop' | 'unknown';
  userAgent?: string;
  subscribedFrom?: string;
  preferences?: Partial<PushSubscriptionPreferences>;
}): PushSubscriptionRecord {
  const db = getDb();
  if (!Array.isArray(db.pushSubscriptions)) db.pushSubscriptions = [];

  const nowIso = new Date().toISOString();
  const existingIdx = db.pushSubscriptions.findIndex(s => s && s.endpoint === payload.endpoint);

  const defaultPreferences: PushSubscriptionPreferences = {
    jobs: true,
    schemes: true,
    exams: true,
    updates: true,
    ...(payload.preferences || {})
  };

  if (existingIdx !== -1) {
    const existing = db.pushSubscriptions[existingIdx];
    const updated: PushSubscriptionRecord = {
      ...existing,
      keys: payload.keys || existing.keys,
      deviceType: payload.deviceType || existing.deviceType || 'unknown',
      userAgent: payload.userAgent || existing.userAgent,
      subscribedFrom: payload.subscribedFrom || existing.subscribedFrom || '/',
      preferences: { ...existing.preferences, ...defaultPreferences },
      status: 'active',
      failureCount: 0,
      lastSeen: nowIso,
      updatedAt: nowIso
    };
    db.pushSubscriptions[existingIdx] = updated;
    saveDb(db);
    return updated;
  }

  const newRecord: PushSubscriptionRecord = {
    id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    endpoint: payload.endpoint,
    keys: payload.keys,
    deviceType: payload.deviceType || 'unknown',
    userAgent: payload.userAgent,
    subscribedFrom: payload.subscribedFrom || '/',
    preferences: defaultPreferences,
    status: 'active',
    createdAt: nowIso,
    lastSeen: nowIso,
    updatedAt: nowIso,
    failureCount: 0
  };

  db.pushSubscriptions.push(newRecord);
  saveDb(db);
  return newRecord;
}

export function deletePushSubscription(endpoint: string): boolean {
  const db = getDb();
  if (!Array.isArray(db.pushSubscriptions)) return false;
  const before = db.pushSubscriptions.length;
  db.pushSubscriptions = db.pushSubscriptions.filter(s => s && s.endpoint !== endpoint);
  const removed = db.pushSubscriptions.length !== before;
  if (removed) {
    saveDb(db);
  }
  return removed;
}

export function deactivatePushSubscription(endpoint: string): boolean {
  return deletePushSubscription(endpoint);
}

export function getActivePushSubscriptions(category?: string): PushSubscriptionRecord[] {
  const db = getDb();
  if (!Array.isArray(db.pushSubscriptions)) return [];

  return db.pushSubscriptions.filter(sub => {
    if (!sub || sub.status !== 'active') return false;
    if (!category || category === 'all') return true;

    const prefs = sub.preferences || { jobs: true, schemes: true, exams: true, updates: true };
    if (category === 'jobs' && prefs.jobs !== false) return true;
    if (category === 'schemes' && prefs.schemes !== false) return true;
    if (category === 'exams' && prefs.exams !== false) return true;
    if (category === 'updates' && prefs.updates !== false) return true;
    return false;
  });
}

export function markPushSubscriptionFailure(endpoint: string, isPermanentExpired: boolean): void {
  if (isPermanentExpired) {
    deletePushSubscription(endpoint);
    return;
  }
  const db = getDb();
  if (!Array.isArray(db.pushSubscriptions)) return;
  const idx = db.pushSubscriptions.findIndex(s => s && s.endpoint === endpoint);
  if (idx !== -1) {
    db.pushSubscriptions[idx].failureCount = (db.pushSubscriptions[idx].failureCount || 0) + 1;
    db.pushSubscriptions[idx].updatedAt = new Date().toISOString();
    if (db.pushSubscriptions[idx].failureCount >= 5) {
      db.pushSubscriptions.splice(idx, 1);
    }
    saveDb(db);
  }
}

export function recordPushDeliverySuccess(endpoint: string): void {
  const db = getDb();
  if (!Array.isArray(db.pushSubscriptions)) return;
  const idx = db.pushSubscriptions.findIndex(s => s && s.endpoint === endpoint);
  if (idx !== -1) {
    const nowIso = new Date().toISOString();
    db.pushSubscriptions[idx].lastDeliveryAt = nowIso;
    db.pushSubscriptions[idx].lastSeen = nowIso;
    db.pushSubscriptions[idx].failureCount = 0;
    saveDb(db);
  }
}

export function addPushNotificationRecord(record: Omit<PushNotificationRecord, 'id' | 'sentAt'>): PushNotificationRecord {
  const db = getDb();
  if (!Array.isArray(db.pushNotifications)) db.pushNotifications = [];

  const entry: PushNotificationRecord = {
    ...record,
    id: `push_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    sentAt: new Date().toISOString()
  };

  db.pushNotifications.unshift(entry);
  if (db.pushNotifications.length > 100) {
    db.pushNotifications = db.pushNotifications.slice(0, 100);
  }
  saveDb(db);
  return entry;
}

export function getPushNotificationHistory(): PushNotificationRecord[] {
  const db = getDb();
  return Array.isArray(db.pushNotifications) ? db.pushNotifications : [];
}

export function getPushServerSettings(): PushServerSettings {
  const db = getDb();
  return db.pushSettings || { autoPublishPush: true, welcomePushEnabled: true };
}

export function updatePushServerSettings(settings: Partial<PushServerSettings>): PushServerSettings {
  const db = getDb();
  db.pushSettings = {
    ...(db.pushSettings || { autoPublishPush: true, welcomePushEnabled: true }),
    ...settings
  };
  saveDb(db);
  return db.pushSettings;
}

// ============================================================
// OFFICIAL NOTICE MONITOR, REVIEW QUEUE & OWNER WHATSAPP ALERTS
// ============================================================

export interface MonitorSourceRecord {
  id: string;
  name: string;
  url: string;
  category: string;
  consecutiveFailures: number;
  lastCheckedAt?: string;
  lastStatus: 'ok' | 'failing' | 'pending';
  lastContentHash?: string;
  lastError?: string;
}

export interface ReviewQueueItem {
  id: string;
  kind: 'new_draft' | 'update_proposal';
  postId?: string;
  title: string;
  category: string;
  sourceId: string;
  sourceUrl: string;
  officialNotificationUrl: string;
  pdfSha256?: string;
  confidence: number;
  validationFlags: string[];
  proposedChanges?: Record<string, { before: string; after: string }>;
  shortInfo: string;
  originalAnalysis?: string;
  eligibility?: string;
  lastDate?: string;
  sourceExcerpt?: string;
  duplicateMatches?: string[];
  reviewStatus?: 'unreviewed' | 'verified' | 'rejected';
  reviewerNotes?: string;
  status: 'pending' | 'approved' | 'dismissed';
  detectedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface MonitorRunRecord {
  id: string;
  startedAt: string;
  completedAt: string;
  trigger: 'scheduled_ist' | 'manual' | 'simulated';
  status: 'ok' | 'crashed';
  newDrafts: number;
  updateProposals: number;
  carefulReview: number;
  sourcesFailing: number;
  error?: string;
}

export interface WhatsAppAlertSettings {
  enabled: boolean;
  dailySummary: boolean;
  urgentAlerts: boolean;
  failureAlerts: boolean;
  quietHoursEnabled: boolean;
  quietStartIst: string; // HH:MM (default 22:00)
  quietEndIst: string;   // HH:MM (default 06:30)
}

export interface WhatsAppAlertState {
  queuedDuringQuietHours: {
    newDrafts: number;
    updateProposals: number;
    carefulReview: number;
    sourcesFailing: number;
    queuedAt: string;
  } | null;
  lastUrgentAlertByKey: Record<string, string>;
  dailySentCounts: Record<string, number>;
  limitReachedSentDate: string;
  lastFailureWarning: {
    message: string;
    at: string;
    provider: string;
  } | null;
  lastScheduledSlotKey: string;
}

export type WhatsAppAlertType = 'summary' | 'urgent' | 'failure' | 'test' | 'rate_limit';
export type WhatsAppProviderType = 'cloud_api' | 'twilio' | 'callmebot';

export interface WhatsAppAlertLogRecord {
  id: string;
  timestamp: string;
  type: WhatsAppAlertType;
  provider: WhatsAppProviderType;
  recipientsMasked: string[];
  status: 'sent' | 'failed' | 'queued_quiet_hours' | 'suppressed_rate_limit';
  attempts: number;
  messagePreview: string;
  error?: string;
  responseSummary?: string;
}

export const DEFAULT_MONITOR_SOURCES: MonitorSourceRecord[] = [
  {
    id: 'jkssb',
    name: 'JKSSB Official Portal',
    url: 'https://jkssb.nic.in/',
    category: 'jkssb',
    consecutiveFailures: 0,
    lastStatus: 'pending'
  },
  {
    id: 'ku-exams',
    name: 'Kashmir University Examinations',
    url: 'https://www.kashmiruniversity.net/',
    category: 'exam_forms',
    consecutiveFailures: 0,
    lastStatus: 'pending'
  },
  {
    id: 'ku-admissions',
    name: 'Kashmir University Admissions',
    url: 'https://egov.uok.edu.in/',
    category: 'admissions',
    consecutiveFailures: 0,
    lastStatus: 'pending'
  },
  {
    id: 'cusrinagar',
    name: 'Cluster University Srinagar',
    url: 'https://www.cusrinagar.edu.in/',
    category: 'cluster_univ',
    consecutiveFailures: 0,
    lastStatus: 'pending'
  },
  {
    id: 'ssc',
    name: 'Staff Selection Commission (SSC)',
    url: 'https://ssc.gov.in/',
    category: 'ssc_jobs',
    consecutiveFailures: 0,
    lastStatus: 'pending'
  },
  {
    id: 'rrb',
    name: 'Railway Recruitment Board (RRB)',
    url: 'https://www.rrbapply.gov.in/',
    category: 'rrb_jobs',
    consecutiveFailures: 0,
    lastStatus: 'pending'
  },
  {
    id: 'army',
    name: 'Join Indian Army',
    url: 'https://joinindianarmy.nic.in/',
    category: 'army_jobs',
    consecutiveFailures: 0,
    lastStatus: 'pending'
  }
];

export const DEFAULT_WHATSAPP_ALERT_SETTINGS: WhatsAppAlertSettings = {
  enabled: true,
  dailySummary: true,
  urgentAlerts: true,
  failureAlerts: true,
  quietHoursEnabled: true,
  quietStartIst: '22:00',
  quietEndIst: '06:30'
};

export const DEFAULT_WHATSAPP_ALERT_STATE: WhatsAppAlertState = {
  queuedDuringQuietHours: null,
  lastUrgentAlertByKey: {},
  dailySentCounts: {},
  limitReachedSentDate: '',
  lastFailureWarning: null,
  lastScheduledSlotKey: ''
};

export function getMonitorSources(): MonitorSourceRecord[] {
  const db = getDb();
  if (!Array.isArray(db.monitorSources) || db.monitorSources.length === 0) {
    db.monitorSources = DEFAULT_MONITOR_SOURCES.map(s => ({ ...s }));
    saveDb(db);
  }
  return db.monitorSources;
}

export function saveMonitorSources(sources: MonitorSourceRecord[]): void {
  const db = getDb();
  db.monitorSources = sources;
  saveDb(db);
}

export function getReviewQueue(): ReviewQueueItem[] {
  const db = getDb();
  return Array.isArray(db.reviewQueue) ? db.reviewQueue : [];
}

export function upsertReviewQueueItem(item: ReviewQueueItem): ReviewQueueItem {
  const db = getDb();
  if (!Array.isArray(db.reviewQueue)) db.reviewQueue = [];
  const idx = db.reviewQueue.findIndex(r => r && r.id === item.id);
  if (idx !== -1) {
    db.reviewQueue[idx] = { ...db.reviewQueue[idx], ...item };
  } else {
    db.reviewQueue.unshift(item);
  }
  if (db.reviewQueue.length > 200) {
    // Never evict active pending items ahead of older approved/dismissed items
    const pendingItems = db.reviewQueue.filter(r => r && r.status === 'pending');
    const resolvedItems = db.reviewQueue.filter(r => r && r.status !== 'pending');
    const remainingSlots = Math.max(0, 200 - pendingItems.length);
    db.reviewQueue = [
      ...pendingItems.slice(0, 200),
      ...resolvedItems.slice(0, remainingSlots),
    ];
  }
  saveDb(db);
  return item;
}

export function updateReviewQueueItemStatus(
  id: string,
  status: 'approved' | 'dismissed',
  reviewedBy = 'Staff Admin',
  updates?: Partial<Pick<ReviewQueueItem, 'title' | 'shortInfo' | 'originalAnalysis' | 'eligibility' | 'lastDate' | 'officialNotificationUrl' | 'reviewerNotes'>>
): ReviewQueueItem | null {
  const db = getDb();
  if (!Array.isArray(db.reviewQueue)) return null;
  const idx = db.reviewQueue.findIndex(r => r && r.id === id);
  if (idx === -1) return null;
  const nextReviewStatus: 'verified' | 'rejected' = status === 'approved' ? 'verified' : 'rejected';
  db.reviewQueue[idx] = {
    ...db.reviewQueue[idx],
    ...(updates || {}),
    status,
    reviewStatus: nextReviewStatus,
    reviewedAt: new Date().toISOString(),
    reviewedBy
  };
  saveDb(db);
  return db.reviewQueue[idx];
}

export function addMonitorRunRecord(run: MonitorRunRecord): void {
  const db = getDb();
  if (!Array.isArray(db.monitorRuns)) db.monitorRuns = [];
  db.monitorRuns.unshift(run);
  if (db.monitorRuns.length > 50) {
    db.monitorRuns = db.monitorRuns.slice(0, 50);
  }
  saveDb(db);
}

export function getMonitorRuns(): MonitorRunRecord[] {
  const db = getDb();
  return Array.isArray(db.monitorRuns) ? db.monitorRuns : [];
}

export function getWhatsAppAlertSettings(): WhatsAppAlertSettings {
  const db = getDb();
  return {
    ...DEFAULT_WHATSAPP_ALERT_SETTINGS,
    ...(db.whatsappAlertSettings || {})
  };
}

export function updateWhatsAppAlertSettings(partial: Partial<WhatsAppAlertSettings>): WhatsAppAlertSettings {
  const db = getDb();
  db.whatsappAlertSettings = {
    ...DEFAULT_WHATSAPP_ALERT_SETTINGS,
    ...(db.whatsappAlertSettings || {}),
    ...partial
  };
  saveDb(db);
  return db.whatsappAlertSettings;
}

export function getWhatsAppAlertState(): WhatsAppAlertState {
  const db = getDb();
  return {
    ...DEFAULT_WHATSAPP_ALERT_STATE,
    ...(db.whatsappAlertState || {}),
    lastUrgentAlertByKey: {
      ...(db.whatsappAlertState?.lastUrgentAlertByKey || {})
    },
    dailySentCounts: {
      ...(db.whatsappAlertState?.dailySentCounts || {})
    }
  };
}

export function saveWhatsAppAlertState(state: WhatsAppAlertState): void {
  const db = getDb();
  db.whatsappAlertState = state;
  saveDb(db);
}

export function addWhatsAppAlertLog(
  entry: Omit<WhatsAppAlertLogRecord, 'id'>
): WhatsAppAlertLogRecord {
  const db = getDb();
  if (!Array.isArray(db.whatsappAlertLogs)) db.whatsappAlertLogs = [];
  const full: WhatsAppAlertLogRecord = {
    ...entry,
    id: `waalert_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  };
  db.whatsappAlertLogs.unshift(full);
  if (db.whatsappAlertLogs.length > 100) {
    db.whatsappAlertLogs = db.whatsappAlertLogs.slice(0, 100);
  }
  saveDb(db);
  return full;
}

export function getWhatsAppAlertLogs(limit = 20): WhatsAppAlertLogRecord[] {
  const db = getDb();
  const logs = Array.isArray(db.whatsappAlertLogs) ? db.whatsappAlertLogs : [];
  return logs.slice(0, limit);
}

// ============================================================
// GUIDE VERIFICATION & PUBLISHING PERSISTENCE
// ============================================================

export interface GuideVerificationState {
  id: string;
  status: 'draft' | 'published';
  officialUrl?: string;
  officialPortal?: string;
  verifiedMarkers?: string[];
  verifierName?: string;
  verifiedDate?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  lastUpdated?: string;
  notes?: string;
  updatedAt: string;
  overrides?: {
    title?: string;
    summary?: string;
    officialPortal?: string;
    officialUrl?: string;
    benefitSummary?: string;
    responsibleDepartment?: string;
    intendedBeneficiaries?: string;
    applicableRegion?: string;
    sections?: { heading: string; content: string; bulletPoints?: string[]; tips?: string }[];
    eligibility?: string[];
    documentsRequired?: string[];
    stepByStep?: string[];
    faqs?: { question: string; answer: string }[];
  };
}

export interface GuideVerificationLog {
  id: string;
  guideId: string;
  action: 'save_draft' | 'verify_publish' | 'revert_draft';
  actor: string;
  timestamp: string;
  officialUrl?: string;
  notes?: string;
}

export function getGuideStates(): Record<string, GuideVerificationState> {
  const db = getDb();
  return db.guideStates && typeof db.guideStates === 'object' ? db.guideStates : {};
}

export function upsertGuideState(state: GuideVerificationState): GuideVerificationState {
  const db = getDb();
  if (!db.guideStates || typeof db.guideStates !== 'object') db.guideStates = {};
  db.guideStates[state.id] = state;
  saveDb(db);
  return state;
}

export function addGuideVerificationLog(entry: Omit<GuideVerificationLog, 'id'>): GuideVerificationLog {
  const db = getDb();
  if (!Array.isArray(db.guideVerificationLogs)) db.guideVerificationLogs = [];
  const full: GuideVerificationLog = {
    ...entry,
    id: `glog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  };
  db.guideVerificationLogs.unshift(full);
  if (db.guideVerificationLogs.length > 150) {
    db.guideVerificationLogs = db.guideVerificationLogs.slice(0, 150);
  }
  saveDb(db);
  return full;
}

export function getGuideVerificationLogs(limit = 50): GuideVerificationLog[] {
  const db = getDb();
  return (Array.isArray(db.guideVerificationLogs) ? db.guideVerificationLogs : []).slice(0, limit);
}

// ============================================================
// CONTENT HEALTH OVERRIDES & LOGS (STAFF WORKFLOW)
// ============================================================

export interface PostHealthOverride {
  id: string;
  publicationStatus?: 'published' | 'draft' | 'archived';
  robotsNoindex?: boolean;
  duplicateOfId?: string;
  title?: string;
  shortInfo?: string;
  summary?: string;
  eligibility?: string;
  qualification?: string;
  lastDate?: string;
  officialNotificationUrl?: string;
  officialLink?: string;
  howToApply?: string[];
  selectionProcess?: string[];
  documentsRequired?: string[];
  faq?: { q: string; a: string }[];
  notes?: string;
  auditClass?: 'A' | 'B' | 'C' | 'D';
  updatedAt: string;
  updatedBy?: string;
}

export interface ServiceHealthOverride {
  id: string;
  publicationStatus?: 'published' | 'draft' | 'archived';
  robotsNoindex?: boolean;
  indexingApproved?: boolean;
  duplicateOfId?: string;
  name?: string;
  description?: string;
  issuingAuthority?: string;
  officialFee?: string;
  cscCharge?: string;
  eligibility?: string;
  requirements?: string[];
  estimatedTime?: string;
  price?: string;
  totalCustomerPrice?: string;
  feeLines?: string[];
  officialUrl?: string;
  stepFlow?: string[];
  staffChecks?: string[];
  rejectionReasons?: string[];
  isFreeOfficialPortal?: boolean;
  complianceReviewRequired?: boolean;
  complianceNote?: string;
  officialVerificationPending?: boolean;
  officialVerificationNote?: string;
  howCscDostAssists?: string;
  verifiedBy?: string;
  lastVerifiedDate?: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface ServiceCsvBackupMeta {
  backupId: string;
  createdAt: string;
  actor: string;
  reason: string;
  overrideCount: number;
  importedRows: number;
  fileName: string;
}

export interface ServiceClusterOverrideRecord {
  clusterId: string;
  whatDocumentIsFor?: string;
  howServicesDiffer?: string;
  commonMistakes?: string[];
  officialSources?: Array<{ label: string; url: string }>;
  perServiceDifferences?: Record<string, string>;
  lastVerifiedDate?: string;
  indexingApproved?: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ServiceDemandRecord {
  views: number;
  clicks: number;
  enquiries: number;
  lastViewedAt?: string;
}

export interface ApprovedServiceMerge {
  clusterId: string;
  hubPath: string;
  approved: boolean;
  memberIds: string[];
  approvedAt: string;
  approvedBy: string;
}

export interface ContentHealthLog {
  id: string;
  postId: string;
  action:
    | 'enrich_save'
    | 'set_draft'
    | 'set_published'
    | 'mark_noindex'
    | 'clear_noindex'
    | 'merge_301'
    | 'bulk_noindex_class_c'
    | 'bulk_noindex_class_d'
    | 'service_save'
    | 'service_publish'
    | 'service_draft'
    | 'service_csv_import'
    | 'service_csv_rollback'
    | 'service_cluster_save'
    | 'approve_service_merge'
    | 'revert_service_merge'
    | 'approve_service_indexing'
    | 'approve_cluster_indexing'
    | 'hold_cluster_noindex';
  actor: string;
  timestamp: string;
  details: string;
}

export function getPostHealthOverrides(): Record<string, PostHealthOverride> {
  const db = getDb();
  return db.postHealthOverrides && typeof db.postHealthOverrides === 'object' ? db.postHealthOverrides : {};
}

export function upsertPostHealthOverride(override: PostHealthOverride): PostHealthOverride {
  const db = getDb();
  if (!db.postHealthOverrides || typeof db.postHealthOverrides !== 'object') db.postHealthOverrides = {};
  const prev = db.postHealthOverrides[override.id] || { id: override.id, updatedAt: override.updatedAt };
  const merged: PostHealthOverride = {
    ...prev,
    ...override,
    updatedAt: override.updatedAt || new Date().toISOString()
  };
  db.postHealthOverrides[override.id] = merged;
  saveDb(db);
  return merged;
}

export function getAdsensePageControls(): Record<string, AdsensePageControlRecord> {
  const db = getDb();
  return db.adsensePageControls && typeof db.adsensePageControls === 'object' ? db.adsensePageControls : {};
}

export function upsertAdsensePageControl(
  id: string,
  patch: Partial<AdsensePageControlRecord>
): AdsensePageControlRecord {
  const cleanId = String(id || '').trim();
  const db = getDb();
  if (!db.adsensePageControls || typeof db.adsensePageControls !== 'object') {
    db.adsensePageControls = {};
  }
  const prev: AdsensePageControlRecord = db.adsensePageControls[cleanId] || { id: cleanId };
  const next: AdsensePageControlRecord = {
    ...prev,
    ...patch,
    id: cleanId,
    updatedAt: new Date().toISOString(),
  };
  if (patch.seoTitle !== undefined) {
    next.seoTitle = String(patch.seoTitle || '').trim();
  }
  if (patch.seoDescription !== undefined) {
    next.seoDescription = String(patch.seoDescription || '').trim();
  }
  db.adsensePageControls[cleanId] = next;
  saveDb(db);
  return next;
}

export function cleanupSafeMaintenanceState(): {
  trimmedRuns: number;
  trimmedNotifications: number;
  expiredHttpCacheEntries: number;
} {
  const db = getDb();
  let changed = false;
  let trimmedRuns = 0;
  let trimmedNotifications = 0;
  let expiredHttpCacheEntries = 0;

  if (Array.isArray(db.autoSyncRuns) && db.autoSyncRuns.length > 60) {
    trimmedRuns = db.autoSyncRuns.length - 60;
    db.autoSyncRuns = db.autoSyncRuns.slice(0, 60);
    changed = true;
  }

  if (Array.isArray(db.autoSyncNotifications) && db.autoSyncNotifications.length > 100) {
    trimmedNotifications = db.autoSyncNotifications.length - 100;
    db.autoSyncNotifications = db.autoSyncNotifications.slice(0, 100);
    changed = true;
  }

  if (db.autoSyncHttpCache && typeof db.autoSyncHttpCache === 'object') {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    for (const [k, entry] of Object.entries(db.autoSyncHttpCache)) {
      const ts = new Date((entry as any)?.fetchedAt || (entry as any)?.checkedAt || 0).getTime();
      if (ts > 0 && ts < cutoff) {
        delete db.autoSyncHttpCache[k];
        expiredHttpCacheEntries++;
        changed = true;
      }
    }
  }

  if (changed) {
    saveDb(db);
  }
  return { trimmedRuns, trimmedNotifications, expiredHttpCacheEntries };
}

export function bulkNoindexPostIds(postIds: string[], actor = 'Staff Admin'): { updatedCount: number; updatedIds: string[] } {
  const db = getDb();
  if (!db.postHealthOverrides || typeof db.postHealthOverrides !== 'object') db.postHealthOverrides = {};
  const now = new Date().toISOString();
  const updatedIds: string[] = [];
  for (const rawId of postIds) {
    const id = String(rawId || '').trim();
    if (!id) continue;
    const prev = db.postHealthOverrides[id] || { id, updatedAt: now };
    db.postHealthOverrides[id] = {
      ...prev,
      id,
      robotsNoindex: true,
      auditClass: prev.auditClass || 'C',
      updatedAt: now,
      updatedBy: actor
    };
    updatedIds.push(id);
  }
  if (updatedIds.length > 0) {
    if (!Array.isArray(db.contentHealthLogs)) db.contentHealthLogs = [];
    db.contentHealthLogs.unshift({
      id: `chlog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      postId: updatedIds.length === 1 ? updatedIds[0] : `BULK(${updatedIds.length})`,
      action: 'bulk_noindex_class_c',
      actor,
      timestamp: now,
      details: `Marked ${updatedIds.length} Class C post(s) noindex, follow: ${updatedIds.slice(0, 12).join(', ')}${updatedIds.length > 12 ? '...' : ''}`
    });
    if (db.contentHealthLogs.length > 200) {
      db.contentHealthLogs = db.contentHealthLogs.slice(0, 200);
    }
  }
  saveDb(db);
  return { updatedCount: updatedIds.length, updatedIds };
}

export function addContentHealthLog(entry: Omit<ContentHealthLog, 'id'>): ContentHealthLog {
  const db = getDb();
  if (!Array.isArray(db.contentHealthLogs)) db.contentHealthLogs = [];
  const full: ContentHealthLog = {
    ...entry,
    id: `chlog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  };
  db.contentHealthLogs.unshift(full);
  if (db.contentHealthLogs.length > 200) {
    db.contentHealthLogs = db.contentHealthLogs.slice(0, 200);
  }
  saveDb(db);
  return full;
}

export function getContentHealthLogs(limit = 100): ContentHealthLog[] {
  const db = getDb();
  return (Array.isArray(db.contentHealthLogs) ? db.contentHealthLogs : []).slice(0, limit);
}

export function getServiceHealthOverrides(): Record<string, ServiceHealthOverride> {
  const db = getDb();
  return db.serviceHealthOverrides && typeof db.serviceHealthOverrides === 'object'
    ? db.serviceHealthOverrides
    : {};
}

export function upsertServiceHealthOverride(override: ServiceHealthOverride): ServiceHealthOverride {
  const db = getDb();
  if (!db.serviceHealthOverrides || typeof db.serviceHealthOverrides !== 'object') {
    db.serviceHealthOverrides = {};
  }
  const prev = db.serviceHealthOverrides[override.id] || { id: override.id, updatedAt: override.updatedAt };
  const merged: ServiceHealthOverride = {
    ...prev,
    ...override,
    updatedAt: override.updatedAt || new Date().toISOString().slice(0, 10),
  };
  db.serviceHealthOverrides[override.id] = merged;
  saveDb(db);
  return merged;
}

const SAFE_SVC_BACKUP_ID_RE = /^svc-csv-[0-9A-Za-z_-]{8,64}$/;

function getServiceFactsBackupDir(): string {
  const dir = path.resolve(DATA_DIR, 'service-facts-backups');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function createServiceFactsBackupSnapshot(
  actor: string,
  reason: string,
  importedRows = 0
): ServiceCsvBackupMeta {
  const db = getDb();
  const overrides =
    db.serviceHealthOverrides && typeof db.serviceHealthOverrides === 'object'
      ? db.serviceHealthOverrides
      : {};
  const nowIso = new Date().toISOString();
  const stamp = nowIso.replace(/[:.]/g, '-');
  const rand = Math.random().toString(36).slice(2, 8);
  const backupId = `svc-csv-${stamp}-${rand}`;
  const fileName = `${backupId}.json`;

  const backupDir = getServiceFactsBackupDir();
  const targetPath = path.resolve(backupDir, fileName);
  if (!targetPath.startsWith(backupDir + path.sep)) {
    throw new Error('Resolved backup path escaped allowed directory.');
  }

  const snapshotPayload = {
    backupId,
    createdAt: nowIso,
    actor,
    reason,
    overrideCount: Object.keys(overrides).length,
    importedRows,
    serviceHealthOverrides: overrides,
  };
  fs.writeFileSync(targetPath, JSON.stringify(snapshotPayload, null, 2), 'utf8');

  const meta: ServiceCsvBackupMeta = {
    backupId,
    createdAt: nowIso,
    actor,
    reason,
    overrideCount: Object.keys(overrides).length,
    importedRows,
    fileName,
  };

  if (!Array.isArray(db.serviceCsvBackups)) db.serviceCsvBackups = [];
  db.serviceCsvBackups.unshift(meta);
  if (db.serviceCsvBackups.length > 30) {
    db.serviceCsvBackups = db.serviceCsvBackups.slice(0, 30);
  }
  saveDb(db);
  return meta;
}

export function listServiceFactsBackups(): ServiceCsvBackupMeta[] {
  const db = getDb();
  const indexed = Array.isArray(db.serviceCsvBackups) ? db.serviceCsvBackups : [];
  const backupDir = getServiceFactsBackupDir();
  return indexed.filter((item) => {
    if (!item?.backupId || !SAFE_SVC_BACKUP_ID_RE.test(item.backupId)) return false;
    const candidate = path.resolve(backupDir, `${item.backupId}.json`);
    return candidate.startsWith(backupDir + path.sep) && fs.existsSync(candidate);
  });
}

export function restoreServiceFactsBackupSnapshot(
  backupId: string,
  actor: string
): {
  success: boolean;
  error?: string;
  safetyBackupId?: string;
  restoredCount?: number;
  restoredFrom?: string;
} {
  const cleanId = String(backupId || '').trim();
  if (!SAFE_SVC_BACKUP_ID_RE.test(cleanId)) {
    return { success: false, error: 'Invalid backup ID format.' };
  }
  const backupDir = getServiceFactsBackupDir();
  const targetPath = path.resolve(backupDir, `${cleanId}.json`);
  if (!targetPath.startsWith(backupDir + path.sep) || !fs.existsSync(targetPath)) {
    return { success: false, error: 'Requested backup snapshot was not found.' };
  }

  let parsed: any;
  try {
    parsed = JSON.parse(fs.readFileSync(targetPath, 'utf8'));
  } catch {
    return { success: false, error: 'Backup snapshot file could not be parsed.' };
  }

  if (!parsed || typeof parsed.serviceHealthOverrides !== 'object' || parsed.serviceHealthOverrides === null) {
    return { success: false, error: 'Backup snapshot does not contain valid serviceHealthOverrides data.' };
  }

  // Always preserve current state before rolling back
  const safety = createServiceFactsBackupSnapshot(actor, `Pre-rollback safety snapshot before restoring ${cleanId}`, 0);

  const db = getDb();
  db.serviceHealthOverrides = { ...parsed.serviceHealthOverrides };
  saveDb(db);

  const restoredCount = Object.keys(db.serviceHealthOverrides).length;
  addContentHealthLog({
    postId: `CSV_ROLLBACK(${restoredCount})`,
    action: 'service_csv_rollback',
    actor,
    timestamp: new Date().toISOString(),
    details: `Rolled back Service Facts to snapshot ${cleanId} (${restoredCount} override(s) restored; safety backup ${safety.backupId} saved)`,
  });

  return {
    success: true,
    safetyBackupId: safety.backupId,
    restoredCount,
    restoredFrom: cleanId,
  };
}

export function getApprovedServiceMerges(): Record<string, ApprovedServiceMerge> {
  const db = getDb();
  return db.approvedServiceMerges && typeof db.approvedServiceMerges === 'object'
    ? db.approvedServiceMerges
    : {};
}

export function approveServiceMergeGroup(
  clusterId: string,
  hubPath: string,
  memberIds: string[],
  actor = 'Staff Admin'
): ApprovedServiceMerge {
  const db = getDb();
  if (!db.approvedServiceMerges || typeof db.approvedServiceMerges !== 'object') {
    db.approvedServiceMerges = {};
  }
  if (!db.serviceHealthOverrides || typeof db.serviceHealthOverrides !== 'object') {
    db.serviceHealthOverrides = {};
  }
  const now = new Date().toISOString();
  const record: ApprovedServiceMerge = {
    clusterId,
    hubPath,
    approved: true,
    memberIds: [...memberIds],
    approvedAt: now,
    approvedBy: actor,
  };
  db.approvedServiceMerges[clusterId] = record;

  for (const sId of memberIds) {
    const prev = db.serviceHealthOverrides[sId] || { id: sId, updatedAt: now.slice(0, 10) };
    db.serviceHealthOverrides[sId] = {
      ...prev,
      id: sId,
      duplicateOfId: hubPath,
      robotsNoindex: true,
      updatedAt: now.slice(0, 10),
      updatedBy: actor,
    };
  }

  if (!Array.isArray(db.contentHealthLogs)) db.contentHealthLogs = [];
  db.contentHealthLogs.unshift({
    id: `chlog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    postId: clusterId,
    action: 'approve_service_merge',
    actor,
    timestamp: now,
    details: `Approved service merge group (${memberIds.length} pages -> 301 ${hubPath})`,
  });
  if (db.contentHealthLogs.length > 200) {
    db.contentHealthLogs = db.contentHealthLogs.slice(0, 200);
  }
  saveDb(db);
  return record;
}

export function revertServiceMergeGroup(
  clusterId: string,
  memberIds: string[],
  actor = 'Staff Admin'
): void {
  const db = getDb();
  if (!db.approvedServiceMerges || typeof db.approvedServiceMerges !== 'object') {
    db.approvedServiceMerges = {};
  }
  if (!db.serviceHealthOverrides || typeof db.serviceHealthOverrides !== 'object') {
    db.serviceHealthOverrides = {};
  }
  const now = new Date().toISOString();
  delete db.approvedServiceMerges[clusterId];

  for (const sId of memberIds) {
    const prev = db.serviceHealthOverrides[sId];
    if (prev) {
      const next = { ...prev, updatedAt: now.slice(0, 10), updatedBy: actor };
      delete next.duplicateOfId;
      next.robotsNoindex = false;
      db.serviceHealthOverrides[sId] = next;
    }
  }

  if (!Array.isArray(db.contentHealthLogs)) db.contentHealthLogs = [];
  db.contentHealthLogs.unshift({
    id: `chlog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    postId: clusterId,
    action: 'revert_service_merge',
    actor,
    timestamp: now,
    details: `Reverted service merge group (${memberIds.length} member pages restored)`,
  });
  if (db.contentHealthLogs.length > 200) {
    db.contentHealthLogs = db.contentHealthLogs.slice(0, 200);
  }
  saveDb(db);
}

export function bulkNoindexClassDItems(
  postIds: string[],
  serviceIds: string[],
  actor = 'Staff Admin'
): { updatedCount: number; updatedPostIds: string[]; updatedServiceIds: string[] } {
  const db = getDb();
  if (!db.postHealthOverrides || typeof db.postHealthOverrides !== 'object') db.postHealthOverrides = {};
  if (!db.serviceHealthOverrides || typeof db.serviceHealthOverrides !== 'object') db.serviceHealthOverrides = {};
  const now = new Date().toISOString();
  const nowDate = now.slice(0, 10);
  const updatedPostIds: string[] = [];
  const updatedServiceIds: string[] = [];

  for (const rawId of postIds) {
    const id = String(rawId || '').trim();
    if (!id) continue;
    const prev = db.postHealthOverrides[id] || { id, updatedAt: nowDate };
    db.postHealthOverrides[id] = {
      ...prev,
      id,
      robotsNoindex: true,
      auditClass: 'D',
      updatedAt: nowDate,
      updatedBy: actor,
    };
    updatedPostIds.push(id);
  }

  for (const rawId of serviceIds) {
    const id = String(rawId || '').trim();
    if (!id) continue;
    const prev = db.serviceHealthOverrides[id] || { id, updatedAt: nowDate };
    db.serviceHealthOverrides[id] = {
      ...prev,
      id,
      robotsNoindex: true,
      updatedAt: nowDate,
      updatedBy: actor,
    };
    updatedServiceIds.push(id);
  }

  const totalCount = updatedPostIds.length + updatedServiceIds.length;
  if (totalCount > 0) {
    const previewList = [...updatedPostIds, ...updatedServiceIds].slice(0, 12).join(', ');
    if (!Array.isArray(db.contentHealthLogs)) db.contentHealthLogs = [];
    db.contentHealthLogs.unshift({
      id: `chlog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      postId: `BULK_D(${totalCount})`,
      action: 'bulk_noindex_class_d',
      actor,
      timestamp: now,
      details: `Marked ${totalCount} Class D item(s) noindex, follow (${updatedPostIds.length} posts, ${updatedServiceIds.length} services): ${previewList}${totalCount > 12 ? '...' : ''}`,
    });
    if (db.contentHealthLogs.length > 200) {
      db.contentHealthLogs = db.contentHealthLogs.slice(0, 200);
    }
  }

  saveDb(db);
  return { updatedCount: totalCount, updatedPostIds, updatedServiceIds };
}

export function getServiceClusterOverrides(): Record<string, ServiceClusterOverrideRecord> {
  const db = getDb();
  return db.serviceClusterOverrides && typeof db.serviceClusterOverrides === 'object'
    ? db.serviceClusterOverrides
    : {};
}

export function upsertServiceClusterOverride(
  record: ServiceClusterOverrideRecord
): ServiceClusterOverrideRecord {
  const db = getDb();
  if (!db.serviceClusterOverrides || typeof db.serviceClusterOverrides !== 'object') {
    db.serviceClusterOverrides = {};
  }
  const prev = db.serviceClusterOverrides[record.clusterId] || { clusterId: record.clusterId };
  const merged: ServiceClusterOverrideRecord = {
    ...prev,
    ...record,
    updatedAt: record.updatedAt || new Date().toISOString().slice(0, 10),
  };
  db.serviceClusterOverrides[record.clusterId] = merged;
  saveDb(db);
  return merged;
}

export function recordServiceDemandEvent(
  serviceId: string,
  eventType: 'view' | 'click' | 'enquiry' = 'view'
): ServiceDemandRecord {
  const db = getDb();
  if (!db.serviceStats || typeof db.serviceStats !== 'object') {
    db.serviceStats = {};
  }
  const cleanId = String(serviceId || '').trim();
  const nowIso = new Date().toISOString();
  const prev = db.serviceStats[cleanId] || { views: 0, clicks: 0, enquiries: 0 };
  const addViews = eventType === 'view' ? 1 : 0;
  const addClicks = eventType === 'click' ? 1 : 0;
  const addEnquiries = eventType === 'enquiry' ? 1 : 0;
  const next: ServiceDemandRecord = {
    views: prev.views + addViews,
    clicks: prev.clicks + addClicks,
    enquiries: prev.enquiries + addEnquiries,
    lastViewedAt: nowIso,
  };
  if (cleanId) {
    db.serviceStats[cleanId] = next;
    const prevDelta = pendingServiceDemandDeltas.get(cleanId) || {
      views: 0,
      clicks: 0,
      enquiries: 0,
      lastViewedAt: nowIso,
    };
    pendingServiceDemandDeltas.set(cleanId, {
      views: prevDelta.views + addViews,
      clicks: prevDelta.clicks + addClicks,
      enquiries: prevDelta.enquiries + addEnquiries,
      lastViewedAt: nowIso,
    });
    scheduleMetricsFlush();
  }
  return next;
}

export function getServiceDemandStats(): Record<string, ServiceDemandRecord> {
  const db = getDb();
  return db.serviceStats && typeof db.serviceStats === 'object' ? db.serviceStats : {};
}

export function getFormArticleOverrides(): Record<string, FormArticleOverrideRecord> {
  const db = getDb();
  return db.formArticleOverrides && typeof db.formArticleOverrides === 'object'
    ? db.formArticleOverrides
    : {};
}

export function upsertFormArticleOverride(
  slug: string,
  patch: Partial<FormArticleOverrideRecord>
): FormArticleOverrideRecord {
  const db = getDb();
  if (!db.formArticleOverrides || typeof db.formArticleOverrides !== 'object') {
    db.formArticleOverrides = {};
  }
  const cleanSlug = String(slug || '').trim();
  const prev = db.formArticleOverrides[cleanSlug] || { slug: cleanSlug };
  const merged: FormArticleOverrideRecord = {
    ...prev,
    ...patch,
    slug: cleanSlug,
    formArticle: {
      ...(prev.formArticle || {}),
      ...(patch.formArticle || {}),
    },
    updatedAt: patch.updatedAt || prev.updatedAt,
  };
  db.formArticleOverrides[cleanSlug] = merged;
  saveDb(db);
  return merged;
}

export function getFormDownloadStats(): Record<string, FormDownloadStatsRecord> {
  const db = getDb();
  return db.formDownloadStats && typeof db.formDownloadStats === 'object'
    ? db.formDownloadStats
    : {};
}

export function incrementFormDownloadClick(slug: string): FormDownloadStatsRecord {
  const db = getDb();
  if (!db.formDownloadStats || typeof db.formDownloadStats !== 'object') {
    db.formDownloadStats = {};
  }
  const cleanSlug = String(slug || '').trim();
  const nowIso = new Date().toISOString();
  const prev = db.formDownloadStats[cleanSlug] || { clicks: 0 };
  const next: FormDownloadStatsRecord = {
    clicks: (Number(prev.clicks) || 0) + 1,
    lastDownloadedAt: nowIso,
  };
  if (cleanSlug) {
    db.formDownloadStats[cleanSlug] = next;
    const prevDelta = pendingFormDownloadDeltas.get(cleanSlug) || {
      clicks: 0,
      lastDownloadedAt: nowIso,
    };
    pendingFormDownloadDeltas.set(cleanSlug, {
      clicks: prevDelta.clicks + 1,
      lastDownloadedAt: nowIso,
    });
    scheduleMetricsFlush();
  }
  return next;
}

// ============================================================
// AUTOMATED DAILY CONTENT UPDATE SYSTEM — PERSISTENCE & UNIQUENESS
// ============================================================

export type AutoSyncPublishMode = 'draft_only' | 'smart_auto_publish' | 'paused';

export interface AutoSyncSettings {
  /** Legacy boolean synced with publishMode === 'smart_auto_publish' for backwards compatibility */
  autoPublishEnabled: boolean;
  /** Safe 3-state publishing control: Draft Only (default), Smart Auto-Publish (strict 9-point gate), or Paused */
  publishMode?: AutoSyncPublishMode;
  initialCutoffDateIst: string;
  overlapHours: number;
  scheduleHoursIst: number[];
  maxPostsPerRun: number;
  minAutoPublishConfidence: number;
}

export interface AutoSyncVerifiedDateRecord {
  postDate: string;
  documentDate?: string;
  officialPublicationDate?: string;
  source: string;
  pdfSha256?: string;
  verifiedAt: string;
}

export interface AutoSyncHttpCacheEntry {
  url: string;
  etag?: string;
  lastModified?: string;
  pdfSha256?: string;
  pdfCreationDate?: string;
  isImageOnlyPdf?: boolean;
  ocrUsed?: boolean;
  ocrConfidence?: number;
  ocrLanguages?: string[];
  ocrError?: string;
  extractedTextSnippet?: string;
  checkedAt: string;
}

export interface AutoSyncDeferredRetryRecord {
  url: string;
  sourceId: string;
  sourceName: string;
  title: string;
  error: string;
  errorCategory?: string;
  attempts: number;
  firstFailedAt: string;
  lastTriedAt: string;
  nextRetryAfter: string;
}

export type AutoSyncTriggerType =
  | 'scheduled_ist'
  | 'external_cron'
  | 'manual'
  | 'retry'
  | 'dry_run';

export interface AutoSyncQueuedScan {
  slotKey: string;
  trigger: 'external_cron' | 'scheduled_ist';
  triggerLabel?: string;
  requestedAt: string;
  reason: string;
}

export interface AutoSyncSkippedSlotLog {
  slotKey: string;
  trigger: AutoSyncTriggerType;
  triggerLabel: string;
  timestamp: string;
  action:
    | 'queued_after_active'
    | 'coalesced_recent_full_scan'
    | 'skipped_duplicate_slot'
    | 'recovered_missed_slot';
  reason: string;
  overlappingJobId?: string;
  activeJobId?: string;
}

export interface AutoSyncState {
  lastScanAt?: string;
  lastSuccessfulScanAt?: string;
  lastSuccessfulAutoScanAt?: string;
  lastSuccessfulAutoTrigger?: 'external_cron' | 'scheduled_ist';
  lastCronTriggerAt?: string;
  lastDryRunAt?: string;
  lastScheduledSlotKey?: string;
  queuedScheduledScan?: AutoSyncQueuedScan | null;
  skippedSlotLogs?: AutoSyncSkippedSlotLog[];
  totalAutoPublished: number;
  totalAutoUpdated: number;
  totalDuplicatesSkipped: number;
  totalDraftsQueued: number;
}

export interface AutoSyncUniqueIndex {
  slugs: Record<string, string>;
  urlHashes: Record<string, string>;
  pdfHashes: Record<string, string>;
  compositeKeys: Record<string, string>;
}

export interface AutoSyncItemLog {
  postId?: string;
  title: string;
  category: string;
  noticeCategoryLabel?: string;
  org: string;
  stage: string;
  postDate?: string;
  documentDate?: string;
  officialPublicationDate?: string;
  examinationDate?: string;
  deadlineDate?: string;
  publishedDateSource?: string;
  sourceId: string;
  sourceName: string;
  officialUrl: string;
  pdfSha256?: string;
  confidence: number;
  reason?: string;
  changes?: string[];
  dryRunSimulated?: boolean;
  action: 'published' | 'updated' | 'draft' | 'duplicate_skipped';
}

export type AutoSyncErrorCategory =
  | 'dns'
  | 'tls'
  | 'timeout'
  | 'network'
  | 'pdf_size_limit'
  | 'ocr_failed'
  | 'http_restricted'
  | 'http_error'
  | 'robots'
  | 'empty_js_shell'
  | 'parse_empty'
  | 'allowlist';

export type AutoSyncSourceStatus =
  | 'extracted'
  | 'central_fallback'
  | 'login_only'
  | 'reachable_no_notices'
  | 'restricted'
  | 'failing'
  | 'pending'
  // Legacy values preserved for backwards compatibility with older db.json records
  | 'ok'
  | 'robots_restricted';

export interface AutoSyncFailedSourceLog {
  sourceId: string;
  sourceName: string;
  url: string;
  attempts: number;
  statusCode?: number;
  error: string;
  errorCategory?: AutoSyncErrorCategory;
  underlyingCause?: string;
  usedIpv4Fallback?: boolean;
  usedVerifiedCaChain?: boolean;
  usedCentralFallback?: boolean;
  robotsBlocked?: boolean;
  restricted?: boolean;
  fallbackUrl?: string;
  rawLinksDiscovered?: number;
  directError?: string;
}

export interface AutoSyncSourceHealth {
  sourceId: string;
  name: string;
  url: string;
  group: 'core' | 'rrb_regional' | 'existing_portal';
  category: string;
  /** Distinguishes genuine public notice feeds from verified candidate-login-only portals */
  portalRole?: 'notice_feed' | 'login_only';
  lastRunId?: string;
  lastCheckedAt?: string;
  /** Actual measured execution time for THIS single portal in milliseconds */
  lastDurationMs?: number;
  /** Timestamp of the last scan where HTTP responded 200 OK directly (even if 0 notices extracted) */
  lastReachableAt?: string;
  /** Timestamp of the last REAL scan where this portal's OWN direct official URL extracted >= 1 notice (NEVER advanced by central fallback!) */
  lastSuccessAt?: string;
  lastSuccessfulExtractionAt?: string;
  lastDirectSuccessAt?: string;
  /** Timestamp when notices were last discovered via a central official fallback board */
  lastCentralFallbackAt?: string;
  /** Underlying reason why direct regional/portal fetch failed when central fallback was used */
  lastDirectError?: string;
  lastStatus: AutoSyncSourceStatus;
  lastHttpStatus?: number;
  /** Exact URL that actually yielded extracted notices (kept separate from any failing secondary subpage!) */
  successfulEndpointUrl?: string;
  /** HTTP status code of the actual successful extraction endpoint (e.g. 200) */
  successfulHttpStatus?: number;
  /** Secondary or failed endpoint URL if an additional/primary URL returned an error */
  lastFailedEndpointUrl?: string;
  /** HTTP status code of the failed endpoint (never overwrites successfulHttpStatus!) */
  lastFailedHttpStatus?: number;
  lastErrorCategory?: AutoSyncErrorCategory;
  lastDiagnosticDetail?: string;
  extractionMethodUsed?: string;
  usedVerifiedCaChain?: boolean;
  usedCentralFallback?: boolean;
  usedIpv4Fallback?: boolean;
  consecutiveFailures: number;
  lastError?: string;
  rawLinksDiscoveredLastRun?: number;
  /** Count of raw links directly extracted from this portal itself (0 when only central fallback was used) */
  uniqueDirectLinksLastRun?: number;
  itemsFoundLastRun?: number;
}

export interface AutoSyncBrokenLinkLog {
  sourceId: string;
  sourceName: string;
  title: string;
  url: string;
  statusCode?: number;
  error: string;
  errorCategory?: AutoSyncErrorCategory;
  deferredRetryQueued?: boolean;
}

export interface AutoSyncNotificationRecord {
  id: string;
  createdAt: string;
  severity: 'info' | 'warning' | 'error';
  type: 'scan_failed' | 'new_posts' | 'broken_links';
  title: string;
  message: string;
  runId?: string;
  read: boolean;
  details?: string[];
}

export interface AutoSyncRunRecord {
  id: string;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  trigger: AutoSyncTriggerType;
  triggerLabel?: string;
  isPartialRetry?: boolean;
  slotKey?: string;
  dryRun: boolean;
  publishMode?: AutoSyncPublishMode;
  status: 'ok' | 'partial' | 'failed';
  /** Plain-English explanation of WHY a run received 'partial' or 'failed' status */
  partialReason?: string;
  windowStartIso: string;
  windowEndIso: string;
  sourcesChecked: number;
  /** Sources where >= 1 real official notice was extracted DIRECTLY from the portal itself (excludes central fallback) */
  sourcesDirectExtracted?: number;
  /** Sources where direct extraction failed/empty and notices were retrieved via a permitted central official fallback board */
  sourcesCentralFallback?: number;
  /** Combined extracting count (sourcesDirectExtracted + sourcesCentralFallback) */
  sourcesTotalExtracting?: number;
  /** Strictly equals sourcesDirectExtracted (never inflates direct portal success with central fallbacks) */
  sourcesExtracted?: number;
  /** Verified candidate login-only portals (e.g. cnr.nic.in, onlinerr.ignou.ac.in) — NEVER misreported as broken or empty feeds */
  sourcesLoginOnly?: number;
  /** Sources that returned HTTP 200 OK directly but yielded 0 valid notices (e.g. JS SPA shell or empty page) */
  sourcesReachableNoNotices?: number;
  /** Sources returning HTTP 401/403/451 or disallowed by robots.txt */
  sourcesRestricted?: number;
  /** Backwards-compatible count of directly extracting sources */
  sourcesSucceeded: number;
  /** Strictly non-restricted failures (DNS/TLS/Timeout/HTTP 404/5xx without fallback) */
  sourcesFailed: number;
  /** Deduplicated raw notice links discovered across portals during THIS exact run (shared central fallback URLs counted ONCE, never multiplied across 21 RRBs) */
  rawLinksDiscovered?: number;
  /** Un-deduplicated raw link total before central fallback deduplication (kept for transparency) */
  rawLinksBeforeFallbackDedup?: number;
  /** Count of unique verified notice URLs / canonical notices within the active window */
  uniqueVerifiedNoticesCount?: number;
  /** Unique verified notices newly discovered (published + updated + saved/simulated drafts) */
  newlyDiscoveredCount?: number;
  /** Unique verified notices already present in DB (duplicates skipped) */
  previouslyProcessedCount?: number;
  /** Temporary link/PDF errors queued for deferred automatic recheck */
  deferredRetriesQueuedCount?: number;
  candidatesExtracted: number;
  publishedCount: number;
  updatedCount: number;
  draftsCount: number;
  /** Explicitly separates simulated dry-run draft candidates from actual saved drafts */
  simulatedDraftCandidatesCount?: number;
  actualDraftsSavedCount?: number;
  duplicatesSkippedCount: number;
  publishedItems: AutoSyncItemLog[];
  updatedItems: AutoSyncItemLog[];
  draftItems: AutoSyncItemLog[];
  duplicateItems: AutoSyncItemLog[];
  failedSources: AutoSyncFailedSourceLog[];
  restrictedSources?: AutoSyncFailedSourceLog[];
  reachableEmptySources?: AutoSyncFailedSourceLog[];
  centralFallbackSources?: AutoSyncFailedSourceLog[];
  loginOnlySources?: AutoSyncFailedSourceLog[];
  brokenLinks?: AutoSyncBrokenLinkLog[];
  sizeIssues?: AutoSyncBrokenLinkLog[];
  repeatedInRunCount?: number;
  ocrIssues?: AutoSyncBrokenLinkLog[];
  backupPath?: string;
  storageMode?: 'db.json';
  error?: string;
}

export const DEFAULT_AUTO_SYNC_SETTINGS: AutoSyncSettings = {
  autoPublishEnabled: false,
  publishMode: 'draft_only',
  initialCutoffDateIst: '2026-12-11',
  overlapHours: 48,
  scheduleHoursIst: [8, 14, 20],
  maxPostsPerRun: 40,
  minAutoPublishConfidence: 95,
};

export const DEFAULT_AUTO_SYNC_STATE: AutoSyncState = {
  totalAutoPublished: 0,
  totalAutoUpdated: 0,
  totalDuplicatesSkipped: 0,
  totalDraftsQueued: 0,
  lastScheduledSlotKey: '',
  queuedScheduledScan: null,
  skippedSlotLogs: [],
};

const AUTO_SYNC_LOCK_PATH = path.join(path.dirname(DB_PATH), '.auto-sync.lock');
const LOCK_STALE_MS = 20 * 60 * 1000;
let inProcessAutoSyncLock: Promise<void> = Promise.resolve();

/**
 * Cross-process + in-process mutex protecting database uniqueness checks and writes
 * during simultaneous manual, in-process, Hostinger cron, or Cloud Scheduler scans.
 */
export async function withAutoSyncDbLock<T>(
  ownerTag: string,
  fn: () => Promise<T> | T
): Promise<T> {
  let releaseQueue!: () => void;
  const prev = inProcessAutoSyncLock;
  inProcessAutoSyncLock = new Promise<void>((resolve) => {
    releaseQueue = resolve;
  });
  await prev;

  let lockFd: number | null = null;
  const lockDir = path.dirname(AUTO_SYNC_LOCK_PATH);
  try {
    if (!fs.existsSync(lockDir)) {
      fs.mkdirSync(lockDir, { recursive: true });
    }
    const deadline = Date.now() + 15_000;
    while (lockFd === null) {
      try {
        lockFd = fs.openSync(AUTO_SYNC_LOCK_PATH, 'wx');
        fs.writeFileSync(
          lockFd,
          JSON.stringify({ pid: process.pid, owner: ownerTag, acquiredAt: new Date().toISOString() }),
          'utf8'
        );
      } catch (err: any) {
        if (err?.code !== 'EEXIST') {
          break;
        }
        try {
          const stat = fs.statSync(AUTO_SYNC_LOCK_PATH);
          if (Date.now() - stat.mtimeMs > LOCK_STALE_MS) {
            fs.unlinkSync(AUTO_SYNC_LOCK_PATH);
            continue;
          }
        } catch {
          continue;
        }
        if (Date.now() > deadline) {
          throw new Error('Another automated sync database transaction is currently in progress.');
        }
        await new Promise((r) => setTimeout(r, 120));
      }
    }

    lastStatCheckedAt = 0;
    return await fn();
  } finally {
    if (lockFd !== null) {
      try {
        fs.closeSync(lockFd);
      } catch {}
      try {
        fs.unlinkSync(AUTO_SYNC_LOCK_PATH);
      } catch {}
    }
    releaseQueue();
  }
}

export function getAutoSyncSettings(): AutoSyncSettings {
  const db = getDb();
  const raw = (db.autoSyncSettings || {}) as Partial<AutoSyncSettings>;
  const resolvedMode: AutoSyncPublishMode = effectiveMode(raw.publishMode);
  return {
    ...DEFAULT_AUTO_SYNC_SETTINGS,
    ...raw,
    publishMode: resolvedMode,
    autoPublishEnabled: resolvedMode === 'smart_auto_publish',
    minAutoPublishConfidence: Math.max(95, Number(raw.minAutoPublishConfidence ?? 95) || 95),
    scheduleHoursIst:
      Array.isArray(raw.scheduleHoursIst) && raw.scheduleHoursIst.length > 0
        ? raw.scheduleHoursIst
        : [8, 14, 20],
  };
}

export function updateAutoSyncSettings(partial: Partial<AutoSyncSettings>): AutoSyncSettings {
  const db = getDb();
  const current = getAutoSyncSettings();
  let nextMode: AutoSyncPublishMode = current.publishMode || 'draft_only';
  if (partial.publishMode === 'draft_only' || partial.publishMode === 'smart_auto_publish' || partial.publishMode === 'paused') {
    nextMode = partial.publishMode;
  } else if (typeof partial.autoPublishEnabled === 'boolean') {
    nextMode = partial.autoPublishEnabled ? 'smart_auto_publish' : 'draft_only';
  }
  nextMode = effectiveMode(nextMode);
  const next: AutoSyncSettings = {
    ...current,
    ...partial,
    publishMode: nextMode,
    autoPublishEnabled: nextMode === 'smart_auto_publish',
    overlapHours: Math.max(1, Math.min(168, Number(partial.overlapHours ?? current.overlapHours) || 48)),
    maxPostsPerRun: Math.max(1, Math.min(100, Number(partial.maxPostsPerRun ?? current.maxPostsPerRun) || 40)),
    // Smart Auto-Publish strictly enforces >= 95% confidence floor
    minAutoPublishConfidence: Math.max(
      95,
      Math.min(99, Number(partial.minAutoPublishConfidence ?? current.minAutoPublishConfidence) || 95)
    ),
  };
  db.autoSyncSettings = next;
  saveDb(db);
  return next;
}

export function getAutoSyncVerifiedDates(): Record<string, AutoSyncVerifiedDateRecord> {
  const db = getDb();
  return db.autoSyncVerifiedDates && typeof db.autoSyncVerifiedDates === 'object'
    ? db.autoSyncVerifiedDates
    : {};
}

export function upsertAutoSyncVerifiedDates(entries: Record<string, AutoSyncVerifiedDateRecord>): void {
  const keys = Object.keys(entries);
  if (keys.length === 0) return;
  const db = getDb();
  if (!db.autoSyncVerifiedDates || typeof db.autoSyncVerifiedDates !== 'object') {
    db.autoSyncVerifiedDates = {};
  }
  for (const k of keys) {
    db.autoSyncVerifiedDates[k] = entries[k];
  }
  // Keep bounded to latest 1500 entries so db.json stays compact
  const allKeys = Object.keys(db.autoSyncVerifiedDates);
  if (allKeys.length > 1500) {
    const sorted = allKeys.sort((a, b) =>
      (db.autoSyncVerifiedDates![a]?.verifiedAt || '').localeCompare(db.autoSyncVerifiedDates![b]?.verifiedAt || '')
    );
    for (const oldKey of sorted.slice(0, allKeys.length - 1500)) {
      delete db.autoSyncVerifiedDates[oldKey];
    }
  }
  saveDb(db);
}

export function getAutoSyncHttpCache(): Record<string, AutoSyncHttpCacheEntry> {
  const db = getDb();
  return db.autoSyncHttpCache && typeof db.autoSyncHttpCache === 'object' ? db.autoSyncHttpCache : {};
}

export function upsertAutoSyncHttpCache(entries: Record<string, AutoSyncHttpCacheEntry>): void {
  const keys = Object.keys(entries);
  if (keys.length === 0) return;
  const db = getDb();
  if (!db.autoSyncHttpCache || typeof db.autoSyncHttpCache !== 'object') {
    db.autoSyncHttpCache = {};
  }
  for (const k of keys) {
    db.autoSyncHttpCache[k] = entries[k];
  }
  const allKeys = Object.keys(db.autoSyncHttpCache);
  if (allKeys.length > 800) {
    const sorted = allKeys.sort((a, b) =>
      (db.autoSyncHttpCache![a]?.checkedAt || '').localeCompare(db.autoSyncHttpCache![b]?.checkedAt || '')
    );
    for (const oldKey of sorted.slice(0, allKeys.length - 800)) {
      delete db.autoSyncHttpCache[oldKey];
    }
  }
  saveDb(db);
}

export function getAutoSyncDeferredRetries(): AutoSyncDeferredRetryRecord[] {
  const db = getDb();
  return Array.isArray(db.autoSyncDeferredRetries) ? db.autoSyncDeferredRetries : [];
}

export function saveAutoSyncDeferredRetries(records: AutoSyncDeferredRetryRecord[]): void {
  const db = getDb();
  db.autoSyncDeferredRetries = records.slice(0, 60);
  saveDb(db);
}

export function getAutoSyncState(): AutoSyncState {
  const db = getDb();
  return {
    ...DEFAULT_AUTO_SYNC_STATE,
    ...(db.autoSyncState || {}),
  };
}

export function saveAutoSyncState(state: AutoSyncState): AutoSyncState {
  const db = getDb();
  db.autoSyncState = {
    ...DEFAULT_AUTO_SYNC_STATE,
    ...state,
  };
  saveDb(db);
  return db.autoSyncState;
}

export function getAutoSyncUniqueIndex(): AutoSyncUniqueIndex {
  const db = getDb();
  const idx = db.autoSyncUniqueIndex || { slugs: {}, urlHashes: {}, pdfHashes: {}, compositeKeys: {} };
  return {
    slugs: { ...(idx.slugs || {}) },
    urlHashes: { ...(idx.urlHashes || {}) },
    pdfHashes: { ...(idx.pdfHashes || {}) },
    compositeKeys: { ...(idx.compositeKeys || {}) },
  };
}

/**
 * Atomically checks database-level uniqueness keys and inserts or updates a post under lock.
 * Guarantees zero duplicate posts even under simultaneous scans.
 */
export async function commitAutoSyncPostAtomic(params: {
  mode: 'insert' | 'update';
  post: any;
  urlHashes: string[];
  pdfSha256?: string;
  compositeKeys: string[];
}): Promise<{ committed: boolean; conflictPostId?: string; conflictReason?: string; postId: string }> {
  return withAutoSyncDbLock(`commit:${params.post?.id || 'post'}`, () => {
    const db = getDb();
    if (!Array.isArray(db.customPosts)) db.customPosts = [];
    if (!db.autoSyncUniqueIndex) {
      db.autoSyncUniqueIndex = { slugs: {}, urlHashes: {}, pdfHashes: {}, compositeKeys: {} };
    }
    const idx = db.autoSyncUniqueIndex;
    const targetId = String(params.post?.id || '').trim();
    const targetSlugKey = targetId.toLowerCase();
    const previousStatus = params.mode === 'update'
      ? db.customPosts.find((row:any) => row.id === targetId)?.publicationStatus : undefined;

    if (params.mode === 'insert') {
      if (idx.slugs[targetSlugKey] || db.customPosts.some((p: any) => p && String(p.id).toLowerCase() === targetSlugKey)) {
        return {
          committed: false,
          conflictPostId: idx.slugs[targetSlugKey] || targetId,
          conflictReason: 'Database unique slug constraint matched',
          postId: targetId,
        };
      }
      for (const h of params.urlHashes) {
        if (h && idx.urlHashes[h]) {
          return {
            committed: false,
            conflictPostId: idx.urlHashes[h],
            conflictReason: 'Database unique official URL hash constraint matched',
            postId: targetId,
          };
        }
      }
      if (params.pdfSha256 && idx.pdfHashes[params.pdfSha256]) {
        return {
          committed: false,
          conflictPostId: idx.pdfHashes[params.pdfSha256],
          conflictReason: 'Database unique PDF SHA-256 hash constraint matched',
          postId: targetId,
        };
      }
      for (const ck of params.compositeKeys) {
        if (ck && idx.compositeKeys[ck]) {
          return {
            committed: false,
            conflictPostId: idx.compositeKeys[ck],
            conflictReason: 'Database unique (org + advtNo + year + stage) constraint matched',
            postId: targetId,
          };
        }
      }
      db.customPosts.unshift(params.post);
    } else {
      const existingIdx = db.customPosts.findIndex((p: any) => p && String(p.id).toLowerCase() === targetSlugKey);
      if (existingIdx !== -1) {
        if (db.customPosts[existingIdx].v9Hold) return {
          committed:false,conflictPostId:targetId,conflictReason:'Draft held in V9 Recovery',postId:targetId
        };
        db.customPosts[existingIdx] = {
          ...db.customPosts[existingIdx],
          ...params.post,
          id: db.customPosts[existingIdx].id,
        };
      } else {
        db.customPosts.unshift(params.post);
      }
    }

    idx.slugs[targetSlugKey] = targetId;
    for (const h of params.urlHashes) {
      if (h) idx.urlHashes[h] = targetId;
    }
    if (params.pdfSha256) {
      idx.pdfHashes[params.pdfSha256] = targetId;
    }
    for (const ck of params.compositeKeys) {
      if (ck) idx.compositeKeys[ck] = targetId;
    }

    const timestamp = new Date().toISOString();
    const newStatus = params.post.publicationStatus || previousStatus || 'draft';
    const event: DraftLifecycleEvent = {
      id: 'sync-' + targetId + '-' + Date.now(), postId: targetId,
      title: params.post.title, category: params.post.category, org: params.post.org,
      timestamp, actor: 'auto-sync', previousStatus, newStatus,
      action: params.mode === 'update' ? 'merged' : newStatus === 'published' ? 'published' : 'draft_created',
    };
    db.draftLifecycleLog = [event, ...(db.draftLifecycleLog || [])].slice(0,500);
    saveDb(db);
    return { committed: true, postId: targetId };
  });
}

export function addAutoSyncRunRecord(run: AutoSyncRunRecord): AutoSyncRunRecord {
  const db = getDb();
  if (!Array.isArray(db.autoSyncRuns)) db.autoSyncRuns = [];
  db.autoSyncRuns.unshift(run);
  if (db.autoSyncRuns.length > 50) {
    db.autoSyncRuns = db.autoSyncRuns.slice(0, 50);
  }
  saveDb(db);
  return run;
}

export function getAutoSyncRuns(limit = 30): AutoSyncRunRecord[] {
  const db = getDb();
  return (Array.isArray(db.autoSyncRuns) ? db.autoSyncRuns : []).slice(0, limit);
}

export function getAutoSyncSourceHealth(): Record<string, AutoSyncSourceHealth> {
  const db = getDb();
  return db.autoSyncSourceHealth && typeof db.autoSyncSourceHealth === 'object'
    ? db.autoSyncSourceHealth
    : {};
}

export function saveAutoSyncSourceHealth(healthMap: Record<string, AutoSyncSourceHealth>): void {
  const db = getDb();
  db.autoSyncSourceHealth = healthMap;
  saveDb(db);
}

/**
 * Creates an automatic rotating snapshot of db.json inside <DATA_DIR>/auto-backups/
 * before automated content mutations so existing posts and records can always be restored.
 */
export function createAutomaticDbBackup(reason = 'autosync', maxBackups = 14): string | null {
  try {
    initDb();
    if (!fs.existsSync(DB_PATH)) return null;
    const backupDir = path.join(DATA_DIR, 'auto-backups');
    fs.mkdirSync(backupDir, { recursive: true });

    const now = new Date();
    const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, '').replace('T', '-');
    const safeReason = String(reason || 'autosync').replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'autosync';
    const fileName = `db-${stamp}-${safeReason}.json`;
    const targetPath = path.join(backupDir, fileName);
    const tmpPath = `${targetPath}.${process.pid}.tmp`;

    fs.copyFileSync(DB_PATH, tmpPath);
    fs.renameSync(tmpPath, targetPath);

    // Prune older backups beyond maxBackups
    try {
      const files = fs
        .readdirSync(backupDir)
        .filter((f) => f.startsWith('db-') && f.endsWith('.json'))
        .sort();
      if (files.length > maxBackups) {
        for (const stale of files.slice(0, files.length - maxBackups)) {
          try {
            fs.unlinkSync(path.join(backupDir, stale));
          } catch {}
        }
      }
    } catch {}

    return targetPath;
  } catch (err) {
    console.warn('[AutoSync] Automatic DB backup warning:', err);
    return null;
  }
}

export function addAutoSyncNotification(
  input: Omit<AutoSyncNotificationRecord, 'id' | 'createdAt' | 'read'> & {
    id?: string;
    createdAt?: string;
    read?: boolean;
  }
): AutoSyncNotificationRecord {
  const db = getDb();
  if (!Array.isArray(db.autoSyncNotifications)) db.autoSyncNotifications = [];
  const record: AutoSyncNotificationRecord = {
    id: input.id || `asnotif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: input.createdAt || new Date().toISOString(),
    severity: input.severity,
    type: input.type,
    title: input.title,
    message: input.message,
    runId: input.runId,
    read: Boolean(input.read),
    details: Array.isArray(input.details) ? input.details.slice(0, 12) : undefined,
  };
  db.autoSyncNotifications.unshift(record);
  if (db.autoSyncNotifications.length > 80) {
    db.autoSyncNotifications = db.autoSyncNotifications.slice(0, 80);
  }
  saveDb(db);
  return record;
}

export function getAutoSyncNotifications(limit = 40): AutoSyncNotificationRecord[] {
  const db = getDb();
  return (Array.isArray(db.autoSyncNotifications) ? db.autoSyncNotifications : []).slice(0, limit);
}

export type AutoSyncJobStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

export interface AutoSyncJobRecord {
  jobId: string;
  status: AutoSyncJobStatus;
  trigger: AutoSyncTriggerType;
  triggerLabel?: string;
  isPartialRetry?: boolean;
  slotKey?: string;
  dryRun: boolean;
  requestedSourceIds?: string[];
  targetSourceIds: string[];
  completedSourceIds: string[];
  currentBatchSourceIds: string[];
  currentPortalName: string;
  totalPortals: number;
  scannedPortals: number;
  /** Direct successful extractions only */
  directExtractedCount?: number;
  /** Central fallback extractions only */
  centralFallbackCount?: number;
  /** Backwards-compatible count (equals directExtractedCount) */
  extractedCount: number;
  reachableEmptyCount: number;
  restrictedCount: number;
  failedCount: number;
  noticesDiscovered: number;
  publishedCount: number;
  updatedCount: number;
  draftsCount: number;
  duplicatesSkippedCount: number;
  lastError?: string;
  lastHttpStatus?: number;
  estimatedRemainingSec: number | null;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  resumedCount: number;
  runId?: string;
  partialFailedSources?: AutoSyncFailedSourceLog[];
  partialRestrictedSources?: AutoSyncFailedSourceLog[];
  partialReachableEmptySources?: AutoSyncFailedSourceLog[];
  partialLoginOnlySources?: AutoSyncFailedSourceLog[];
  partialCentralFallbackSources?: AutoSyncFailedSourceLog[];
  partialBrokenLinks?: AutoSyncBrokenLinkLog[];
  partialCandidates?: any[];
}

export function getAutoSyncJobs(limit = 20): AutoSyncJobRecord[] {
  const db = getDb();
  return (Array.isArray(db.autoSyncJobs) ? db.autoSyncJobs : []).slice(0, limit);
}

export function getAutoSyncJobById(jobId: string): AutoSyncJobRecord | null {
  const jobs = getAutoSyncJobs(30);
  return jobs.find((j) => j.jobId === jobId) || null;
}

export function getActiveAutoSyncJob(): AutoSyncJobRecord | null {
  const jobs = getAutoSyncJobs(20);
  return jobs.find((j) => j.status === 'queued' || j.status === 'running') || null;
}

export function getResumableAutoSyncJob(maxAgeMs = 45 * 60 * 1000): AutoSyncJobRecord | null {
  const active = getActiveAutoSyncJob();
  if (!active) return null;
  const updatedMs = Date.parse(active.updatedAt || active.startedAt);
  if (!Number.isFinite(updatedMs)) return null;
  if (Date.now() - updatedMs > maxAgeMs) {
    // Stale abandoned job older than 45 minutes — mark failed so it never blocks new scans
    upsertAutoSyncJob({
      ...active,
      status: 'failed',
      completedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastError: 'Previous scan exceeded recovery window after interruption. Please start a fresh scan.',
      currentBatchSourceIds: [],
      currentPortalName: '',
      estimatedRemainingSec: 0,
      partialCandidates: undefined,
    });
    return null;
  }
  return active;
}

export function upsertAutoSyncJob(job: AutoSyncJobRecord): AutoSyncJobRecord {
  const db = getDb();
  if (!Array.isArray(db.autoSyncJobs)) db.autoSyncJobs = [];
  const idx = db.autoSyncJobs.findIndex((j) => j.jobId === job.jobId);
  if (idx >= 0) {
    db.autoSyncJobs[idx] = job;
  } else {
    db.autoSyncJobs.unshift(job);
  }
  if (db.autoSyncJobs.length > 20) {
    db.autoSyncJobs = db.autoSyncJobs.slice(0, 20);
  }
  saveDb(db);
  return job;
}

export function markAutoSyncNotificationsRead(ids?: string[]): number {
  const db = getDb();
  if (!Array.isArray(db.autoSyncNotifications)) return 0;
  const targetSet = Array.isArray(ids) && ids.length > 0 ? new Set(ids) : null;
  let updated = 0;
  for (const notif of db.autoSyncNotifications) {
    if (!notif.read && (!targetSet || targetSet.has(notif.id))) {
      notif.read = true;
      updated++;
    }
  }
  if (updated > 0) {
    saveDb(db);
  }
  return updated;
}

export interface CategoryMigrationCorrectedItem {
  id: string;
  title: string;
  publicationStatus: string;
  previousCategory?: string;
  newCategory?: string;
  previousStage?: string;
  newStage?: string;
  previousPostType?: string;
  newPostType?: string;
  canonicalType: CanonicalNoticeType;
  reasons: string[];
}

export interface CategoryMigrationAmbiguousItem {
  id: string;
  title: string;
  publicationStatus: string;
  category?: string;
  canonicalType: CanonicalNoticeType;
  ambiguityReason: string;
}

export interface CategoryAuditMigrationReport {
  executedAt: string;
  dryRun: boolean;
  backupPath: string | null;
  totalDynamicPostsAudited: number;
  totalPublishedDynamicPosts: number;
  totalDraftDynamicPosts: number;
  genuineAdmitCardsCount: number;
  genuineResultsCount: number;
  genuineAnswerKeysCount: number;
  correctedPostsCount: number;
  correctedReviewQueueCount: number;
  ambiguousPostsCount: number;
  correctedPosts: CategoryMigrationCorrectedItem[];
  ambiguousPosts: CategoryMigrationAmbiguousItem[];
}

/**
 * Permanently audits and normalizes categories, stages, noticeTypes, postTypes,
 * and structured types across all dynamic posts (db.customPosts) and reviewQueue
 * items using the single shared strict classifier.
 *
 * Guarantees:
 * - Creates an automatic DB backup BEFORE mutating db.json (when !dryRun and changes exist)
 * - NEVER deletes or duplicates any post, draft, URL, slug, SEO field, or PDF link
 * - Flags ambiguous notices with editorialReviewRequired: true for manual review
 */
export function runCategoryIntegrityMigration(options?: {
  dryRun?: boolean;
  createBackup?: boolean;
}): CategoryAuditMigrationReport {
  const dryRun = Boolean(options?.dryRun);
  const shouldBackup = options?.createBackup !== false;
  const db = getDb();
  const customPosts: SarkariItem[] = Array.isArray(db.customPosts) ? (db.customPosts as SarkariItem[]) : [];
  const reviewQueue: ReviewQueueItem[] = Array.isArray(db.reviewQueue) ? db.reviewQueue : [];

  const correctedPosts: CategoryMigrationCorrectedItem[] = [];
  const ambiguousPosts: CategoryMigrationAmbiguousItem[] = [];
  let genuineAdmitCardsCount = 0;
  let genuineResultsCount = 0;
  let genuineAnswerKeysCount = 0;
  let totalPublishedDynamicPosts = 0;
  let totalDraftDynamicPosts = 0;

  // Phase 1: Inspect every dynamic post/draft without mutating yet
  const pendingPostPatches: Array<{ index: number; patch: Partial<SarkariItem> & Record<string, any> }> = [];
  const postCategoryById = new Map<string, string>();

  for (let i = 0; i < customPosts.length; i++) {
    const post = customPosts[i];
    if (!post || !post.id) continue;

    const pubStatus = post.publicationStatus || 'published';
    if (pubStatus === 'draft') totalDraftDynamicPosts++;
    else totalPublishedDynamicPosts++;

    const audit = auditAndNormalizePostCategory(post);
    const cls = audit.classification;
    if (cls.isProcurementOrVendor) continue;

    if (cls.isGenuineAdmitCard && !cls.isAmbiguous) genuineAdmitCardsCount++;
    if (cls.isGenuineResult && !cls.isAmbiguous) genuineResultsCount++;
    if (cls.isGenuineAnswerKey && !cls.isAmbiguous) genuineAnswerKeysCount++;

    if (cls.isAmbiguous) {
      ambiguousPosts.push({
        id: post.id,
        title: post.title,
        publicationStatus: pubStatus,
        category: audit.patchedFields.category || post.category,
        canonicalType: cls.canonicalType,
        ambiguityReason: cls.ambiguityReason || 'Ambiguous stage/category requires manual review',
      });
    }

    const extraPatch: Record<string, any> = { ...audit.patchedFields };
    if ((post as any).noticeCategoryLabel && (post as any).noticeCategoryLabel !== cls.noticeCategoryLabel) {
      extraPatch.noticeCategoryLabel = cls.noticeCategoryLabel;
      audit.correctionReasons.push(
        `noticeCategoryLabel corrected from "${(post as any).noticeCategoryLabel}" to "${cls.noticeCategoryLabel}".`
      );
    }

    const finalCat = (extraPatch.category as string) || post.category;
    postCategoryById.set(post.id, finalCat);

    if (Object.keys(extraPatch).length > 0) {
      pendingPostPatches.push({ index: i, patch: extraPatch });
      correctedPosts.push({
        id: post.id,
        title: post.title,
        publicationStatus: pubStatus,
        previousCategory: post.category,
        newCategory: extraPatch.category || post.category,
        previousStage: post.stage,
        newStage: extraPatch.stage || post.stage,
        previousPostType: post.postType,
        newPostType: extraPatch.postType || post.postType,
        canonicalType: cls.canonicalType,
        reasons: audit.correctionReasons.length > 0 ? audit.correctionReasons : ['Normalized category metadata'],
      });
    }
  }

  // Phase 2: Check reviewQueue entries for stale categories
  const pendingQueuePatches: Array<{ index: number; category: string }> = [];
  for (let i = 0; i < reviewQueue.length; i++) {
    const rq = reviewQueue[i];
    if (!rq) continue;
    const matchedPostCat = rq.postId ? postCategoryById.get(rq.postId) : undefined;
    const targetCat =
      matchedPostCat ||
      classifySarkariNotice({
        title: rq.title,
        shortInfo: rq.shortInfo || rq.sourceExcerpt || '',
        org: rq.sourceId,
        defaultCategory: rq.category as any,
      }).recommendedCategory;

    if (targetCat && rq.category !== targetCat) {
      pendingQueuePatches.push({ index: i, category: targetCat });
    }
  }

  // Phase 3: Create backup BEFORE mutating if any changes are needed
  let backupPath: string | null = null;
  const hasAnyMutation = pendingPostPatches.length > 0 || pendingQueuePatches.length > 0;

  if (!dryRun && hasAnyMutation) {
    if (shouldBackup) {
      backupPath = createAutomaticDbBackup('pre-category-fix');
    }
    for (const { index, patch } of pendingPostPatches) {
      customPosts[index] = {
        ...customPosts[index],
        ...patch,
      };
    }
    for (const { index, category } of pendingQueuePatches) {
      reviewQueue[index] = {
        ...reviewQueue[index],
        category,
      };
    }
    db.customPosts = customPosts;
    db.reviewQueue = reviewQueue;
    saveDb(db);
  }

  return {
    executedAt: new Date().toISOString(),
    dryRun,
    backupPath,
    totalDynamicPostsAudited: customPosts.filter((p) => p && p.id).length,
    totalPublishedDynamicPosts,
    totalDraftDynamicPosts,
    genuineAdmitCardsCount,
    genuineResultsCount,
    genuineAnswerKeysCount,
    correctedPostsCount: correctedPosts.length,
    correctedReviewQueueCount: pendingQueuePatches.length,
    ambiguousPostsCount: ambiguousPosts.length,
    correctedPosts,
    ambiguousPosts,
  };
}

// ============================================================
// READ-ONLY DRAFT RECONCILIATION REPORT (FORENSIC AUDIT)
// ============================================================

export type DraftReconciliationStatus = 'pending' | 'published' | 'deleted' | 'archived' | 'merged';

export interface DraftReconciliationBackupPoint {
  fileName: string;
  snapshotAt: string;
  totalCustomPosts: number;
  draftCount: number;
  publishedCount: number;
  archivedCount: number;
  reviewQueuePendingCount: number;
  reviewQueueApprovedCount: number;
  reviewQueueDismissedCount: number;
}

export interface DraftReconciliationRecord {
  recordId: string;
  postId: string;
  recordSource: 'custom_post' | 'backup_snapshot' | 'review_queue' | 'lifecycle_log';
  title: string;
  org?: string;
  category?: string;
  officialUrl?: string;
  reconciliationStatus: DraftReconciliationStatus;
  wasEverDraft: boolean;
  hasMergedAmendments: boolean;
  autoSynced: boolean;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
  archivedAt?: string;
  mergedAt?: string;
  deletedDetectedAt?: string;
  disappearedBetween?: string;
  lastSeenBackup?: string;
  actor?: string;
  sourceNote: string;
  isProcurementWarning: boolean;
  procurementReason?: string;
}

export interface DraftReconciliationSummary {
  currentPendingDrafts: number;
  currentPublishedDynamicPosts: number;
  publishedFromDraftCount: number;
  currentArchivedPosts: number;
  currentMergedRecords: number;
  deletedOrRemovedCount: number;
  pendingReviewQueueNewDrafts: number;
  pendingReviewQueueUpdates: number;
  approvedReviewQueueItems: number;
  dismissedReviewQueueItems: number;
  peakHistoricalDrafts: number;
  peakHistoricalBackupAt: string | null;
  peakHistoricalBackupFile: string | null;
  deltaFromPeak: number;
  procurementDraftsFlagged: number;
  lifecycleEventsRecorded: number;
}

export interface DraftReconciliationReport {
  generatedAt: string;
  readOnly: true;
  mutationPerformed: false;
  storageDiagnostics: {
    storageHealth: StorageDiagnosticsReport['storageHealth'];
    displayDbPath: string;
    migrationStatus: StorageDiagnosticsReport['migrationStatus'];
    backupCount: number;
    backupsScanned: number;
  };
  summary: DraftReconciliationSummary;
  possibleCauses: string[];
  backupTimeline: DraftReconciliationBackupPoint[];
  recentLifecycleEvents: DraftLifecycleEvent[];
  records: DraftReconciliationRecord[];
}

function parseBackupTimestampFromFilename(fileName: string, fallbackMtimeMs: number): string {
  // Matches db-YYYYMMDD-HHMMSS-*.json or db-*-YYYYMMDD-HHMMSS.json
  const m = fileName.match(/(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})/);
  if (m) {
    const [, y, mo, d, h, mi, s] = m;
    const iso = `${y}-${mo}-${d}T${h}:${mi}:${s}.000Z`;
    const parsed = Date.parse(iso);
    if (!Number.isNaN(parsed)) {
      return new Date(parsed).toISOString();
    }
  }
  return new Date(fallbackMtimeMs).toISOString();
}

/**
 * Strictly READ-ONLY forensic draft reconciliation report.
 *
 * Guarantees:
 * - NEVER writes to db.json (never calls saveDb)
 * - NEVER deletes, restores, merges, or modifies any post, draft, reviewQueue item, or backup file
 * - Confines backup file reads strictly inside the auto-backups directory
 */
export function buildReadOnlyDraftReconciliationReport(options?: {
  backupDirOverride?: string;
}): DraftReconciliationReport {
  const generatedAt = new Date().toISOString();
  const exists = fs.existsSync(DB_PATH);
  if (!exists && !options?.backupDirOverride) throw new Error("Reconciliation unavailable until db.json exists");
  const db: DatabaseSchema = exists ? JSON.parse(fs.readFileSync(DB_PATH, "utf8")) : structuredClone(DEFAULT_DB);
  const storage = getStorageDiagnostics();

  const customPosts: any[] = Array.isArray(db.customPosts) ? db.customPosts.filter((p) => p && p.id) : [];
  const reviewQueue: ReviewQueueItem[] = Array.isArray(db.reviewQueue) ? db.reviewQueue.filter(Boolean) : [];
  const lifecycleLog: DraftLifecycleEvent[] = Array.isArray(db.draftLifecycleLog)
    ? db.draftLifecycleLog.filter(Boolean)
    : [];
  const postHealthOverrides =
    db.postHealthOverrides && typeof db.postHealthOverrides === 'object' ? db.postHealthOverrides : {};
  const autoSyncRuns: AutoSyncRunRecord[] = Array.isArray(db.autoSyncRuns) ? db.autoSyncRuns : [];

  // 1. Safely scan backup snapshots inside DATA_DIR/auto-backups (read-only, strictly path-confined)
  const backupRoot = path.resolve(options?.backupDirOverride || path.join(DATA_DIR, 'auto-backups'));
  const backupTimeline: DraftReconciliationBackupPoint[] = [];

  interface HistoricalPostTrack {
    postId: string;
    firstSeenAt: string;
    lastSeenAt: string;
    firstSeenBackup: string;
    lastSeenBackup: string;
    lastSeenIndex: number;
    wasEverDraft: boolean;
    lastStatus: string;
    lastSnapshot: any;
  }

  const historicalByPostId = new Map<string, HistoricalPostTrack>();
  const validBackups: Array<{
    fileName: string;
    snapshotAt: string;
    parsed: any;
  }> = [];

  try {
    if (fs.existsSync(backupRoot) && fs.statSync(backupRoot).isDirectory()) {
      const entries = fs
        .readdirSync(backupRoot)
        .filter((name) => name.endsWith('.json') && !name.includes('..') && !name.includes('/') && !name.includes('\\'))
        .slice(0, 200);

      for (const fileName of entries) {
        const resolved = path.resolve(backupRoot, fileName);
        if (!resolved.startsWith(backupRoot + path.sep)) continue;
        try {
          const stat = fs.statSync(resolved);
          if (!stat.isFile() || stat.size < 20 || stat.size > 50 * 1024 * 1024) continue;
          const raw = fs.readFileSync(resolved, 'utf-8');
          const parsed = JSON.parse(raw);
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
          const snapshotAt = parseBackupTimestampFromFilename(fileName, stat.mtimeMs);
          validBackups.push({ fileName, snapshotAt, parsed });
        } catch {
          // Skip unreadable backup safely without modifying anything
        }
      }
    }
  } catch {
    // Ignore missing backup folder safely
  }

  // Sort backups chronologically oldest -> newest
  validBackups.sort((a, b) => Date.parse(a.snapshotAt) - Date.parse(b.snapshotAt));

  for (let bIdx = 0; bIdx < validBackups.length; bIdx++) {
    const b = validBackups[bIdx];
    const bPosts: any[] = Array.isArray(b.parsed.customPosts) ? b.parsed.customPosts.filter((p: any) => p && p.id) : [];
    const bQueue: any[] = Array.isArray(b.parsed.reviewQueue) ? b.parsed.reviewQueue.filter(Boolean) : [];

    let draftCount = 0;
    let publishedCount = 0;
    let archivedCount = 0;

    for (const p of bPosts) {
      const st = String(p.publicationStatus || 'published').toLowerCase();
      if (st === 'draft') draftCount++;
      else if (st === 'archived') archivedCount++;
      else publishedCount++;

      const existingTrack = historicalByPostId.get(p.id);
      if (!existingTrack) {
        historicalByPostId.set(p.id, {
          postId: p.id,
          firstSeenAt: b.snapshotAt,
          lastSeenAt: b.snapshotAt,
          firstSeenBackup: b.fileName,
          lastSeenBackup: b.fileName,
          lastSeenIndex: bIdx,
          wasEverDraft: st === 'draft',
          lastStatus: st,
          lastSnapshot: p,
        });
      } else {
        existingTrack.lastSeenAt = b.snapshotAt;
        existingTrack.lastSeenBackup = b.fileName;
        existingTrack.lastSeenIndex = bIdx;
        if (st === 'draft') existingTrack.wasEverDraft = true;
        existingTrack.lastStatus = st;
        existingTrack.lastSnapshot = p;
      }
    }

    backupTimeline.push({
      fileName: b.fileName,
      snapshotAt: b.snapshotAt,
      totalCustomPosts: bPosts.length,
      draftCount,
      publishedCount,
      archivedCount,
      reviewQueuePendingCount: bQueue.filter((q) => q?.status === 'pending').length,
      reviewQueueApprovedCount: bQueue.filter((q) => q?.status === 'approved').length,
      reviewQueueDismissedCount: bQueue.filter((q) => q?.status === 'dismissed').length,
    });
  }

  // Index lifecycle events by postId
  const lifecycleByPostId = new Map<string, DraftLifecycleEvent[]>();
  for (const evt of lifecycleLog) {
    if (!evt.postId) continue;
    const list = lifecycleByPostId.get(evt.postId) || [];
    list.push(evt);
    lifecycleByPostId.set(evt.postId, list);
  }

  const currentPostById = new Map<string, any>();
  for (const p of customPosts) {
    currentPostById.set(p.id, p);
  }

  const records: DraftReconciliationRecord[] = [];
  const handledPostIds = new Set<string>();

  const evalProcurement = (post: any): { isWarning: boolean; reason?: string } => {
    const res = detectProcurementOrVendorNotice({
      title: String(post?.title || ''),
      officialNotificationUrl: String(post?.officialNotificationUrl || post?.officialLink || post?.sourceUrl || ''),
      shortInfo: [post?.shortInfo, post?.summary, post?.sourceExcerpt].filter(Boolean).join(' '),
    });
    return {
      isWarning: res.isProcurement,
      reason: res.isProcurement ? res.reason : undefined,
    };
  };

  // 2. Reconcile all CURRENT customPosts
  let currentPendingDrafts = 0;
  let currentPublishedDynamicPosts = 0;
  let publishedFromDraftCount = 0;
  let currentArchivedPosts = 0;
  let currentMergedRecords = 0;
  let deletedOrRemovedCount = 0;
  let procurementDraftsFlagged = 0;

  for (const p of customPosts) {
    handledPostIds.add(p.id);
    const hist = historicalByPostId.get(p.id);
    const events = lifecycleByPostId.get(p.id) || [];
    const override = (postHealthOverrides as Record<string, PostHealthOverride>)[p.id];
    const pubStatus = String(p.publicationStatus || 'published').toLowerCase();

    const hasAmendments = Boolean(
      (Array.isArray(p?.verification?.amendmentUrls) && p.verification.amendmentUrls.length > 0) ||
        (Array.isArray(p?.verification?.amendmentPdfHashes) && p.verification.amendmentPdfHashes.length > 0)
    );
    const isMergedByOverrideOrEvent = Boolean(
      override?.duplicateOfId ||
        p.duplicateOfId ||
        events.some((e) => e.action === 'merged')
    );

    const publishEvt = events.find((e) => e.action === 'published');
    const archiveEvt = events.find((e) => e.action === 'archived');
    const mergeEvt = events.find((e) => e.action === 'merged');

    const wasEverDraft = Boolean(
      pubStatus === 'draft' ||
        hist?.wasEverDraft ||
        events.some((e) => e.previousStatus === 'draft') ||
        Boolean(p.autoSynced)
    );

    let reconciliationStatus: DraftReconciliationStatus;
    let sourceNote = '';

    if (isMergedByOverrideOrEvent) {
      reconciliationStatus = 'merged';
      currentMergedRecords++;
      const mergeTarget = override?.duplicateOfId || p.duplicateOfId;
      sourceNote = mergeTarget
        ? `Merged/redirected to canonical target ${mergeTarget}.`
        : mergeEvt?.notes || 'Merged with another notice record.';
    } else if (pubStatus === 'draft') {
      reconciliationStatus = 'pending';
      currentPendingDrafts++;
      sourceNote = p.autoSynced
        ? 'Active pending draft created by Auto-Sync.'
        : 'Active pending draft in customPosts.';
    } else if (pubStatus === 'archived' || (override?.robotsNoindex === true && p.status === 'Expired')) {
      reconciliationStatus = 'archived';
      currentArchivedPosts++;
      sourceNote = archiveEvt?.notes || 'Marked archived in dynamic posts.';
    } else {
      reconciliationStatus = 'published';
      currentPublishedDynamicPosts++;
      if (hist?.wasEverDraft || events.some((e) => e.previousStatus === 'draft' && e.action === 'published')) {
        publishedFromDraftCount++;
        sourceNote = publishEvt
          ? `Transitioned from draft to published${publishEvt.actor ? ` by ${publishEvt.actor}` : ''}.`
          : 'Previously observed as a draft in historical backup; now published.';
      } else {
        sourceNote = hasAmendments
          ? 'Published dynamic post (includes merged amendment update).'
          : 'Published dynamic post.';
      }
    }

    const proc = evalProcurement(p);
    if (proc.isWarning && reconciliationStatus === 'pending') {
      procurementDraftsFlagged++;
    }

    records.push({
      recordId: `post:${p.id}`,
      postId: p.id,
      recordSource: 'custom_post',
      title: String(p.title || p.id),
      org: p.org || p.department || p.institution || undefined,
      category: p.category || undefined,
      officialUrl: p.officialNotificationUrl || p.officialLink || undefined,
      reconciliationStatus,
      wasEverDraft,
      hasMergedAmendments: hasAmendments,
      autoSynced: Boolean(p.autoSynced),
      createdAt: p.autoSyncedAt || hist?.firstSeenAt || p.postDate || undefined,
      updatedAt: p.updatedAt || p.verification?.lastVerified || undefined,
      publishedAt:
        reconciliationStatus === 'published'
          ? p.publishedAt || publishEvt?.timestamp || p.pushNotifiedAt || p.updatedAt || undefined
          : undefined,
      archivedAt:
        reconciliationStatus === 'archived'
          ? archiveEvt?.timestamp || p.updatedAt || undefined
          : undefined,
      mergedAt:
        reconciliationStatus === 'merged' || hasAmendments
          ? mergeEvt?.timestamp || p.updatedAt || undefined
          : undefined,
      lastSeenBackup: hist?.lastSeenBackup,
      actor: publishEvt?.actor || archiveEvt?.actor || mergeEvt?.actor || undefined,
      sourceNote,
      isProcurementWarning: proc.isWarning,
      procurementReason: proc.reason,
    });
  }

  // 3. Reconcile historical posts seen in backups (or lifecycleLog) that are NO LONGER in customPosts -> 'deleted'
  for (const [postId, hist] of historicalByPostId.entries()) {
    if (handledPostIds.has(postId)) continue;
    handledPostIds.add(postId);

    const events = lifecycleByPostId.get(postId) || [];
    const delEvt = events.find((e) => e.action === 'deleted');
    const mergeEvt = events.find((e) => e.action === 'merged');

    const nextBackup =
      hist.lastSeenIndex + 1 < validBackups.length ? validBackups[hist.lastSeenIndex + 1] : null;
    const disappearedBetween = `${hist.lastSeenAt} -> ${nextBackup ? nextBackup.snapshotAt : generatedAt}`;

    const proc = evalProcurement(hist.lastSnapshot);
    const status: DraftReconciliationStatus = mergeEvt ? 'merged' : 'deleted';
    if (status === 'merged') currentMergedRecords++;
    else deletedOrRemovedCount++;

    records.push({
      recordId: `backup:${postId}`,
      postId,
      recordSource: 'backup_snapshot',
      title: String(hist.lastSnapshot?.title || postId),
      org: hist.lastSnapshot?.org || hist.lastSnapshot?.department || hist.lastSnapshot?.institution || undefined,
      category: hist.lastSnapshot?.category || undefined,
      officialUrl: hist.lastSnapshot?.officialNotificationUrl || hist.lastSnapshot?.officialLink || undefined,
      reconciliationStatus: status,
      wasEverDraft: hist.wasEverDraft,
      hasMergedAmendments: false,
      autoSynced: Boolean(hist.lastSnapshot?.autoSynced),
      createdAt: hist.lastSnapshot?.autoSyncedAt || hist.firstSeenAt,
      updatedAt: hist.lastSnapshot?.updatedAt || undefined,
      mergedAt: mergeEvt?.timestamp,
      deletedDetectedAt: delEvt?.timestamp || (nextBackup ? nextBackup.snapshotAt : generatedAt),
      disappearedBetween,
      lastSeenBackup: hist.lastSeenBackup,
      actor: delEvt?.actor || mergeEvt?.actor || undefined,
      sourceNote: delEvt
        ? `Deleted${delEvt.actor ? ` by ${delEvt.actor}` : ''} (${delEvt.notes || 'recorded in lifecycle log'}).`
        : `Present as "${hist.lastStatus}" in backup ${hist.lastSeenBackup}; absent in current db.json.`,
      isProcurementWarning: proc.isWarning,
      procurementReason: proc.reason,
    });
  }

  // 4. Reconcile lifecycleLog tombstones for posts not seen in backups or current customPosts
  for (const [postId, events] of lifecycleByPostId.entries()) {
    if (handledPostIds.has(postId)) continue;
    handledPostIds.add(postId);
    const latest = events[0];
    if (!latest) continue;

    const status: DraftReconciliationStatus =
      latest.action === 'merged'
        ? 'merged'
        : latest.action === 'archived'
        ? 'archived'
        : latest.action === 'published'
        ? 'published'
        : 'deleted';
    if (status === 'deleted') deletedOrRemovedCount++;
    else if (status === 'merged') currentMergedRecords++;
    else if (status === 'archived') currentArchivedPosts++;

    const proc = evalProcurement({ title: latest.title });

    records.push({
      recordId: `log:${latest.id}`,
      postId,
      recordSource: 'lifecycle_log',
      title: latest.title,
      org: latest.org,
      category: latest.category,
      reconciliationStatus: status,
      wasEverDraft: latest.previousStatus === 'draft',
      hasMergedAmendments: status === 'merged',
      autoSynced: Boolean(latest.notes && /auto-sync/i.test(latest.notes)),
      deletedDetectedAt: status === 'deleted' ? latest.timestamp : undefined,
      mergedAt: status === 'merged' ? latest.timestamp : undefined,
      archivedAt: status === 'archived' ? latest.timestamp : undefined,
      publishedAt: status === 'published' ? latest.timestamp : undefined,
      actor: latest.actor,
      sourceNote: latest.notes || `Lifecycle event: ${latest.action} (${latest.previousStatus || 'unknown'} -> ${latest.newStatus || status}).`,
      isProcurementWarning: proc.isWarning,
      procurementReason: proc.reason,
    });
  }

  // 5. Reconcile reviewQueue entries (especially update_proposals and dismissed/approved queue records)
  let pendingReviewQueueNewDrafts = 0;
  let pendingReviewQueueUpdates = 0;
  let approvedReviewQueueItems = 0;
  let dismissedReviewQueueItems = 0;

  for (const rq of reviewQueue) {
    const isUpdateProposal = rq.kind === 'update_proposal';
    if (rq.status === 'pending') {
      if (isUpdateProposal) pendingReviewQueueUpdates++;
      else pendingReviewQueueNewDrafts++;
    } else if (rq.status === 'approved') {
      approvedReviewQueueItems++;
    } else if (rq.status === 'dismissed') {
      dismissedReviewQueueItems++;
    }

    // Add reviewQueue items that represent separate update_proposals OR dismissed/orphaned drafts not already represented as a customPost
    const linkedExists = Boolean(rq.postId && currentPostById.has(rq.postId));
    if (isUpdateProposal || !linkedExists || rq.status === 'dismissed') {
      let rqStatus: DraftReconciliationStatus = 'pending';
      let note = '';
      if (rq.status === 'approved') {
        rqStatus = isUpdateProposal ? 'merged' : 'published';
        if (rqStatus === 'merged') currentMergedRecords++;
        note = isUpdateProposal
          ? `Approved amendment/update proposal merged into ${rq.postId || 'existing post'}.`
          : `Approved review queue draft (${rq.reviewedBy || 'admin'}).`;
      } else if (rq.status === 'dismissed') {
        rqStatus = 'deleted';
        deletedOrRemovedCount++;
        note = `Dismissed from review queue${rq.reviewedBy ? ` by ${rq.reviewedBy}` : ''}${rq.reviewerNotes ? `: ${rq.reviewerNotes}` : ''}.`;
      } else {
        rqStatus = 'pending';
        note = isUpdateProposal
          ? `Pending amendment/update proposal for ${rq.postId || 'existing post'}.`
          : 'Pending review queue draft (not yet materialized as a customPost).';
      }

      const proc = evalProcurement(rq);
      records.push({
        recordId: `rq:${rq.id}`,
        postId: rq.postId || rq.id,
        recordSource: 'review_queue',
        title: String(rq.title || rq.id),
        org: rq.sourceId || undefined,
        category: rq.category || undefined,
        officialUrl: rq.officialNotificationUrl || rq.sourceUrl || undefined,
        reconciliationStatus: rqStatus,
        wasEverDraft: true,
        hasMergedAmendments: isUpdateProposal,
        autoSynced: true,
        createdAt: rq.detectedAt || undefined,
        updatedAt: rq.reviewedAt || rq.detectedAt || undefined,
        publishedAt: rqStatus === 'published' ? rq.reviewedAt : undefined,
        mergedAt: rqStatus === 'merged' ? rq.reviewedAt : undefined,
        deletedDetectedAt: rqStatus === 'deleted' ? rq.reviewedAt : undefined,
        actor: rq.reviewedBy,
        sourceNote: note,
        isProcurementWarning: proc.isWarning,
        procurementReason: proc.reason,
      });
    }
  }

  // 6. Compute peak historical draft count across backupTimeline + current
  let peakHistoricalDrafts = currentPendingDrafts;
  let peakHistoricalBackupAt: string | null = null;
  let peakHistoricalBackupFile: string | null = null;

  for (const pt of backupTimeline) {
    if (pt.draftCount > peakHistoricalDrafts) {
      peakHistoricalDrafts = pt.draftCount;
      peakHistoricalBackupAt = pt.snapshotAt;
      peakHistoricalBackupFile = pt.fileName;
    }
  }
  // Also check if any autoSyncRun recorded a higher draft count in its history
  for (const run of autoSyncRuns) {
    const rDrafts = Number(run?.actualDraftsSavedCount || run?.draftsCount || 0);
    if (rDrafts > peakHistoricalDrafts && !peakHistoricalBackupFile) {
      peakHistoricalDrafts = rDrafts;
      peakHistoricalBackupAt = run.completedAt || run.startedAt || null;
    }
  }

  const deltaFromPeak = currentPendingDrafts - peakHistoricalDrafts;

  // 7. Synthesize human-readable forensic causes explaining any draft count drop
  const possibleCauses: string[] = [];

  if (deltaFromPeak < 0) {
    possibleCauses.push(
      `Pending drafts decreased by ${Math.abs(deltaFromPeak)} from historical peak (${peakHistoricalDrafts}${peakHistoricalBackupFile ? ` in ${peakHistoricalBackupFile}` : ''}) to ${currentPendingDrafts} currently in db.json.`
    );
  } else {
    possibleCauses.push(
      `Current pending drafts in db.json: ${currentPendingDrafts} (peak observed across ${backupTimeline.length} backup snapshot${backupTimeline.length === 1 ? '' : 's'}: ${peakHistoricalDrafts}).`
    );
  }

  if (publishedFromDraftCount > 0) {
    possibleCauses.push(
      `${publishedFromDraftCount} record${publishedFromDraftCount === 1 ? '' : 's'} previously observed as drafts are now marked "published" in customPosts.`
    );
  }
  if (deletedOrRemovedCount > 0) {
    possibleCauses.push(
      `${deletedOrRemovedCount} historical or queued record${deletedOrRemovedCount === 1 ? '' : 's'} were deleted or dismissed (absent from active drafts).`
    );
  }
  if (currentArchivedPosts > 0) {
    possibleCauses.push(
      `${currentArchivedPosts} dynamic post${currentArchivedPosts === 1 ? '' : 's'} are currently marked "archived".`
    );
  }
  if (currentMergedRecords > 0) {
    possibleCauses.push(
      `${currentMergedRecords} record${currentMergedRecords === 1 ? '' : 's'} represent merged amendments or canonical redirects.`
    );
  }
  if (pendingReviewQueueUpdates > 0 || dismissedReviewQueueItems > 0) {
    possibleCauses.push(
      `Review queue currently holds ${pendingReviewQueueNewDrafts} pending new draft(s), ${pendingReviewQueueUpdates} pending update proposal(s), ${approvedReviewQueueItems} approved, and ${dismissedReviewQueueItems} dismissed item(s) — counted separately from customPosts drafts.`
    );
  }
  if (backupTimeline.length === 0) {
    possibleCauses.push(
      'No pre-mutation JSON backup snapshots were found in auto-backups; prior transitions before lifecycle logging began can only be reconstructed from current records and future lifecycle events.'
    );
  }
  if (storage.isEphemeralPath) {
    possibleCauses.push(
      `Warning: Database path (${storage.displayDbPath}) is inside an ephemeral deployment directory; redeployments can revert drafts if CSC_DATA_DIR is not pointed to persistent storage.`
    );
  }
  if (procurementDraftsFlagged > 0) {
    possibleCauses.push(
      `${procurementDraftsFlagged} active draft${procurementDraftsFlagged === 1 ? '' : 's'} matched procurement/tender exclusion rules and are flagged read-only for manual dismissal.`
    );
  }

  // Sort records: pending first, then deleted, published, merged, archived; newest first within group
  const statusOrder: Record<DraftReconciliationStatus, number> = {
    pending: 0,
    deleted: 1,
    published: 2,
    merged: 3,
    archived: 4,
  };
  records.sort((a, b) => {
    const diff = statusOrder[a.reconciliationStatus] - statusOrder[b.reconciliationStatus];
    if (diff !== 0) return diff;
    const tA = Date.parse(a.updatedAt || a.createdAt || a.deletedDetectedAt || '') || 0;
    const tB = Date.parse(b.updatedAt || b.createdAt || b.deletedDetectedAt || '') || 0;
    return tB - tA;
  });

  return {
    generatedAt,
    readOnly: true,
    mutationPerformed: false,
    storageDiagnostics: {
      storageHealth: storage.storageHealth,
      displayDbPath: storage.displayDbPath,
      migrationStatus: storage.migrationStatus,
      backupCount: storage.backupCount,
      backupsScanned: backupTimeline.length,
    },
    summary: {
      currentPendingDrafts,
      currentPublishedDynamicPosts,
      publishedFromDraftCount,
      currentArchivedPosts,
      currentMergedRecords,
      deletedOrRemovedCount,
      pendingReviewQueueNewDrafts,
      pendingReviewQueueUpdates,
      approvedReviewQueueItems,
      dismissedReviewQueueItems,
      peakHistoricalDrafts,
      peakHistoricalBackupAt,
      peakHistoricalBackupFile,
      deltaFromPeak,
      procurementDraftsFlagged,
      lifecycleEventsRecorded: lifecycleLog.length,
    },
    possibleCauses,
    backupTimeline,
    recentLifecycleEvents: lifecycleLog.slice(0, 100),
    records,
  };
}

/**
 * Neutralizes spreadsheet formula injection (CSV injection) and applies RFC-4180 escaping.
 */
function escapeSafeCsvCell(value: unknown): string {
  let str = value === null || value === undefined ? '' : String(value);
  str = str.replace(/\r\n/g, ' ').replace(/[\r\n]/g, ' ');
  if (/^[\t ]*[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatDraftReconciliationCsv(report: DraftReconciliationReport): string {
  const headers = [
    'recordId',
    'postId',
    'recordSource',
    'reconciliationStatus',
    'title',
    'org',
    'category',
    'wasEverDraft',
    'hasMergedAmendments',
    'autoSynced',
    'createdAt',
    'updatedAt',
    'publishedAt',
    'archivedAt',
    'mergedAt',
    'deletedDetectedAt',
    'disappearedBetween',
    'lastSeenBackup',
    'actor',
    'isProcurementWarning',
    'procurementReason',
    'officialUrl',
    'sourceNote',
  ];

  const lines: string[] = [headers.join(',')];
  for (const r of report.records) {
    lines.push(
      [
        r.recordId,
        r.postId,
        r.recordSource,
        r.reconciliationStatus,
        r.title,
        r.org || '',
        r.category || '',
        r.wasEverDraft ? 'true' : 'false',
        r.hasMergedAmendments ? 'true' : 'false',
        r.autoSynced ? 'true' : 'false',
        r.createdAt || '',
        r.updatedAt || '',
        r.publishedAt || '',
        r.archivedAt || '',
        r.mergedAt || '',
        r.deletedDetectedAt || '',
        r.disappearedBetween || '',
        r.lastSeenBackup || '',
        r.actor || '',
        r.isProcurementWarning ? 'true' : 'false',
        r.procurementReason || '',
        r.officialUrl || '',
        r.sourceNote || '',
      ]
        .map(escapeSafeCsvCell)
        .join(',')
    );
  }
  return lines.join('\n') + '\n';
}

