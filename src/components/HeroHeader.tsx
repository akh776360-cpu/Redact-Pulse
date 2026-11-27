import { motion, useReducedMotion } from 'framer-motion'
import { Activity, Lock, ShieldCheck } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

interface HeroHeaderProps {
  scanPulseKey?: number
}

export function HeroHeader({ scanPulseKey = 0 }: HeroHeaderProps) {
  const reduceMotion = useReducedMotion()

  return (
    <TooltipProvider delayDuration={150}>
      <header className="relative overflow-hidden border-b border-[#1E293B] bg-[#070B14]">
        {/* Low-opacity cyber-sec mesh & radial glow (ambient loops pause under reduced motion) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #1E293B 1px, transparent 1px), linear-gradient(to bottom, #1E293B 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />
          <motion.div
            animate={reduceMotion ? { opacity: 0.2 } : { opacity: [0.16, 0.26, 0.16], scale: [1, 1.05, 1] }}
            transition={reduceMotion ? { duration: 0 } : { duration: 9, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-28 left-1/4 h-72 w-96 rounded-full bg-emerald-500/20 blur-[110px]"
          />
          <motion.div
            animate={reduceMotion ? { opacity: 0.14 } : { opacity: [0.1, 0.18, 0.1], scale: [1.04, 1, 1.04] }}
            transition={reduceMotion ? { duration: 0 } : { duration: 11, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-24 right-1/5 h-64 w-80 rounded-full bg-sky-500/15 blur-[100px]"
          />
        </div>

        <div className="relative mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-8">
          <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
            <motion.div
              whileHover={{ scale: 1.04 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/10 shadow-lg shadow-emerald-500/10"
            >
              <ShieldCheck className="h-6 w-6 text-emerald-400" />
              <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full border border-[#070B14] bg-sky-500/20">
                <Activity className="h-2.5 w-2.5 text-sky-300" />
              </span>
            </motion.div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-slate-50 sm:text-2xl">
                  RedactPulse
                </h1>
                <span className="rounded-md border border-[#1E293B] bg-[#0F172A] px-2 py-0.5 font-mono text-[11px] font-medium text-slate-400">
                  ZERO-TRUST WORKBENCH
                </span>
              </div>
              <p className="mt-0.5 text-sm text-slate-400">
                Real-Time Local PII Redaction &amp; Sanitization Workbench — deterministic detection,
                Luhn Mod-10 filtering &amp; pseudonymization.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Scrub logs, tickets &amp; CSVs <span className="text-slate-300">before</span> they reach
                AI tools, trackers or chat. Your text stays in this tab.
              </p>
            </div>
          </div>

          {/* Live & Zero-Trust Status Badges */}
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  tabIndex={0}
                  className="inline-flex cursor-help items-center gap-2 rounded-full border border-sky-500/35 bg-sky-500/10 px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wide text-sky-300 transition-colors hover:border-sky-400/60 focus-visible:ring-2 focus-visible:ring-sky-400/50 focus-visible:outline-none"
                >
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-400" />
                  </span>
                  <span>LIVE • REAL-TIME LOCAL SCAN</span>
                </div>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                Every keystroke, file drop and strategy switch is re-scanned deterministically in
                browser memory — no debounce to a server, no waiting on a network.
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  tabIndex={0}
                  className="inline-flex cursor-help items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 shadow-sm shadow-emerald-500/10 transition-colors hover:border-emerald-400/60 focus-visible:ring-2 focus-visible:ring-emerald-400/50 focus-visible:outline-none"
                >
                  <Lock className="h-3.5 w-3.5 text-emerald-400" />
                  <span>100% Client-Side • Zero Server Upload</span>
                </div>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                Pasting raw logs into AI tools, bug trackers or cloud scrubbers hands PII to a third
                party. Here your text is processed in this tab, never uploaded, and exports are
                local Blob downloads.
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Live-scan pulse bar along the header bottom */}
        <motion.div
          key={scanPulseKey}
          initial={{ opacity: 0.75, scaleX: 0.25 }}
          animate={{ opacity: 0, scaleX: 1 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="pointer-events-none absolute right-0 bottom-0 left-0 h-[1.5px] origin-left bg-gradient-to-r from-sky-400/80 via-emerald-400/80 to-transparent"
        />
      </header>
    </TooltipProvider>
  )
}
