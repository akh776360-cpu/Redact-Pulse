import type { PiiMatch } from './piiEngine'

export interface OutputSpan {
  start: number
  end: number
}

/**
 * Maps every match id to its half-open [start, end) range inside the *sanitized* text.
 * Matches must be ordered by `start` and non-overlapping (as returned by analyzeAndRedactPii).
 */
export function computeOutputSpans(matches: PiiMatch[]): Map<string, OutputSpan> {
  const spans = new Map<string, OutputSpan>()
  let shift = 0
  for (const m of matches) {
    const start = m.start + shift
    const end = start + m.replacement.length
    spans.set(m.id, { start, end })
    shift += m.replacement.length - (m.end - m.start)
  }
  return spans
}

/**
 * Proportionally maps a scroll offset from a source pane to a destination pane.
 * Endpoints snap exactly (0% -> 0, 100% -> dstMax) so sub-pixel rounding can never
 * leave the destination a few pixels short of the top or bottom.
 */
export function mapScrollPosition(srcPos: number, srcMax: number, dstMax: number): number {
  if (srcMax <= 0 || dstMax <= 0) return 0
  if (srcPos <= 0.5) return 0
  if (srcPos >= srcMax - 0.5) return dstMax
  return (srcPos / srcMax) * dstMax
}

/** Scroll progress as an integer percentage, clamped to 0–100. */
export function scrollPercent(pos: number, max: number): number {
  if (max <= 0) return 0
  return Math.min(100, Math.max(0, Math.round((pos / max) * 100)))
}
