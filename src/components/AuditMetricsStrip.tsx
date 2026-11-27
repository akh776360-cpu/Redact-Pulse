import { useId, useState, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle, CheckCircle2, ChevronDown, Filter, Zap } from 'lucide-react'
import { Panel } from '@/components/ui/panel'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  ALL_PII_CATEGORIES,
  PII_CATEGORIES,
  type EnabledCategories,
  type PiiAnalysisResult,
} from '@/utils/piiEngine'
import { cn } from '@/lib/utils'

interface AuditMetricsStripProps {
  result: PiiAnalysisResult
  enabledCategories: EnabledCategories
  scanPulseKey?: number
}

const CARD_BASE =
  'relative flex items-center gap-2.5 rounded-lg border border-[#1E293B] bg-[#070B14] px-3.5 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:outline-none'

function KpiLabel({ children }: { children: ReactNode }) {
  return (
    <div className="text-[11px] font-medium tracking-wider whitespace-nowrap text-slate-400 uppercase">
      {children}
    </div>
  )
}

export function AuditMetricsStrip({
  result,
  enabledCategories,
  scanPulseKey = 0,
}: AuditMetricsStripProps) {
  const [showRejected, setShowRejected] = useState(false)
  const drawerId = useId()
  const hasRejected = result.falsePositivesFiltered > 0
  const drawerOpen = showRejected && hasRejected

  return (
    <TooltipProvider delayDuration={120}>
      <Panel className="p-4">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          {/* Primary audit KPIs — the whole card is the tooltip trigger (large, focusable hit area) */}
          <div className="flex flex-wrap items-stretch gap-3">
            <Tooltip>
              <TooltipTrigger asChild>
                <div tabIndex={0} className={cn(CARD_BASE, 'cursor-help hover:border-slate-600')}>
                  {result.totalFindings > 0 ? (
                    <AlertTriangle className="h-4 w-4 text-rose-400" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  )}
                  <div>
                    <KpiLabel>Total PII Findings</KpiLabel>
                    <motion.div
                      key={result.totalFindings}
                      initial={{ scale: 1.08, opacity: 0.7 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.18 }}
                      className="origin-left font-mono text-lg font-semibold text-slate-100"
                    >
                      {result.totalFindings}
                    </motion.div>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                Sensitive entities (emails, phones, IPs, PAN, Aadhaar, Luhn-valid cards) detected and
                redacted in your current input, after overlaps are resolved.
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-expanded={hasRejected ? drawerOpen : undefined}
                  aria-controls={hasRejected ? drawerId : undefined}
                  onClick={() => hasRejected && setShowRejected((v) => !v)}
                  className={cn(
                    CARD_BASE,
                    hasRejected ? 'cursor-pointer hover:border-amber-500/40' : 'cursor-help hover:border-slate-600'
                  )}
                >
                  <Filter className="h-4 w-4 text-amber-400" />
                  <div>
                    <div className="flex items-center gap-1">
                      <KpiLabel>False Positives Filtered</KpiLabel>
                      {hasRejected && (
                        <motion.span animate={{ rotate: drawerOpen ? 180 : 0 }} transition={{ duration: 0.18 }}>
                          <ChevronDown className="h-3 w-3 text-amber-400" />
                        </motion.span>
                      )}
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <motion.span
                        key={result.falsePositivesFiltered}
                        initial={{ scale: 1.08, opacity: 0.7 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.18 }}
                        className="origin-left font-mono text-lg font-semibold text-amber-300"
                      >
                        {result.falsePositivesFiltered}
                      </motion.span>
                      <span className="text-[11px] text-slate-500">non-Luhn 16-digit</span>
                    </div>
                  </div>
                </button>
              </TooltipTrigger>
              <TooltipContent>
                Batch, order and tracking IDs often look like 16-digit card numbers. Luhn Mod-10
                rejects the ones with an invalid checksum and leaves them untouched, so your logs
                keep their real identifiers.{' '}
                {hasRejected ? 'Click to see what was preserved.' : 'None in this input.'}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <div tabIndex={0} className={cn(CARD_BASE, 'cursor-help overflow-hidden hover:border-slate-600')}>
                  {/* Brief emerald flash every time a scan re-runs */}
                  <motion.span
                    key={scanPulseKey}
                    aria-hidden
                    initial={{ opacity: scanPulseKey === 0 ? 0 : 0.9 }}
                    animate={{ opacity: 0 }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                    className="pointer-events-none absolute inset-0 rounded-lg bg-emerald-400/10 ring-1 ring-emerald-400/50 ring-inset"
                  />
                  <Zap className="h-4 w-4 text-emerald-400" />
                  <div>
                    <KpiLabel>Local Engine</KpiLabel>
                    <div className="font-mono text-lg font-semibold text-emerald-300">
                      {result.processingTimeMs} ms
                    </div>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                Time the in-memory regex &amp; Luhn pass took on this input. There is no network
                round-trip to wait on — or to leak through.
              </TooltipContent>
            </Tooltip>
          </div>

          {/* Per-type breakdown */}
          <div className="flex flex-wrap items-center gap-2 xl:justify-end">
            {ALL_PII_CATEGORIES.map((cat) => {
              const meta = PII_CATEGORIES[cat]
              const count = result.countsByCategory[cat]
              const enabled = enabledCategories[cat]
              return (
                <Tooltip key={cat}>
                  <TooltipTrigger asChild>
                    <div
                      tabIndex={0}
                      className={cn(
                        'inline-flex cursor-help items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:outline-none',
                        !enabled
                          ? 'border-dashed border-slate-700 bg-[#070B14]/40 text-slate-600'
                          : count > 0
                            ? meta.badgeClass
                            : 'border-[#1E293B] bg-[#070B14]/60 text-slate-500'
                      )}
                    >
                      <span
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          enabled && count > 0 ? meta.dotClass : 'bg-slate-600'
                        )}
                      />
                      <span>{meta.shortTag}</span>
                      {enabled ? (
                        <motion.span
                          key={count}
                          initial={{ scale: 1.25 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                          className="font-mono font-semibold"
                        >
                          {count}
                        </motion.span>
                      ) : (
                        <span className="font-mono text-[10px] font-semibold tracking-wide">OFF</span>
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <div className="space-y-0.5">
                      <div className="font-semibold text-slate-100">{meta.label}</div>
                      <div className="text-slate-400">{meta.description}</div>
                      <div className={enabled ? 'text-slate-300' : 'text-amber-300'}>
                        {enabled
                          ? `${count} ${count === 1 ? 'finding' : 'findings'} in this input`
                          : 'Detector is OFF — these values are not redacted.'}
                      </div>
                    </div>
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </div>
        </div>

        {/* Collapsible false-positive proof drawer */}
        <AnimatePresence initial={false}>
          {drawerOpen && (
            <motion.div
              id={drawerId}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              className="overflow-hidden"
            >
              <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/5 p-3">
                <div className="text-xs font-medium text-amber-300">
                  Luhn Mod-10 Verification Rejected Candidates (Preserved Untouched):
                </div>
                <p className="mt-0.5 mb-2 text-[11px] text-slate-400">
                  These 16-digit values failed the checksum, so they are not valid card numbers and
                  stay readable in the output.
                </p>
                <div className="flex flex-wrap gap-2">
                  {result.rejectedCandidates.map((rej, idx) => (
                    <span
                      key={`${rej.start}-${idx}`}
                      className="inline-flex items-center gap-2 rounded-md border border-amber-500/30 bg-[#070B14] px-2.5 py-1 font-mono text-xs text-amber-200"
                    >
                      <span>{rej.value}</span>
                      <span className="text-[10px] text-slate-400">
                        • chars {rej.start}–{rej.end} • {rej.reason}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Panel>
    </TooltipProvider>
  )
}
