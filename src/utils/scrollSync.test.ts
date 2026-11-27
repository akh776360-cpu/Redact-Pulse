import { describe, expect, it } from 'vitest'
import { createScrollSync, type PaneSide, type ScrollablePane } from './scrollSync'

/** A fake pane that clamps scroll positions like a real scroll container. */
function fakePane(contentHeight: number, viewHeight = 340): ScrollablePane {
  let top = 0
  let left = 0
  const maxTop = Math.max(0, contentHeight - viewHeight)
  return {
    get scrollTop() {
      return top
    },
    set scrollTop(v: number) {
      top = Math.min(maxTop, Math.max(0, v))
    },
    get scrollLeft() {
      return left
    },
    set scrollLeft(_v: number) {
      left = 0
    },
    scrollHeight: contentHeight,
    clientHeight: viewHeight,
    scrollWidth: 600,
    clientWidth: 600,
  }
}

function setup(leftHeight = 2000, rightHeight = 1300) {
  const panes: Record<PaneSide, ScrollablePane> = { left: fakePane(leftHeight), right: fakePane(rightHeight) }
  const state = { enabled: true, progress: { left: -1, right: -1 } }
  const sync = createScrollSync({
    getPane: (s) => panes[s],
    isEnabled: () => state.enabled,
    onProgress: (s, p) => {
      state.progress[s] = p
    },
  })
  return { panes, state, sync }
}

describe('scrollSync', () => {
  it('maps top (0%) and bottom (100%) exactly between panes of different heights', () => {
    const { panes, sync } = setup()
    panes.left.scrollTop = 1660 // bottom of left (2000 - 340)
    sync.onScroll('left')
    expect(panes.right.scrollTop).toBe(960) // bottom of right (1300 - 340)

    panes.left.scrollTop = 0
    sync.onScroll('left') // right pane's echo not delivered yet; this is a fresh user scroll
    expect(panes.right.scrollTop).toBe(0)
  })

  it('maps the midpoint proportionally and reports progress', () => {
    const { panes, state, sync } = setup()
    panes.left.scrollTop = 830 // 50%
    sync.onScroll('left')
    expect(panes.right.scrollTop).toBe(480)
    expect(state.progress.left).toBe(50)
    expect(state.progress.right).toBe(50)
  })

  it('ignores the echo scroll event caused by its own write (no feedback loop)', () => {
    const { panes, sync } = setup()
    panes.left.scrollTop = 1000
    sync.onScroll('left')
    const mirrored = panes.right.scrollTop
    // Browser now fires a scroll event on the right pane because we moved it:
    const leftBefore = panes.left.scrollTop
    sync.onScroll('right')
    expect(panes.left.scrollTop).toBe(leftBefore) // not dragged back
    expect(panes.right.scrollTop).toBe(mirrored)
  })

  it('treats a real user scroll on the other pane as input, not an echo', () => {
    const { panes, sync } = setup()
    panes.left.scrollTop = 500
    sync.onScroll('left')
    sync.onUserIntent('right') // user grabs the right pane (wheel / drag / key)
    panes.right.scrollTop = 960
    sync.onScroll('right')
    expect(panes.left.scrollTop).toBe(1660)
  })

  it('does not mirror when Sync Scroll is off, but still reports progress', () => {
    const { panes, state, sync } = setup()
    state.enabled = false
    panes.left.scrollTop = 1660
    sync.onScroll('left')
    expect(panes.right.scrollTop).toBe(0)
    expect(state.progress.left).toBe(100)
  })

  it('aligns on demand when Sync Scroll is switched back on', () => {
    const { panes, sync } = setup()
    panes.left.scrollTop = 1660
    sync.alignFrom('left')
    expect(panes.right.scrollTop).toBe(960)
  })

  it('programmatic navigation is not overridden by its own echo', () => {
    const { panes, sync } = setup()
    sync.scrollPaneTo('left', 400)
    sync.scrollPaneTo('right', 250)
    sync.onScroll('left') // echo
    sync.onScroll('right') // echo
    expect(panes.left.scrollTop).toBe(400)
    expect(panes.right.scrollTop).toBe(250)
  })

  it('handles a pane that does not overflow', () => {
    const { panes, sync } = setup(2000, 200) // right content fits in view
    panes.left.scrollTop = 900
    sync.onScroll('left')
    expect(panes.right.scrollTop).toBe(0)
  })
})
