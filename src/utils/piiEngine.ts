export type PiiCategory =
  | 'EMAIL'
  | 'PHONE'
  | 'IP_ADDRESS'
  | 'INDIAN_PAN'
  | 'INDIAN_AADHAAR'
  | 'CREDIT_CARD'

export type RedactionMode = 'FULL' | 'PARTIAL' | 'PSEUDONYM'

export interface CategoryMeta {
  id: PiiCategory
  label: string
  shortTag: string
  fullMaskTag: string
  pseudonymPrefix: string
  description: string
  badgeClass: string
  highlightClass: string
  dotClass: string
}

export const PII_CATEGORIES: Record<PiiCategory, CategoryMeta> = {
  EMAIL: {
    id: 'EMAIL',
    label: 'Email Address',
    shortTag: 'EMAIL',
    fullMaskTag: '[REDACTED_EMAIL]',
    pseudonymPrefix: 'EMAIL',
    description: 'RFC-style email identifiers',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    highlightClass: 'bg-sky-500/20 text-sky-200 border-b-2 border-sky-400',
    dotClass: 'bg-sky-400',
  },
  PHONE: {
    id: 'PHONE',
    label: 'Indian Phone',
    shortTag: 'PHONE',
    fullMaskTag: '[REDACTED_PHONE]',
    pseudonymPrefix: 'PHONE',
    description: '+91 & 10-digit mobile (6-9)',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    highlightClass: 'bg-amber-500/20 text-amber-200 border-b-2 border-amber-400',
    dotClass: 'bg-amber-400',
  },
  IP_ADDRESS: {
    id: 'IP_ADDRESS',
    label: 'IPv4 / IPv6',
    shortTag: 'IP',
    fullMaskTag: '[REDACTED_IP]',
    pseudonymPrefix: 'IP',
    description: 'Network host addresses',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    highlightClass: 'bg-violet-500/20 text-violet-200 border-b-2 border-violet-400',
    dotClass: 'bg-violet-400',
  },
  INDIAN_PAN: {
    id: 'INDIAN_PAN',
    label: 'Indian PAN',
    shortTag: 'PAN',
    fullMaskTag: '[REDACTED_PAN]',
    pseudonymPrefix: 'PAN',
    description: 'Permanent Account Number',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    highlightClass: 'bg-rose-500/20 text-rose-200 border-b-2 border-rose-400',
    dotClass: 'bg-rose-400',
  },
  INDIAN_AADHAAR: {
    id: 'INDIAN_AADHAAR',
    label: 'Indian Aadhaar',
    shortTag: 'AADHAAR',
    fullMaskTag: '[REDACTED_AADHAAR]',
    pseudonymPrefix: 'AADHAAR',
    description: '12-digit UIDAI number',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    highlightClass: 'bg-orange-500/20 text-orange-200 border-b-2 border-orange-400',
    dotClass: 'bg-orange-400',
  },
  CREDIT_CARD: {
    id: 'CREDIT_CARD',
    label: 'Credit Card',
    shortTag: 'CARD',
    fullMaskTag: '[REDACTED_CARD]',
    pseudonymPrefix: 'CARD',
    description: 'Luhn-validated 13–19 digit PAN',
    badgeClass: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
    highlightClass: 'bg-fuchsia-500/20 text-fuchsia-200 border-b-2 border-fuchsia-400',
    dotClass: 'bg-fuchsia-400',
  },
}

export const ALL_PII_CATEGORIES: PiiCategory[] = [
  'EMAIL',
  'PHONE',
  'IP_ADDRESS',
  'INDIAN_PAN',
  'INDIAN_AADHAAR',
  'CREDIT_CARD',
]

export type EnabledCategories = Record<PiiCategory, boolean>

export const DEFAULT_ENABLED_CATEGORIES: EnabledCategories = {
  EMAIL: true,
  PHONE: true,
  IP_ADDRESS: true,
  INDIAN_PAN: true,
  INDIAN_AADHAAR: true,
  CREDIT_CARD: true,
}

export interface PiiMatch {
  id: string
  category: PiiCategory
  value: string
  normalizedValue: string
  start: number
  end: number
  replacement: string
}

export interface RejectedCandidate {
  value: string
  digits: string
  reason: string
  start: number
  end: number
}

export interface PseudonymEntry {
  category: PiiCategory
  original: string
  token: string
  count: number
}

export interface PiiAnalysisResult {
  originalText: string
  sanitizedText: string
  matches: PiiMatch[]
  rejectedCandidates: RejectedCandidate[]
  falsePositivesFiltered: number
  totalFindings: number
  countsByCategory: Record<PiiCategory, number>
  pseudonymMappings: PseudonymEntry[]
  processingTimeMs: number
}

export interface DiffSegment {
  type: 'text' | 'match'
  text: string
  match?: PiiMatch
}

/**
 * Validates a numeric string using the Luhn (Mod 10) checksum algorithm.
 * Rejects non-digit or all-zero strings.
 */
export function isValidLuhn(rawDigits: string): boolean {
  const digits = rawDigits.replace(/[\s-]/g, '')
  if (!/^\d{13,19}$/.test(digits)) return false
  if (/^0+$/.test(digits)) return false

  let sum = 0
  let shouldDouble = false

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = digits.charCodeAt(i) - 48
    if (shouldDouble) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    shouldDouble = !shouldDouble
  }

  return sum % 10 === 0
}

/**
 * Validates an IPv6 address candidate (supports full and compressed `::` notation).
 */
export function isValidIPv6(candidate: string): boolean {
  if (!candidate.includes(':')) return false
  // Reject simple time-like strings such as 12:34:56
  if (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(candidate)) return false

  const parts = candidate.split('::')
  if (parts.length > 2) return false

  const hexGroup = /^[0-9a-fA-F]{1,4}$/
  if (parts.length === 2) {
    const left = parts[0] ? parts[0].split(':') : []
    const right = parts[1] ? parts[1].split(':') : []
    if (left.length + right.length >= 8) return false
    return [...left, ...right].every((g) => hexGroup.test(g))
  }

  const groups = candidate.split(':')
  return groups.length === 8 && groups.every((g) => hexGroup.test(g))
}

/**
 * In-memory deterministic pseudonym dictionary for a CipherScrub session.
 * Never persisted outside browser memory; cleared on "Clear & Wipe Memory".
 */
export class PseudonymDictionary {
  private map = new Map<string, string>()
  private counters: Record<PiiCategory, number> = {
    EMAIL: 0,
    PHONE: 0,
    IP_ADDRESS: 0,
    INDIAN_PAN: 0,
    INDIAN_AADHAAR: 0,
    CREDIT_CARD: 0,
  }

  getOrCreate(category: PiiCategory, normalizedValue: string): string {
    const key = `${category}::${normalizedValue}`
    const existing = this.map.get(key)
    if (existing) return existing

    this.counters[category] += 1
    const prefix = PII_CATEGORIES[category].pseudonymPrefix
    const index = String(this.counters[category]).padStart(2, '0')
    const token = `${prefix}_${index}`
    this.map.set(key, token)
    return token
  }

  clear(): void {
    this.map.clear()
    this.counters = {
      EMAIL: 0,
      PHONE: 0,
      IP_ADDRESS: 0,
      INDIAN_PAN: 0,
      INDIAN_AADHAAR: 0,
      CREDIT_CARD: 0,
    }
  }
}

function normalizeValue(category: PiiCategory, value: string): string {
  switch (category) {
    case 'EMAIL':
      return value.toLowerCase()
    case 'PHONE': {
      const digits = value.replace(/\D/g, '')
      return digits.length > 10 ? digits.slice(-10) : digits
    }
    case 'CREDIT_CARD':
    case 'INDIAN_AADHAAR':
      return value.replace(/[\s-]/g, '')
    case 'INDIAN_PAN':
      return value.toUpperCase()
    case 'IP_ADDRESS':
      return value.toLowerCase()
  }
}

export function formatPartialMask(category: PiiCategory, value: string): string {
  switch (category) {
    case 'EMAIL': {
      const atIdx = value.indexOf('@')
      if (atIdx <= 0) return '[REDACTED_EMAIL]'
      const firstChar = value.slice(0, 1)
      const domain = value.slice(atIdx)
      return `${firstChar}***${domain}`
    }
    case 'PHONE': {
      const digits = value.replace(/\D/g, '')
      const last4 = digits.slice(-4)
      const hasCountryCode =
        value.trim().startsWith('+91') || (digits.length === 12 && digits.startsWith('91'))
      if (hasCountryCode) return `+91-XXXXXX${last4}`
      if (digits.length === 11 && digits.startsWith('0')) return `0XXXXXX${last4}`
      return `XXXXXX${last4}`
    }
    case 'CREDIT_CARD': {
      const digits = value.replace(/[\s-]/g, '')
      const last4 = digits.slice(-4)
      if (digits.length === 16) {
        return `XXXX-XXXX-XXXX-${last4}`
      }
      const maskedPrefix = 'X'.repeat(Math.max(0, digits.length - 4))
      const groups = maskedPrefix.match(/.{1,4}/g) ?? []
      return [...groups, last4].join('-')
    }
    case 'INDIAN_AADHAAR': {
      const digits = value.replace(/[\s-]/g, '')
      const last4 = digits.slice(-4)
      return `XXXX-XXXX-${last4}`
    }
    case 'INDIAN_PAN': {
      // e.g. ABCDE1234F -> ABXXX1234F
      if (value.length !== 10) return '[REDACTED_PAN]'
      return `${value.slice(0, 2)}XXX${value.slice(5)}`
    }
    case 'IP_ADDRESS': {
      if (value.includes('.')) {
        const parts = value.split('.')
        if (parts.length === 4) {
          return `${parts[0]}.${parts[1]}.XXX.XXX`
        }
      }
      if (value.includes(':')) {
        const parts = value.split(':').filter(Boolean)
        const head = parts.slice(0, 2).join(':')
        return head ? `${head}::XXXX` : '::XXXX'
      }
      return '[REDACTED_IP]'
    }
  }
}

const CATEGORY_PRIORITY: Record<PiiCategory, number> = {
  EMAIL: 6,
  CREDIT_CARD: 5,
  INDIAN_AADHAAR: 4,
  INDIAN_PAN: 3,
  IP_ADDRESS: 2,
  PHONE: 1,
}

interface RawCandidate {
  category: PiiCategory
  value: string
  start: number
  end: number
}

const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g
const PAN_REGEX = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g
const AADHAAR_REGEX = /(?<![0-9A-Za-z-])[2-9]{1}[0-9]{3}[\s-]?[0-9]{4}[\s-]?[0-9]{4}(?![\s-]?\d|[A-Za-z])/g
const CARD_CANDIDATE_REGEX = /(?<!\d)\d(?:[\s-]?\d){12,18}(?!\d)/g
const PHONE_REGEX = /(?<![\d-])(?:(?:\+?91|0)[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?![\d-])/g
const IPV4_REGEX =
  /\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b/g
const IPV6_REGEX = /(?<![A-Fa-f0-9:])(?:[A-Fa-f0-9]{0,4}:){2,7}[A-Fa-f0-9]{0,4}(?![A-Fa-f0-9:])/g

/**
 * Runs 100% client-side PII detection, Luhn validation, and redaction on input text.
 */
export function analyzeAndRedactPii(
  text: string,
  enabledCategories: EnabledCategories,
  mode: RedactionMode,
  dictionary: PseudonymDictionary
): PiiAnalysisResult {
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now()

  const countsByCategory: Record<PiiCategory, number> = {
    EMAIL: 0,
    PHONE: 0,
    IP_ADDRESS: 0,
    INDIAN_PAN: 0,
    INDIAN_AADHAAR: 0,
    CREDIT_CARD: 0,
  }

  if (!text) {
    return {
      originalText: '',
      sanitizedText: '',
      matches: [],
      rejectedCandidates: [],
      falsePositivesFiltered: 0,
      totalFindings: 0,
      countsByCategory,
      pseudonymMappings: [],
      processingTimeMs: 0,
    }
  }

  const candidates: RawCandidate[] = []
  const rejectedCandidates: RejectedCandidate[] = []

  // 1. Emails
  if (enabledCategories.EMAIL) {
    EMAIL_REGEX.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = EMAIL_REGEX.exec(text)) !== null) {
      candidates.push({
        category: 'EMAIL',
        value: m[0],
        start: m.index,
        end: m.index + m[0].length,
      })
    }
  }

  // 2. Credit Cards + Luhn false-positive tracking
  if (enabledCategories.CREDIT_CARD) {
    CARD_CANDIDATE_REGEX.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = CARD_CANDIDATE_REGEX.exec(text)) !== null) {
      const raw = m[0]
      const digits = raw.replace(/[\s-]/g, '')
      if (digits.length >= 13 && digits.length <= 19) {
        if (isValidLuhn(digits)) {
          candidates.push({
            category: 'CREDIT_CARD',
            value: raw,
            start: m.index,
            end: m.index + raw.length,
          })
        } else if (digits.length === 16) {
          rejectedCandidates.push({
            value: raw,
            digits,
            reason: 'Failed Luhn Mod-10 checksum',
            start: m.index,
            end: m.index + raw.length,
          })
        }
      }
    }
  }

  // 3. Indian Aadhaar
  if (enabledCategories.INDIAN_AADHAAR) {
    AADHAAR_REGEX.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = AADHAAR_REGEX.exec(text)) !== null) {
      candidates.push({
        category: 'INDIAN_AADHAAR',
        value: m[0],
        start: m.index,
        end: m.index + m[0].length,
      })
    }
  }

  // 4. Indian PAN
  if (enabledCategories.INDIAN_PAN) {
    PAN_REGEX.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = PAN_REGEX.exec(text)) !== null) {
      candidates.push({
        category: 'INDIAN_PAN',
        value: m[0],
        start: m.index,
        end: m.index + m[0].length,
      })
    }
  }

  // 5. IPv4 & IPv6
  if (enabledCategories.IP_ADDRESS) {
    IPV4_REGEX.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = IPV4_REGEX.exec(text)) !== null) {
      candidates.push({
        category: 'IP_ADDRESS',
        value: m[0],
        start: m.index,
        end: m.index + m[0].length,
      })
    }

    IPV6_REGEX.lastIndex = 0
    while ((m = IPV6_REGEX.exec(text)) !== null) {
      if (isValidIPv6(m[0])) {
        candidates.push({
          category: 'IP_ADDRESS',
          value: m[0],
          start: m.index,
          end: m.index + m[0].length,
        })
      }
    }
  }

  // 6. Indian Phone Numbers
  if (enabledCategories.PHONE) {
    PHONE_REGEX.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = PHONE_REGEX.exec(text)) !== null) {
      candidates.push({
        category: 'PHONE',
        value: m[0],
        start: m.index,
        end: m.index + m[0].length,
      })
    }
  }

  // Resolve overlaps: earliest start, then highest priority, then longest span
  candidates.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start
    const prioDiff = CATEGORY_PRIORITY[b.category] - CATEGORY_PRIORITY[a.category]
    if (prioDiff !== 0) return prioDiff
    return b.end - b.start - (a.end - a.start)
  })

  const accepted: RawCandidate[] = []
  let lastEnd = 0
  for (const c of candidates) {
    if (c.start >= lastEnd) {
      accepted.push(c)
      lastEnd = c.end
    }
  }

  // Build replacements & pseudonym summary
  const pseudonymMap = new Map<string, PseudonymEntry>()
  const matches: PiiMatch[] = []
  let sanitizedParts: string[] = []
  let cursor = 0

  for (let i = 0; i < accepted.length; i++) {
    const item = accepted[i]
    const normalized = normalizeValue(item.category, item.value)

    let replacement: string
    if (mode === 'FULL') {
      replacement = PII_CATEGORIES[item.category].fullMaskTag
    } else if (mode === 'PARTIAL') {
      replacement = formatPartialMask(item.category, item.value)
    } else {
      replacement = dictionary.getOrCreate(item.category, normalized)
    }

    // Track pseudonym mapping even if we're computing it for this pass
    if (mode === 'PSEUDONYM') {
      const key = `${item.category}::${normalized}`
      const existing = pseudonymMap.get(key)
      if (existing) {
        existing.count += 1
      } else {
        pseudonymMap.set(key, {
          category: item.category,
          original: item.value,
          token: replacement,
          count: 1,
        })
      }
    }

    countsByCategory[item.category] += 1

    const match: PiiMatch = {
      id: `pii-${i}-${item.start}`,
      category: item.category,
      value: item.value,
      normalizedValue: normalized,
      start: item.start,
      end: item.end,
      replacement,
    }
    matches.push(match)

    sanitizedParts.push(text.slice(cursor, item.start))
    sanitizedParts.push(replacement)
    cursor = item.end
  }

  sanitizedParts.push(text.slice(cursor))
  const sanitizedText = sanitizedParts.join('')

  const endTime = typeof performance !== 'undefined' ? performance.now() : Date.now()

  return {
    originalText: text,
    sanitizedText,
    matches,
    rejectedCandidates,
    falsePositivesFiltered: rejectedCandidates.length,
    totalFindings: matches.length,
    countsByCategory,
    pseudonymMappings: Array.from(pseudonymMap.values()),
    processingTimeMs: Math.max(0.1, Number((endTime - startTime).toFixed(2))),
  }
}

/**
 * Splits original and sanitized text into aligned diff segments for side-by-side rendering.
 */
export function buildDiffSegments(result: PiiAnalysisResult): {
  originalSegments: DiffSegment[]
  sanitizedSegments: DiffSegment[]
} {
  const { originalText, matches } = result
  const originalSegments: DiffSegment[] = []
  const sanitizedSegments: DiffSegment[] = []

  let cursor = 0
  for (const m of matches) {
    if (m.start > cursor) {
      const plain = originalText.slice(cursor, m.start)
      originalSegments.push({ type: 'text', text: plain })
      sanitizedSegments.push({ type: 'text', text: plain })
    }
    originalSegments.push({ type: 'match', text: m.value, match: m })
    sanitizedSegments.push({ type: 'match', text: m.replacement, match: m })
    cursor = m.end
  }

  if (cursor < originalText.length) {
    const tail = originalText.slice(cursor)
    originalSegments.push({ type: 'text', text: tail })
    sanitizedSegments.push({ type: 'text', text: tail })
  }

  return { originalSegments, sanitizedSegments }
}

/**
 * Validates and preserves RFC-4180 CSV quoting when exporting sanitized CSV content.
 */
export function sanitizeCsvPreservingStructure(
  csvText: string,
  enabledCategories: EnabledCategories,
  mode: RedactionMode,
  dictionary: PseudonymDictionary
): string {
  const rows: string[][] = []
  let currentRow: string[] = []
  let currentCell = ''
  let inQuotes = false

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i]
    const next = csvText[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        currentCell += ch
      }
    } else {
      if (ch === '"') {
        inQuotes = true
      } else if (ch === ',') {
        currentRow.push(currentCell)
        currentCell = ''
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentCell)
        rows.push(currentRow)
        currentRow = []
        currentCell = ''
        i++
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentCell)
        rows.push(currentRow)
        currentRow = []
        currentCell = ''
      } else {
        currentCell += ch
      }
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell)
    rows.push(currentRow)
  }

  return rows
    .map((row) =>
      row
        .map((cell) => {
          const redacted = analyzeAndRedactPii(cell, enabledCategories, mode, dictionary).sanitizedText
          if (/[",\n\r]/.test(redacted)) {
            return `"${redacted.replace(/"/g, '""')}"`
          }
          return redacted
        })
        .join(',')
    )
    .join('\n')
}
