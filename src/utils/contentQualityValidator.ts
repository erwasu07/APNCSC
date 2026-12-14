export interface QualityValidationInput {
  id?: string;
  title?: string;
  shortInfo?: string;
  summary?: string;
  originalAnalysis?: string;
  eligibility?: string;
  lastDate?: string;
  postDate?: string;
  updatedAt?: string;
  officialNotificationUrl?: string;
  officialLink?: string;
  howToApply?: string | string[];
  selectionProcess?: string | string[];
  documentsRequired?: string[];
  notes?: string;
  sourceExcerpt?: string;
}

export interface QualityValidationOptions {
  minWordCount?: number;
  maxConsecutiveCopiedSentences?: number;
  requireUpdatedDate?: boolean;
  enforceWordCount?: boolean;
}

export interface QualityValidationResult {
  valid: boolean;
  wordCount: number;
  minWordCount: number;
  missingFields: string[];
  errors: string[];
  warnings: string[];
  copiedCheck: {
    hasExcessiveCopy: boolean;
    runLength: number;
    matchedSnippet?: string;
  };
}

export function countWords(text: string): number {
  const cleaned = String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

function normalizeSentenceForCompare(sentence: string): string {
  return String(sentence || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitIntoSentences(text: string): string[] {
  const clean = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return [];
  return clean
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => countWords(s) >= 4);
}

/**
 * Checks whether `candidateText` copies more than `maxConsecutive` consecutive
 * sentences verbatim (or near-verbatim) from `sourceText`.
 */
export function checkConsecutiveCopiedSentences(
  candidateText: string,
  sourceText?: string,
  maxConsecutive = 2
): { hasExcessiveCopy: boolean; runLength: number; matchedSnippet?: string } {
  const sourceNormalized = splitIntoSentences(sourceText || '').map(normalizeSentenceForCompare);
  const candidateSentences = splitIntoSentences(candidateText);
  if (sourceNormalized.length === 0 || candidateSentences.length === 0) {
    return { hasExcessiveCopy: false, runLength: 0 };
  }

  const candidateNormalized = candidateSentences.map(normalizeSentenceForCompare);
  let longestRun = 0;
  let matchedSnippet: string | undefined;

  for (let i = 0; i < candidateNormalized.length; i++) {
    for (let j = 0; j < sourceNormalized.length; j++) {
      let run = 0;
      while (
        i + run < candidateNormalized.length &&
        j + run < sourceNormalized.length &&
        candidateNormalized[i + run].length >= 24 &&
        candidateNormalized[i + run] === sourceNormalized[j + run]
      ) {
        run++;
      }
      if (run > longestRun) {
        longestRun = run;
        if (run > maxConsecutive) {
          matchedSnippet = candidateSentences.slice(i, i + run).join(' ').slice(0, 180);
        }
      }
    }
  }

  return {
    hasExcessiveCopy: longestRun > maxConsecutive,
    runLength: longestRun,
    matchedSnippet,
  };
}

export function isValidHttpUrl(rawUrl?: string): boolean {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function collectCombinedOriginalText(input: QualityValidationInput): string {
  const parts: string[] = [];
  if (input.title) parts.push(input.title);
  if (input.shortInfo) parts.push(input.shortInfo);
  if (input.summary) parts.push(input.summary);
  if (input.originalAnalysis) parts.push(input.originalAnalysis);
  if (input.eligibility) parts.push(input.eligibility);
  if (input.notes) parts.push(input.notes);
  if (Array.isArray(input.howToApply)) parts.push(input.howToApply.join(' '));
  else if (input.howToApply) parts.push(input.howToApply);
  if (Array.isArray(input.selectionProcess)) parts.push(input.selectionProcess.join(' '));
  else if (input.selectionProcess) parts.push(input.selectionProcess);
  if (Array.isArray(input.documentsRequired)) parts.push(input.documentsRequired.join(' '));
  return parts.join(' ').trim();
}

export function validatePostPublishQuality(
  input: QualityValidationInput,
  options: QualityValidationOptions = {}
): QualityValidationResult {
  const minWordCount = options.minWordCount ?? 400;
  const maxConsecutive = options.maxConsecutiveCopiedSentences ?? 2;
  const requireUpdatedDate = options.requireUpdatedDate ?? true;
  const enforceWordCount = options.enforceWordCount ?? true;

  const missingFields: string[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  const title = String(input.title || '').trim();
  if (!title || countWords(title) < 3) {
    missingFields.push('title');
    errors.push('A descriptive Notification Title (at least 3 words) is required.');
  }

  const officialUrl = String(input.officialNotificationUrl || input.officialLink || '').trim();
  if (!isValidHttpUrl(officialUrl)) {
    missingFields.push('officialSourceUrl');
    errors.push('A valid Official Source / Notification URL (https:// or http://) is mandatory.');
  }

  const hasDate = Boolean(
    String(input.updatedAt || input.postDate || '').trim()
  );
  if (requireUpdatedDate && !hasDate) {
    missingFields.push('lastUpdated');
    errors.push('Last updated or official notice date must be specified.');
  }

  const hasSummary = countWords(String(input.summary || input.shortInfo || input.originalAnalysis || '')) >= 15;
  if (!hasSummary) {
    missingFields.push('summary');
    errors.push('Original summary / explanation section must contain at least 15 meaningful words.');
  }

  const hasEligibility = Boolean(String(input.eligibility || '').trim()) &&
    !/^(refer|see|check)\s+official/i.test(String(input.eligibility || '').trim());
  if (!String(input.eligibility || '').trim()) {
    missingFields.push('eligibility');
    errors.push('Eligibility / target group details must be filled.');
  } else if (!hasEligibility) {
    warnings.push('Replace generic eligibility placeholder with exact qualification or learner group criteria.');
  }

  if (!String(input.lastDate || '').trim()) {
    missingFields.push('lastDate');
    errors.push('Closing / examination / reference date field must be populated (or marked "As per official notice").');
  }

  const combinedText = collectCombinedOriginalText(input);
  const wordCount = countWords(combinedText);

  if (enforceWordCount && wordCount < minWordCount) {
    errors.push(
      `Original explanation and guidance content is too thin (${wordCount} words). Minimum ${minWordCount} original words are required before publishing live.`
    );
  } else if (wordCount < minWordCount) {
    warnings.push(
      `Content currently has ${wordCount} words (recommended minimum: ${minWordCount} words before publishing live).`
    );
  }

  const copiedCheck = checkConsecutiveCopiedSentences(
    combinedText,
    input.sourceExcerpt,
    maxConsecutive
  );
  if (copiedCheck.hasExcessiveCopy) {
    errors.push(
      `Anti-copy check failed: ${copiedCheck.runLength} consecutive sentences match the raw official source excerpt (maximum ${maxConsecutive} allowed). Rewrite the explanation in original plain language.`
    );
  }

  return {
    valid: errors.length === 0,
    wordCount,
    minWordCount,
    missingFields,
    errors,
    warnings,
    copiedCheck,
  };
}

export interface AutomatedArticleQualityInput {
  title?: string;
  shortInfo?: string;
  summary?: string;
  eligibility?: string;
  postDate?: string;
  startDate?: string;
  lastDate?: string;
  officialLink?: string;
  officialNotificationUrl?: string;
  howToApply?: string[];
  documentsRequired?: string[];
  faq?: Array<{ question?: string; answer?: string }>;
  sourceExcerpt?: string;
  minAllowedPostDateDdMmYyyy?: string;
}

export interface AutomatedArticleQualityResult {
  passed: boolean;
  blockAutoPublish: boolean;
  errors: string[];
  warnings: string[];
  wordCount: number;
  repetitiveSentenceCount: number;
}

function parseDdMmYyyySafe(raw?: string): number | null {
  const s = String(raw || '').trim();
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (!m) return null;
  const d = Number(m[1]);
  const mo = Number(m[2]);
  const y = Number(m[3]);
  if (y < 2000 || y > 2035 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return dt.getTime();
}

const GENERIC_PLACEHOLDER_PATTERNS: RegExp[] = [
  /\[verify\]/i,
  /\btbd\b/i,
  /\blorem ipsum\b/i,
  /\bcoming soon\b/i,
  /\bask us\b/i,
  /\bcheck website for details\b/i,
  /\brefer official website for all details\b/i,
  /\bclick here to view\b/i,
];

/**
 * Automated Quality Gate for Daily Auto-Updater drafts.
 * Prevents incomplete articles, fabricated details, bad/inconsistent dates,
 * broken/unverified links, repetitive content, and generic descriptions from
 * ever auto-publishing—holding flagged items strictly in Draft-Only Mode.
 */
export function validateAutomatedArticleQuality(
  input: AutomatedArticleQualityInput
): AutomatedArticleQualityResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const title = String(input.title || '').trim();
  const shortInfo = String(input.shortInfo || '').trim();
  const summary = String(input.summary || '').trim();
  const primaryDesc = shortInfo || summary;

  if (!title || countWords(title) < 4 || title.length < 18) {
    errors.push('Title is too short or incomplete (minimum 4 words required).');
  }
  if (/^(notice|circular|notification|update|click here|download pdf|view|new)$/i.test(title)) {
    errors.push('Generic non-descriptive notice title detected.');
  }

  if (countWords(primaryDesc) < 15) {
    errors.push('Article overview/description is incomplete (under 15 meaningful words).');
  }
  for (const pat of GENERIC_PLACEHOLDER_PATTERNS) {
    if (pat.test(`${title} ${shortInfo} ${summary}`)) {
      errors.push(`Placeholder or generic filler detected (${pat.source}).`);
      break;
    }
  }

  const officialUrl = String(input.officialNotificationUrl || input.officialLink || '').trim();
  if (!isValidHttpUrl(officialUrl)) {
    errors.push('Official notification link is missing or malformed.');
  } else {
    try {
      const u = new URL(officialUrl);
      const host = u.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host.endsWith('.local') ||
        host === 'example.com' ||
        host === 'www.cscdost.com'
      ) {
        errors.push(`Invalid or non-official source host: ${host}`);
      }
    } catch {
      errors.push('Official URL failed strict URL parsing.');
    }
  }

  const postMs = parseDdMmYyyySafe(input.postDate);
  const startMs = parseDdMmYyyySafe(input.startDate);
  const lastMs = parseDdMmYyyySafe(input.lastDate);
  if (input.postDate && postMs === null) {
    warnings.push(`Unrecognized publication date format: "${input.postDate}".`);
  }
  if (postMs !== null && input.minAllowedPostDateDdMmYyyy) {
    const cutoffMs = parseDdMmYyyySafe(input.minAllowedPostDateDdMmYyyy);
    if (cutoffMs !== null && postMs < cutoffMs) {
      errors.push(`Publication date (${input.postDate}) precedes active cutoff (${input.minAllowedPostDateDdMmYyyy}).`);
    }
  }
  if (startMs !== null && lastMs !== null && lastMs < startMs) {
    errors.push(`Inconsistent dates: closing date (${input.lastDate}) is earlier than start date (${input.startDate}).`);
  }
  if (postMs !== null && lastMs !== null && lastMs < postMs - 365 * 86400_000) {
    errors.push(`Stale or inconsistent closing date (${input.lastDate}) relative to post date (${input.postDate}).`);
  }

  const combinedParts = [
    title,
    shortInfo,
    summary,
    String(input.eligibility || ''),
    ...(Array.isArray(input.howToApply) ? input.howToApply : []),
    ...(Array.isArray(input.documentsRequired) ? input.documentsRequired : []),
    ...(Array.isArray(input.faq) ? input.faq.map((f) => `${f.question || ''} ${f.answer || ''}`) : []),
  ].filter(Boolean);
  const combinedText = combinedParts.join('. ');
  const wordCount = countWords(combinedText);

  // Detect repetitive sentences across generated sections
  const sentences = splitIntoSentences(combinedText).map(normalizeSentenceForCompare).filter((s) => s.length >= 25);
  const seenSentences = new Set<string>();
  let repetitiveSentenceCount = 0;
  for (const s of sentences) {
    if (seenSentences.has(s)) repetitiveSentenceCount++;
    else seenSentences.add(s);
  }
  if (repetitiveSentenceCount >= 2 || (sentences.length >= 5 && repetitiveSentenceCount / sentences.length > 0.2)) {
    warnings.push(`Repetitive content detected (${repetitiveSentenceCount} repeated sentence(s)) — review before publishing.`);
  }

  if (input.sourceExcerpt) {
    const copyCheck = checkConsecutiveCopiedSentences(combinedText, input.sourceExcerpt, 2);
    if (copyCheck.hasExcessiveCopy) {
      warnings.push(`Copied text overlap (${copyCheck.runLength} consecutive sentences match raw PDF excerpt).`);
    }
  }

  if (wordCount < 120) {
    warnings.push(`Generated article body is concise (${wordCount} words) — verify official PDF and add details before publishing.`);
  }

  return {
    passed: errors.length === 0,
    blockAutoPublish: errors.length > 0 || warnings.length > 0,
    errors,
    warnings,
    wordCount,
    repetitiveSentenceCount,
  };
}

