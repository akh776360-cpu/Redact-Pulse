import * as React from 'react'
import { cn } from '@/lib/utils'

/** Obsidian surface with a hairline border and a faint top-edge highlight. */
export const Panel = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ className, ...props }, ref) => (
    <section
      ref={ref}
      className={cn(
        'relative rounded-xl border border-[#1E293B] bg-[#0F172A]/90 shadow-lg shadow-black/25',
        'before:pointer-events-none before:absolute before:inset-x-8 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-slate-400/25 before:to-transparent',
        className
      )}
      {...props}
    />
  )
)
Panel.displayName = 'Panel'
