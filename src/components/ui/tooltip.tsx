import * as React from 'react'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { cn } from '@/lib/utils'

export const TooltipProvider = TooltipPrimitive.Provider
export const Tooltip = TooltipPrimitive.Root
export const TooltipTrigger = TooltipPrimitive.Trigger

/**
 * Tooltips render in a portal (never clipped by a card's overflow) and flip / shift
 * away from viewport edges, so they cannot sit on top of neighbouring badges or
 * get cut off. `z-[100]` keeps them above sticky headers and the toast layer.
 */
export const TooltipContent = React.forwardRef<
  React.ComponentRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 8, collisionPadding = 12, ...props }, ref) => (
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      avoidCollisions
      sticky="partial"
      className={cn(
        'z-[100] max-w-[min(20rem,calc(100vw-1.5rem))] rounded-lg border border-slate-700/70 bg-[#0B1120] px-3 py-2 text-xs leading-relaxed break-words text-slate-200 shadow-2xl ring-1 shadow-black/60 ring-black/40',
        'data-[state=delayed-open]:animate-[rp-tip_140ms_ease-out] data-[state=instant-open]:animate-[rp-tip_90ms_ease-out]',
        className
      )}
      {...props}
    />
  </TooltipPrimitive.Portal>
))
TooltipContent.displayName = TooltipPrimitive.Content.displayName
