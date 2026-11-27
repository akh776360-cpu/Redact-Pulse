import { describe, expect, it } from 'vitest'
import { SAMPLE_NOISY_DATA } from '../data/sampleData'
import {
  DEFAULT_ENABLED_CATEGORIES,
  PseudonymDictionary,
  analyzeAndRedactPii,
  type RedactionMode,
} from './piiEngine'
import { computeOutputSpans, mapScrollPosition, scrollPercent } from './diffGeometry'
import { describeDetection } from './tokenInspector'

describe('diffGeometry', () => {
  it('computes exact sanitized spans for every strategy', () => {
    const modes: RedactionMode[] = ['FULL', 'PARTIAL', 'PSEUDONYM']
    for (const mode of modes) {
      const res = analyzeAndRedactPii(
        SAMPLE_NOISY_DATA,
        DEFAULT_ENABLED_CATEGORIES,
        mode,
        new PseudonymDictionary()
      )
      const spans = computeOutputSpans(res.matches)
      expect(spans.size).toBe(res.matches.length)
      for (const m of res.matches) {
        const span = spans.get(m.id)!
        expect(res.sanitizedText.slice(span.start, span.end)).toBe(m.replacement)
        expect(res.originalText.slice(m.start, m.end)).toBe(m.value)
      }
    }
  })

  it('maps scroll positions proportionally with exact 0% and 100% endpoints', () => {
    expect(mapScrollPosition(0, 1000, 400)).toBe(0)
    expect(mapScrollPosition(1000, 1000, 400)).toBe(400)
    expect(mapScrollPosition(999.6, 1000, 400)).toBe(400)
    expect(mapScrollPosition(500, 1000, 400)).toBe(200)
    expect(mapScrollPosition(250, 1000, 800)).toBe(200)
    expect(mapScrollPosition(300, 0, 400)).toBe(0)
    expect(mapScrollPosition(300, 1000, 0)).toBe(0)
  })

  it('reports clamped integer scroll percentages', () => {
    expect(scrollPercent(0, 500)).toBe(0)
    expect(scrollPercent(250, 500)).toBe(50)
    expect(scrollPercent(500, 500)).toBe(100)
    expect(scrollPercent(900, 500)).toBe(100)
    expect(scrollPercent(10, 0)).toBe(0)
  })
})

describe('tokenInspector', () => {
  it('reports Luhn / structure status for validated categories and pattern-only for the rest', () => {
    const res = analyzeAndRedactPii(
      SAMPLE_NOISY_DATA,
      DEFAULT_ENABLED_CATEGORIES,
      'FULL',
      new PseudonymDictionary()
    )
    const byCat = (c: string) => res.matches.filter((m) => m.category === c)

    for (const m of byCat('CREDIT_CARD')) {
      const d = describeDetection(m)
      expect(d.status).toBe('verified')
      expect(d.label).toContain('Luhn Mod-10')
    }
    for (const m of byCat('IP_ADDRESS')) {
      expect(describeDetection(m).status).toBe('verified')
    }
    for (const c of ['EMAIL', 'PHONE', 'INDIAN_PAN', 'INDIAN_AADHAAR']) {
      for (const m of byCat(c)) expect(describeDetection(m).status).toBe('pattern')
    }
  })
})
