import { isValidIPv6, isValidLuhn, type PiiCategory, type PiiMatch } from './piiEngine'

/** Short, human-readable description of the rule that produced each detection. */
export const RULE_NOTES: Record<PiiCategory, string> = {
  EMAIL: 'RFC-style email pattern',
  PHONE: '+91 / 91 / 0-prefix / 10-digit Indian mobile',
  IP_ADDRESS: 'IPv4 octet or validated IPv6 host',
  INDIAN_PAN: '10-char [A-Z]{5}[0-9]{4}[A-Z]',
  INDIAN_AADHAAR: '12-digit UIDAI pattern',
  CREDIT_CARD: 'Passed Luhn Mod-10 checksum',
}

export interface DetectionCheck {
  /** Name of the validation step applied after the regex matched. */
  label: string
  /** `verified` = an extra validator ran and passed; `pattern` = regex shape only. */
  status: 'verified' | 'pattern'
  /** One-sentence explanation of what the check means for the person reading it. */
  explanation: string
}

function isValidIPv4(value: string): boolean {
  const parts = value.split('.')
  return parts.length === 4 && parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255)
}

/** Describes the validator behind a match so the inspector can show Luhn / structure status. */
export function describeDetection(match: PiiMatch): DetectionCheck {
  switch (match.category) {
    case 'CREDIT_CARD':
      return isValidLuhn(match.value)
        ? {
            label: 'Luhn Mod-10 ✓ valid',
            status: 'verified',
            explanation:
              'Checksum is valid, so this is treated as a real card number. 16-digit look-alikes that fail are left untouched.',
          }
        : {
            label: 'Luhn Mod-10 ✗ invalid',
            status: 'pattern',
            explanation: 'Checksum failed — this should not have been redacted as a card.',
          }
    case 'IP_ADDRESS':
      if (match.value.includes(':')) {
        return {
          label: isValidIPv6(match.value) ? 'IPv6 structure ✓ valid' : 'IPv6 structure ✗ invalid',
          status: isValidIPv6(match.value) ? 'verified' : 'pattern',
          explanation: 'Group count and hex digits validated, so clock times like 10:34:15 are ignored.',
        }
      }
      return {
        label: isValidIPv4(match.value) ? 'IPv4 octets 0–255 ✓' : 'IPv4 octets ✗',
        status: isValidIPv4(match.value) ? 'verified' : 'pattern',
        explanation: 'Every octet is within 0–255.',
      }
    case 'INDIAN_AADHAAR':
      return {
        label: 'Pattern only (no Verhoeff check)',
        status: 'pattern',
        explanation: '12 digits, first digit 2–9. Matches the UIDAI shape; the checksum is not verified.',
      }
    case 'INDIAN_PAN':
      return {
        label: 'Pattern only',
        status: 'pattern',
        explanation: 'Matches the 5 letters + 4 digits + 1 letter PAN layout.',
      }
    case 'PHONE':
      return {
        label: 'Pattern only',
        status: 'pattern',
        explanation: 'Indian mobile layout starting 6–9. 11-digit IDs without a leading 0 are not matched.',
      }
    case 'EMAIL':
      return {
        label: 'Pattern only',
        status: 'pattern',
        explanation: 'local-part@domain.tld with a 2+ letter TLD.',
      }
  }
}
