import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  EyeOff,
  KeyRound,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Panel } from '@/components/ui/panel'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  PII_CATEGORIES,
  type PseudonymEntry,
  type RedactionMode,
} from '@/utils/piiEngine'
import { cn } from '@/lib/utils'

interface RedactionControlsProps {
  mode: RedactionMode
  onModeChange: (mode: RedactionMode) => void
  pseudonymMappings: PseudonymEntry[]
  hasContent: boolean
  fileType: 'txt' | 'csv' | null
  copied: boolean
  onCopy: () => void
  onDownload: () => void
  onClearAndWipe: () => void
}

const MODES: {
  id: RedactionMode
  label: string
  example: string
  hint: string
  bestFor: string
  tradeoff: string
  icon: typeof EyeOff
}[] = [
  {
    id: 'FULL',
    label: 'Full Mask',
    example: '[REDACTED_EMAIL]',
    hint: 'Replaces every character with a clean category tag — safest for public sharing.',
    bestFor: 'Public tickets, AI prompts and shared docs.',
    tradeoff: 'Every value of a type looks identical, so you can’t correlate users across lines.',
    icon: EyeOff,
  },
  {
    id: 'PARTIAL',
    label: 'Partial Mask',
    example: 'a***@domain.com',
    hint: 'Keeps last 4 digits or domain context for support & audit verification.',
    bestFor: 'Internal support and audit trails where someone must verify “which card / which domain”.',
    tradeoff: 'Last-4 digits and domains remain — review before sharing outside your team.',
    icon: ShieldAlert,
  },
  {
    id: 'PSEUDONYM',
    label: 'Pseudonymize',
    example: 'EMAIL_01',
    hint: 'Maps identical values to consistent session tokens so log correlations stay intact.',
    bestFor: 'Debugging: the same value always becomes the same token, so you can follow one user through a log.',
    tradeoff: 'Tokens are consistent for this session only; Clear & Wipe Memory resets the numbering.',
    icon: KeyRound,
  },
]

export function RedactionControls({
  mode,
  onModeChange,
  pseudonymMappings,
  hasContent,
  fileType,
  copied,
  onCopy,
  onDownload,
  onClearAndWipe,
}: RedactionControlsProps) {
  const [showMap, setShowMap] = useState(true)
  const drawerId = useId()
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([])
  const activeModeMeta = MODES.find((m) => m.id === mode) ?? MODES[0]

  // Radiogroup keyboard model: arrows move + select, only the active option is tabbable.
  const handleGroupKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const forward = e.key === 'ArrowRight' || e.key === 'ArrowDown'
    const backward = e.key === 'ArrowLeft' || e.key === 'ArrowUp'
    if (!forward && !backward) return
    e.preventDefault()
    const current = MODES.findIndex((m) => m.id === mode)
    const next = (current + (forward ? 1 : -1) + MODES.length) % MODES.length
    onModeChange(MODES[next].id)
    optionRefs.current[next]?.focus()
  }

  return (
    <TooltipProvider delayDuration={150}>
      <Panel className="p-4 sm:p-5">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-start xl:gap-8">
          {/* Redaction strategy */}
          <div className="min-w-0 space-y-2">
            <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Redaction Strategy
            </span>

            <div
              role="radiogroup"
              aria-label="Redaction strategy"
              onKeyDown={handleGroupKeyDown}
              className="grid max-w-2xl grid-cols-3 gap-1 rounded-xl border border-[#1E293B] bg-[#070B14] p-1"
            >
              {MODES.map((m, idx) => {
                const Icon = m.icon
                const active = mode === m.id
                return (
                  <Tooltip key={m.id}>
                    <TooltipTrigger asChild>
                      <button
                        ref={(el) => {
                          optionRefs.current[idx] = el
                        }}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        tabIndex={active ? 0 : -1}
                        onClick={() => onModeChange(m.id)}
                        className={cn(
                          'relative flex min-w-0 cursor-pointer flex-col items-start gap-0.5 rounded-lg px-2.5 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:outline-none sm:px-3',
                          active ? 'text-slate-950' : 'text-slate-300 hover:text-slate-100'
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="active-redaction-mode"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-emerald-400 shadow-md shadow-emerald-500/25"
                          />
                        )}
                        <span className="relative z-10 flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap">
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          {m.label}
                        </span>
                        <code
                          className={cn(
                            'relative z-10 hidden max-w-full truncate font-mono text-[10px] sm:block',
                            active ? 'text-slate-950/70' : 'text-slate-500'
                          )}
                        >
                          {m.example}
                        </code>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>{m.hint}</TooltipContent>
                  </Tooltip>
                )
              })}
            </div>

            {/* When to use it — swaps with the active strategy */}
            <div className="min-h-[2.5rem] max-w-2xl">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={activeModeMeta.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="text-[11px] leading-relaxed text-slate-400"
                >
                  <span className="font-semibold text-emerald-300">Best for:</span>{' '}
                  {activeModeMeta.bestFor}{' '}
                  <span className="font-semibold text-amber-300/90">Trade-off:</span>{' '}
                  {activeModeMeta.tradeoff}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          {/* Export & memory-wipe actions: one row on xl, equal columns below — never an orphan */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 xl:flex xl:items-center xl:gap-2 xl:pt-5">
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="flex xl:inline-flex" tabIndex={hasContent ? undefined : 0}>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    disabled={!hasContent}
                    onClick={onCopy}
                    className="w-full whitespace-nowrap active:scale-[0.98] xl:w-auto"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Sanitized Output
                      </>
                    )}
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                {hasContent
                  ? 'Copies the sanitized text to your clipboard. Nothing is sent anywhere.'
                  : 'Paste or load text first — there is nothing to copy yet.'}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <span className="flex xl:inline-flex" tabIndex={hasContent ? undefined : 0}>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={!hasContent}
                    onClick={onDownload}
                    className="w-full whitespace-nowrap active:scale-[0.98] xl:w-auto"
                  >
                    <Download className="h-3.5 w-3.5 text-emerald-400" />
                    Download Sanitized {fileType === 'csv' ? '.CSV' : '.TXT'}
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                {!hasContent
                  ? 'Paste or load text first — there is nothing to export yet.'
                  : fileType === 'csv'
                    ? 'Exports a .csv built from a local Blob, with RFC-4180 quoting and delimiters preserved.'
                    : 'Exports a .txt built from a local Blob — no upload involved.'}
              </TooltipContent>
            </Tooltip>

            <span aria-hidden className="mx-1 hidden h-6 w-px bg-[#1E293B] xl:block" />

            <Tooltip>
              <TooltipTrigger asChild>
                <span className="flex xl:inline-flex">
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={onClearAndWipe}
                    className="w-full whitespace-nowrap active:scale-[0.98] xl:w-auto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear &amp; Wipe Memory
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                Erases the input, any loaded file and the session pseudonym dictionary from browser
                memory. This can’t be undone.
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Live pseudonym dictionary drawer */}
        <AnimatePresence initial={false}>
          {mode === 'PSEUDONYM' && (
            <motion.div
              key="pseudonym-drawer"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              className="overflow-hidden"
            >
              <div className="mt-4 rounded-lg border border-[#1E293B] bg-[#070B14] p-3">
                <button
                  type="button"
                  onClick={() => setShowMap((v) => !v)}
                  aria-expanded={showMap}
                  aria-controls={drawerId}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded text-left focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:outline-none"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <KeyRound className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span className="text-xs font-semibold text-slate-200">
                      Session Pseudonym Dictionary ({pseudonymMappings.length} unique tokens)
                    </span>
                    <span className="hidden text-[11px] text-slate-500 md:inline">
                      • same value → same token, this session only
                    </span>
                  </div>
                  <motion.span animate={{ rotate: showMap ? 180 : 0 }} transition={{ duration: 0.18 }}>
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {showMap && (
                    <motion.div
                      id={drawerId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: 'easeOut' }}
                      className="overflow-hidden"
                    >
                      <div className="pt-3">
                        {pseudonymMappings.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            No PII tokens mapped yet. Load sample data or paste text to inspect
                            deterministic mappings.
                          </p>
                        ) : (
                          <div className="grid max-h-44 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                            {pseudonymMappings.map((entry) => {
                              const meta = PII_CATEGORIES[entry.category]
                              return (
                                <div
                                  key={`${entry.category}-${entry.token}`}
                                  className="flex items-center justify-between gap-2 rounded-md border border-[#1E293B] bg-[#0F172A]/80 px-2.5 py-1.5 text-xs transition-colors hover:border-slate-600"
                                >
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span
                                      className={cn(
                                        'shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                                        meta.badgeClass
                                      )}
                                    >
                                      {entry.token}
                                    </span>
                                    <span className="truncate font-mono text-[11px] text-slate-300">
                                      {entry.original}
                                    </span>
                                  </div>
                                  <span className="shrink-0 font-mono text-[10px] text-slate-500">
                                    ×{entry.count}
                                  </span>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Panel>
    </TooltipProvider>
  )
}
