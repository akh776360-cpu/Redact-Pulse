import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
        secondary: 'border-slate-700 bg-slate-800/80 text-slate-300',
        warning: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
        danger: 'border-rose-500/30 bg-rose-500/15 text-rose-300',
        outline: 'border-[#1E293B] bg-[#0F172A] text-slate-300',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}
