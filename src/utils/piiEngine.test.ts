import { describe, expect, it } from 'vitest'
import { SAMPLE_NOISY_DATA } from '../data/sampleData'
import {
  DEFAULT_ENABLED_CATEGORIES,
  PseudonymDictionary,
  analyzeAndRedactPii,
  isValidIPv6,
  isValidLuhn,
  sanitizeCsvPreservingStructure,
} from './piiEngine'

describe('piiEngine', () => {
  it('validates Luhn checksum accurately and rejects non-Luhn 16-digit strings', () => {
    expect(isValidLuhn('4532015112830366')).toBe(true)
    expect(isValidLuhn('5425 2334 3010 9903')).toBe(true)
    expect(isValidLuhn('4111-1111-1111-1112')).toBe(false)
    expect(isValidLuhn('9999888877776666')).toBe(false)
    expect(isValidLuhn('0000000000000000')).toBe(false)
  })

  it('validates IPv6 without matching timestamps', () => {
    expect(isValidIPv6('2001:0db8:85a3:0000:0000:8a2e:0370:7334')).toBe(true)
    expect(isValidIPv6('fe80::1ff:fe23:4567:890a')).toBe(true)
    expect(isValidIPv6('10:34:15')).toBe(false)
  })

  it('detects all 6 PII categories and tracks non-Luhn 16-digit false positives', () => {
    const input = [
      'Email: aarav@example.com',
      'Phone: +91-9876543210 and 9811223344',
      'IP: 192.168.1.45 and fe80::1ff:fe23:4567:890a',
      'PAN: ABCDE1234F',
      'Aadhaar: 4567 8912 3456',
      'Valid Card: 4532-0151-1283-0366',
      'Fake Card: 4111-1111-1111-1112',
    ].join('\n')

    const dict = new PseudonymDictionary()
    const res = analyzeAndRedactPii(input, DEFAULT_ENABLED_CATEGORIES, 'FULL', dict)

    expect(res.countsByCategory.EMAIL).toBe(1)
    expect(res.countsByCategory.PHONE).toBe(2)
    expect(res.countsByCategory.IP_ADDRESS).toBe(2)
    expect(res.countsByCategory.INDIAN_PAN).toBe(1)
    expect(res.countsByCategory.INDIAN_AADHAAR).toBe(1)
    expect(res.countsByCategory.CREDIT_CARD).toBe(1)
    expect(res.falsePositivesFiltered).toBe(1)
    expect(res.sanitizedText).toContain('[REDACTED_EMAIL]')
    expect(res.sanitizedText).toContain('[REDACTED_CARD]')
    expect(res.sanitizedText).toContain('4111-1111-1111-1112')
  })

  it('detects 0-prefixed 11-digit and 91-prefixed Indian phones without false positives on 11-digit non-phone IDs', () => {
    const input = [
      'Landline-style mobile: 09876543210',
      'Spaced 0-prefix: 0 98765 43210',
      'Country code no plus: 91 81234-56789',
      'Non-phone 11-digit ID: 01234567890',
      'Another non-phone ID: 05123456789',
    ].join('\n')

    const dict = new PseudonymDictionary()
    const res = analyzeAndRedactPii(input, DEFAULT_ENABLED_CATEGORIES, 'FULL', dict)

    expect(res.countsByCategory.PHONE).toBe(3)
    expect(res.sanitizedText).toContain('01234567890')
    expect(res.sanitizedText).toContain('05123456789')
  })

  it('applies partial masking formats correctly', () => {
    const input =
      'Email: aarav@domain.com | PAN: ABCDE1234F | Card: 4532-0151-1283-0366 | Aadhaar: 4567 8912 3456 | Phone: +91-9876544321 | ZeroPhone: 09876543210'
    const dict = new PseudonymDictionary()
    const res = analyzeAndRedactPii(input, DEFAULT_ENABLED_CATEGORIES, 'PARTIAL', dict)

    expect(res.sanitizedText).toContain('a***@domain.com')
    expect(res.sanitizedText).toContain('ABXXX1234F')
    expect(res.sanitizedText).toContain('XXXX-XXXX-XXXX-0366')
    expect(res.sanitizedText).toContain('XXXX-XXXX-3456')
    expect(res.sanitizedText).toContain('+91-XXXXXX4321')
    expect(res.sanitizedText).toContain('0XXXXXX3210')
  })

  it('maintains deterministic pseudonymization across repeated values', () => {
    const input =
      'First: aarav@corp.in, Second: priya@corp.in, Repeat: AARAV@corp.in, PAN: ABCDE1234F, Repeat PAN: ABCDE1234F'
    const dict = new PseudonymDictionary()
    const res = analyzeAndRedactPii(input, DEFAULT_ENABLED_CATEGORIES, 'PSEUDONYM', dict)

    expect(res.sanitizedText).toBe(
      'First: EMAIL_01, Second: EMAIL_02, Repeat: EMAIL_01, PAN: PAN_01, Repeat PAN: PAN_01'
    )
    expect(res.pseudonymMappings).toHaveLength(3)
  })

  it('preserves CSV structure and quoting on export', () => {
    const csv = 'name,email,notes\n"Sharma, Aarav",aarav@corp.in,"PAN ABCDE1234F, verified"'
    const dict = new PseudonymDictionary()
    const sanitized = sanitizeCsvPreservingStructure(csv, DEFAULT_ENABLED_CATEGORIES, 'FULL', dict)

    expect(sanitized).toBe(
      'name,email,notes\n"Sharma, Aarav",[REDACTED_EMAIL],"PAN [REDACTED_PAN], verified"'
    )
  })

  it('detects 18 findings and filters 2 non-Luhn false positives in sample noisy data', () => {
    const dict = new PseudonymDictionary()
    const res = analyzeAndRedactPii(SAMPLE_NOISY_DATA, DEFAULT_ENABLED_CATEGORIES, 'FULL', dict)

    expect(res.totalFindings).toBe(18)
    expect(res.falsePositivesFiltered).toBe(2)
  })
})
