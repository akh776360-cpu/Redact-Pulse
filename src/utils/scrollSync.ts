import { mapScrollPosition, scrollPercent } from './diffGeometry'

export type PaneSide = 'left' | 'right'

interface ScrollPos {
  top: number
  left: number
}

/** The subset of HTMLElement the controller needs (lets tests use lightweight fakes). */
export interface ScrollablePane {
  scrollTop: number
  scrollLeft: number
  scrollHeight: number
  clientHeight: number
  scrollWidth: number
  clientWidth: number
}

export interface ScrollSyncOptions {
  getPane: (side: PaneSide) => ScrollablePane | null
  isEnabled: () => boolean
  /** Called with a 0–100 percentage whenever a pane's scroll position (or content) changes. */
  onProgress?: (side: PaneSide, percent: number) => void
}

export interface ScrollSync {
  /** Wire to each pane's `scroll` event. */
  onScroll: (side: PaneSide) => void
  /** Wire to wheel / pointerdown / touchstart / keydown: the next scroll event is the user's. */
  onUserIntent: (side: PaneSide) => void
  /** Mirror `side` onto the opposite pane right now (used when Sync Scroll is switched on). */
  alignFrom: (side: PaneSide) => void
  /** Programmatically scroll a pane. The resulting event is ignored, so it is never mirrored. */
  scrollPaneTo: (side: PaneSide, top: number) => void
  /** Re-report progress for both panes (after content changes). */
  refresh: () => void
}

const opposite = (side: PaneSide): PaneSide => (side === 'left' ? 'right' : 'left')

/**
 * Proportional two-pane scroll sync.
 *
 * The classic bug in these widgets is an echo loop: mirroring A→B makes B fire its own scroll
 * event, which mirrors B→A with slightly different rounding, fighting the user's wheel and
 * stopping short of the ends. Here every programmatic write records the position the browser
 * actually settled on; the scroll event that follows is recognised as an echo and dropped.
 * Endpoints snap exactly (0% → 0, 100% → max).
 */
export function createScrollSync(options: ScrollSyncOptions): ScrollSync {
  const expected: Record<PaneSide, ScrollPos | null> = { left: null, right: null }

  const report = (side: PaneSide) => {
    const el = options.getPane(side)
    if (!el) return
    options.onProgress?.(side, scrollPercent(el.scrollTop, el.scrollHeight - el.clientHeight))
  }

  /** Writes a position; returns what the browser settled on, or null if nothing moved. */
  const write = (el: ScrollablePane, top: number, left: number): ScrollPos | null => {
    const prevTop = el.scrollTop
    const prevLeft = el.scrollLeft
    el.scrollTop = top
    el.scrollLeft = left
    const moved = Math.abs(el.scrollTop - prevTop) > 0.5 || Math.abs(el.scrollLeft - prevLeft) > 0.5
    return moved ? { top: el.scrollTop, left: el.scrollLeft } : null
  }

  const mirror = (from: PaneSide) => {
    const src = options.getPane(from)
    const to = opposite(from)
    const dst = options.getPane(to)
    if (!src || !dst) return
    expected[to] = write(
      dst,
      mapScrollPosition(src.scrollTop, src.scrollHeight - src.clientHeight, dst.scrollHeight - dst.clientHeight),
      mapScrollPosition(src.scrollLeft, src.scrollWidth - src.clientWidth, dst.scrollWidth - dst.clientWidth)
    )
    report(to)
  }

  return {
    onScroll(side) {
      const el = options.getPane(side)
      if (!el) return
      report(side)

      const pending = expected[side]
      if (pending) {
        expected[side] = null
        if (Math.abs(el.scrollTop - pending.top) <= 1 && Math.abs(el.scrollLeft - pending.left) <= 1) {
          return // echo of our own write
        }
      }
      if (options.isEnabled()) mirror(side)
    },

    onUserIntent(side) {
      expected[side] = null
    },

    alignFrom(side) {
      mirror(side)
    },

    scrollPaneTo(side, top) {
      const el = options.getPane(side)
      if (!el) return
      expected[side] = write(el, Math.max(0, top), el.scrollLeft)
      report(side)
    },

    refresh() {
      report('left')
      report('right')
    },
  }
}
