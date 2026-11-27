import type { ReactNode } from 'react'
import { Info } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface InfoTipProps {
  children: ReactNode
  label?: string
  side?: 'top' | 'right' | 'bottom' | 'left'
}

/**
 * A keyboard-focusable "i" button with a tooltip. The 20px hit area (vs. a bare 12px icon)
 * is what makes the tooltip reliably trigger. Must be rendered inside a TooltipProvider.
 */
export function InfoTip({ children, label = 'More information', side = 'top' }: InfoTipProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className="inline-flex h-5 w-5 shrink-0 cursor-help items-center justify-center rounded-full text-slate-500 transition-colors hover:text-slate-200 focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:outline-none"
        >
          <Info className="h-3 w-3" />
        </button>
      </TooltipTrigger>
      <TooltipContent side={side}>{children}</TooltipContent>
    </Tooltip>
  )
}
