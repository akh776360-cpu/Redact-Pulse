import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileSearch,
  Link2,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react'
import { Panel } from '@/components/ui/panel'
import { Switch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  ALL_PII_CATEGORIES,
  PII_CATEGORIES,
  buildDiffSegments,
  type EnabledCategories,
  type PiiAnalysisResult,
  type PiiMatch,
  type RedactionMode,
} from '@/utils/piiEngine'
import { computeOutputSpans, type OutputSpan } from '@/utils/diffGeometry'
import { createScrollSync, type PaneSide as Side } from '@/utils/scrollSync'
import { RULE_NOTES, describeDetection } from '@/utils/tokenInspector'
import { cn } from '@/lib/utils'

interface DiffWorkbenchProps {
  result: PiiAnalysisResult
  enabledCategories: EnabledCategories
  mode: RedactionMode
}

interface TokenMarkProps {
  match: PiiMatch
  text: string
  side: Side
  selected: boolean
  mode: RedactionMode
  outSpan?: OutputSpan
  onSelect: (id: string) => void
}

const TokenMark = memo(function TokenMark({
  match,
  text,
  side,
  selected,
  mode,
  outSpan,
  onSelect,
}: TokenMarkProps) {
  const meta = PII_CATEGORIES[match.category]
  const check = describeDetection(match)

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <mark
          role="button"
          tabIndex={0}
          aria-pressed={selected}
          data-match-id={match.id}
          data-side={side}
          onClick={() => onSelect(match.id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onSelect(match.id)
            }
          }}
          className={cn(
            'cursor-pointer rounded-sm px-1 py-0.5 transition-all focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/70',
            side === 'left'
              ? cn('font-medium hover:brightness-125', meta.highlightClass, selected && 'ring-2 ring-white/50')
              : cn(
                  'border border-emerald-500/30 bg-emerald-500/15 font-semibold text-emerald-300 hover:bg-emerald-500/25',
                  selected && 'ring-2 ring-emerald-300/60'
                )
          )}
        >
          {text}
        </mark>
      </TooltipTrigger>
      <TooltipContent>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 font-semibold text-slate-100">
              <span className={cn('h-2 w-2 rounded-full', meta.dotClass)} />
              {side === 'left' ? meta.label : `Sanitized (${meta.shortTag})`}
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              {side === 'left'
                ? `chars ${match.start}–${match.end}`
                : outSpan
                  ? `chars ${outSpan.start}–${outSpan.end}`
                  : `chars ${match.start}–${match.end}`}
            </span>
          </div>
          {side === 'left' ? (
            <div className="font-mono text-[11px] break-all text-emerald-300">→ {match.replacement}</div>
          ) : (
            <div className="font-mono text-[11px] text-slate-300">{RULE_NOTES[match.category]}</div>
          )}
          <div
            className={cn(
              'text-[10px]',
              check.status === 'verified' ? 'text-emerald-300/90' : 'text-slate-400'
            )}
          >
            {side === 'left' ? `${RULE_NOTES[match.category]} • ` : 'Original masked in browser memory • '}
            {check.label} • Mode: {mode}
          </div>
          <div className="text-[10px] text-slate-500">Click for the full inspector</div>
        </div>
      </TooltipContent>
    </Tooltip>
  )
})

type Status = 'safe' | 'review' | 'unredacted'

export function DiffWorkbench({ result, enabledCategories, mode }: DiffWorkbenchProps) {
  const [syncScroll, setSyncScroll] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const leftRef = useRef<HTMLDivElement | null>(null)
  const rightRef = useRef<HTMLDivElement | null>(null)
  const leftBarRef = useRef<HTMLDivElement | null>(null)
  const rightBarRef = useRef<HTMLDivElement | null>(null)
  const leftPctRef = useRef<HTMLSpanElement | null>(null)
  const rightPctRef = useRef<HTMLSpanElement | null>(null)
  const syncEnabledRef = useRef(syncScroll)
  useEffect(() => {
    syncEnabledRef.current = syncScroll
  }, [syncScroll])

  // DOM-only controller: proportional mirroring with echo suppression (see utils/scrollSync.ts).
  const scrollSyncRef = useRef<ReturnType<typeof createScrollSync> | null>(null)
  useEffect(() => {
    scrollSyncRef.current = createScrollSync({
      getPane: (side) => (side === 'left' ? leftRef.current : rightRef.current),
      isEnabled: () => syncEnabledRef.current,
      onProgress: (side, percent) => {
        const bar = side === 'left' ? leftBarRef.current : rightBarRef.current
        const label = side === 'left' ? leftPctRef.current : rightPctRef.current
        if (bar) bar.style.transform = `scaleX(${percent / 100})`
        if (label) label.textContent = `${percent}%`
      },
    })
    scrollSyncRef.current.refresh()
    return () => {
      scrollSyncRef.current = null
    }
  }, [])

  const { originalSegments, sanitizedSegments } = useMemo(() => buildDiffSegments(result), [result])
  const outputSpans = useMemo(() => computeOutputSpans(result.matches), [result.matches])

  const selectedIndex = useMemo(
    () => (selectedId ? result.matches.findIndex((m) => m.id === selectedId) : -1),
    [result.matches, selectedId]
  )
  const selectedMatch = selectedIndex >= 0 ? result.matches[selectedIndex] : null
  const selectedCheck = selectedMatch ? describeDetection(selectedMatch) : null
  const selectedOut = selectedMatch ? outputSpans.get(selectedMatch.id) : undefined
  const selectedOccurrences = selectedMatch
    ? result.matches.filter(
        (m) => m.category === selectedMatch.category && m.normalizedValue === selectedMatch.normalizedValue
      ).length
    : 0

  const allDetectorsEnabled = ALL_PII_CATEGORIES.every((cat) => enabledCategories[cat])
  const disabledLabels = ALL_PII_CATEGORIES.filter((cat) => !enabledCategories[cat]).map(
    (cat) => PII_CATEGORIES[cat].label
  )
  const isFullySafe = allDetectorsEnabled && (mode === 'FULL' || result.totalFindings === 0)
  const status: Status = isFullySafe ? 'safe' : !allDetectorsEnabled ? 'unredacted' : 'review'

  // Real user input means the next scroll event on that pane is the user's, not an echo.
  const intentProps = (side: Side) => {
    const markIntent = () => scrollSyncRef.current?.onUserIntent(side)
    return {
      onWheel: markIntent,
      onPointerDown: markIntent,
      onTouchStart: markIntent,
      onKeyDown: markIntent,
    }
  }

  // Re-align the panes the moment Sync Scroll is switched on.
  useEffect(() => {
    if (syncScroll) scrollSyncRef.current?.alignFrom('left')
  }, [syncScroll])

  // Keep progress readouts honest when content changes (typing, strategy switch, file load).
  useEffect(() => {
    scrollSyncRef.current?.refresh()
  }, [result])

  const handleSelect = useCallback((id: string) => {
    setSelectedId((prev) => (prev === id ? null : id))
  }, [])

  const scrollPaneToMatch = (side: Side, id: string) => {
    const pane = side === 'left' ? leftRef.current : rightRef.current
    const target = pane?.querySelector<HTMLElement>(`[data-match-id="${id}"]`)
    if (!pane || !target) return
    const paneRect = pane.getBoundingClientRect()
    const targetRect = target.getBoundingClientRect()
    const top = targetRect.top - paneRect.top + pane.scrollTop - pane.clientHeight / 2 + targetRect.height / 2
    scrollSyncRef.current?.scrollPaneTo(side, top)
  }

  const stepSelection = (delta: 1 | -1) => {
    const total = result.matches.length
    if (total === 0) return
    const base = selectedIndex >= 0 ? selectedIndex : delta === 1 ? -1 : 0
    const next = result.matches[(base + delta + total) % total]
    setSelectedId(next.id)
    scrollPaneToMatch('left', next.id)
    scrollPaneToMatch('right', next.id)
  }

  const statusTip: Record<Status, string> = {
    safe: 'Every detector is on and the strategy fully masks each finding (or nothing was found). Still skim the output once before posting it.',
    review:
      'Partial masks keep last-4 digits or domains, and pseudonyms are linkable within a session. Fine internally; review before sharing externally.',
    unredacted: `Detectors are OFF (${disabledLabels.join(', ')}), so those values pass through untouched. Turn them back on before sharing.`,
  }

  const statusLabel: Record<Status, string> = {
    safe: 'SAFE TO SHARE',
    review: 'REVIEW BEFORE SHARING',
    unredacted: 'PARTIAL / UNREDACTED PII',
  }

  const statusTitle: Record<Status, string> = {
    safe: 'Sanitized Output (Zero-PII Ready)',
    unredacted: 'Sanitized Output (Detectors Disabled)',
    review: `Sanitized Output (${mode === 'PARTIAL' ? 'Partially Masked' : 'Pseudonymized'})`,
  }

  const statusTone = {
    safe: { text: 'text-emerald-300', strong: 'text-emerald-400', border: 'border-emerald-500/25', Icon: ShieldCheck },
    unredacted: { text: 'text-rose-300', strong: 'text-rose-400', border: 'border-rose-500/35', Icon: ShieldAlert },
    review: { text: 'text-amber-300', strong: 'text-amber-400', border: 'border-amber-500/35', Icon: AlertTriangle },
  }[status]
  const StatusIcon = statusTone.Icon

  const paneClass =
    'relative h-[340px] overflow-auto p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words focus-visible:ring-2 focus-visible:ring-emerald-500/40 focus-visible:outline-none focus-visible:ring-inset sm:text-[13px]'

  return (
    <TooltipProvider delayDuration={110}>
      <Panel
        className="p-4 sm:p-5"
        onKeyDown={(e) => {
          if (e.key === 'Escape' && selectedId) setSelectedId(null)
        }}
      >
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">2. Side-by-Side Verification Diff</h2>
            <p className="text-xs text-slate-400">
              Hover or click highlighted tokens to inspect entity classification, span offset, and
              redaction output.
            </p>
          </div>

          <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-[#1E293B] bg-[#070B14] px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-slate-600">
            <Link2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>Sync Scroll</span>
            <Switch checked={syncScroll} onCheckedChange={setSyncScroll} aria-label="Toggle synchronized scroll" />
          </label>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* Left pane: original input with highlighted PII */}
          <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-[#1E293B] bg-[#070B14]">
            <div className="flex items-center justify-between gap-3 border-b border-[#1E293B] bg-[#0B1120] px-3 py-2">
              <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-rose-300">
                <Eye className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Original Input (Detected PII)</span>
              </div>
              <div className="flex shrink-0 items-center gap-3 font-mono text-[11px] text-slate-500">
                <span>
                  scroll <span ref={leftPctRef}>0%</span>
                </span>
                <span>{result.totalFindings} spans</span>
              </div>
            </div>
            <div className="h-px w-full bg-[#1E293B]">
              <div
                ref={leftBarRef}
                style={{ transform: 'scaleX(0)' }}
                className="h-full origin-left bg-rose-400/70 transition-transform duration-75"
              />
            </div>

            <div
              ref={leftRef}
              role="region"
              aria-label="Original input with detected PII"
              tabIndex={0}
              onScroll={() => scrollSyncRef.current?.onScroll('left')}
              {...intentProps('left')}
              className={cn(paneClass, 'text-slate-300')}
            >
              {result.originalText.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center font-sans">
                  <FileSearch className="h-6 w-6 text-slate-600" />
                  <p className="text-xs text-slate-500">
                    Waiting for input… Paste text or click &ldquo;Load Sample Noisy Data&rdquo;.
                  </p>
                </div>
              ) : (
                originalSegments.map((seg, idx) =>
                  seg.type === 'text' || !seg.match ? (
                    <span key={`t-${idx}`}>{seg.text}</span>
                  ) : (
                    <TokenMark
                      key={seg.match.id}
                      match={seg.match}
                      text={seg.text}
                      side="left"
                      selected={selectedId === seg.match.id}
                      mode={mode}
                      onSelect={handleSelect}
                    />
                  )
                )
              )}
            </div>
          </div>

          {/* Right pane: sanitized output */}
          <div
            className={cn(
              'flex min-w-0 flex-col overflow-hidden rounded-lg border bg-[#070B14] transition-colors duration-300',
              statusTone.border
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-[#1E293B] bg-[#0B1120] px-3 py-2">
              <div className={cn('flex min-w-0 items-center gap-2 text-xs font-medium', statusTone.text)}>
                <StatusIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{statusTitle[status]}</span>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="font-mono text-[11px] text-slate-500">
                  scroll <span ref={rightPctRef}>0%</span>
                </span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span
                      tabIndex={0}
                      className={cn(
                        'cursor-help rounded font-mono text-[11px] font-semibold focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:outline-none',
                        statusTone.strong
                      )}
                    >
                      {statusLabel[status]}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" align="end">
                    {statusTip[status]}
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>
            <div className="h-px w-full bg-[#1E293B]">
              <div
                ref={rightBarRef}
                style={{ transform: 'scaleX(0)' }}
                className="h-full origin-left bg-emerald-400/70 transition-transform duration-75"
              />
            </div>

            <div
              ref={rightRef}
              role="region"
              aria-label="Sanitized output"
              tabIndex={0}
              onScroll={() => scrollSyncRef.current?.onScroll('right')}
              {...intentProps('right')}
              className={cn(paneClass, 'text-slate-200')}
            >
              {result.sanitizedText.length === 0 ? (
                <div className="flex h-full items-center justify-center text-center font-sans">
                  <p className="text-xs text-slate-600">Sanitized output will appear here…</p>
                </div>
              ) : (
                sanitizedSegments.map((seg, idx) =>
                  seg.type === 'text' || !seg.match ? (
                    <span key={`t-${idx}`}>{seg.text}</span>
                  ) : (
                    <TokenMark
                      key={`${seg.match.id}-sanitized`}
                      match={seg.match}
                      text={seg.text}
                      side="right"
                      selected={selectedId === seg.match.id}
                      mode={mode}
                      outSpan={outputSpans.get(seg.match.id)}
                      onSelect={handleSelect}
                    />
                  )
                )
              )}
            </div>
          </div>
        </div>

        {/* Token inspector */}
        <AnimatePresence initial={false}>
          {selectedMatch && selectedCheck && (
            <motion.div
              key="inspector"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 340, damping: 34 }}
              className="overflow-hidden"
            >
              <div className="mt-3 rounded-lg border border-[#1E293B] bg-[#070B14] p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={cn(
                        'rounded border px-2 py-0.5 font-mono text-[10px] font-semibold',
                        PII_CATEGORIES[selectedMatch.category].badgeClass
                      )}
                    >
                      {PII_CATEGORIES[selectedMatch.category].label}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      Finding {selectedIndex + 1} of {result.matches.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => stepSelection(-1)}
                      className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:outline-none"
                      aria-label="Previous finding"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepSelection(1)}
                      className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:outline-none"
                      aria-label="Next finding"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      className="ml-1 cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:outline-none"
                      aria-label="Close token inspector"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <dl className="mt-3 grid gap-x-6 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="min-w-0">
                    <dt className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Original</dt>
                    <dd className="font-mono text-[11px] break-all text-rose-300">{selectedMatch.value}</dd>
                    <dd className="font-mono text-[10px] text-slate-500">
                      span [{selectedMatch.start}:{selectedMatch.end}) • {selectedMatch.end - selectedMatch.start} chars
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Sanitized ({mode})</dt>
                    <dd className="font-mono text-[11px] font-semibold break-all text-emerald-300">
                      {selectedMatch.replacement}
                    </dd>
                    {selectedOut && (
                      <dd className="font-mono text-[10px] text-slate-500">
                        span [{selectedOut.start}:{selectedOut.end}) • {selectedOut.end - selectedOut.start} chars
                      </dd>
                    )}
                  </div>
                  <div className="min-w-0">
                    <dt className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Detector rule</dt>
                    <dd className="text-[11px] text-slate-300">{RULE_NOTES[selectedMatch.category]}</dd>
                    {mode === 'PSEUDONYM' && (
                      <dd className="font-mono text-[10px] text-slate-500">
                        seen ×{selectedOccurrences} in this input
                      </dd>
                    )}
                  </div>
                  <div className="min-w-0">
                    <dt className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Validation</dt>
                    <dd
                      className={cn(
                        'text-[11px] font-semibold',
                        selectedCheck.status === 'verified' ? 'text-emerald-300' : 'text-slate-300'
                      )}
                    >
                      {selectedCheck.label}
                    </dd>
                    <dd className="text-[10px] text-slate-500">{selectedCheck.explanation}</dd>
                  </div>
                </dl>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Panel>
    </TooltipProvider>
  )
}
