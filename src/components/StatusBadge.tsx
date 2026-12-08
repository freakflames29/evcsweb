import type { ComponentType } from 'react'
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  HelpCircle,
  PowerOff,
  Zap,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { EvseStatus } from '@/types/ocpi'

interface StatusConfig {
  label: string
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
  className: string
}

const STATUS_CONFIG: Record<EvseStatus, StatusConfig> = {
  AVAILABLE: {
    label: 'Available',
    icon: CheckCircle2,
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  CHARGING: {
    label: 'Charging',
    icon: Zap,
    className: 'border-sky-200 bg-sky-50 text-sky-800',
  },
  RESERVED: {
    label: 'Reserved',
    icon: Clock,
    className: 'border-amber-200 bg-amber-50 text-amber-900',
  },
  BLOCKED: {
    label: 'Blocked',
    icon: Ban,
    className: 'border-orange-200 bg-orange-50 text-orange-900',
  },
  OUTOFORDER: {
    label: 'Out of order',
    icon: AlertTriangle,
    className: 'border-red-200 bg-red-50 text-red-800',
  },
  INOPERATIVE: {
    label: 'Inoperative',
    icon: PowerOff,
    className: 'border-neutral-300 bg-neutral-100 text-neutral-700',
  },
  UNKNOWN: {
    label: 'Unknown',
    icon: HelpCircle,
    className: 'border-border bg-muted text-muted-foreground',
  },
}

interface StatusBadgeProps {
  status: EvseStatus
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.UNKNOWN
  const Icon = config.icon

  return (
    <Badge
      variant="outline"
      className={cn('gap-1 px-2 py-0.5 text-xs font-medium', config.className, className)}
    >
      <Icon className="size-3 shrink-0" aria-hidden={true} />
      <span>{config.label}</span>
    </Badge>
  )
}
