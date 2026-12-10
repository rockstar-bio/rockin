"use client"

import { cn } from "cn"

type StatTone = "default" | "success" | "warning" | "destructive"

const TONES: Record<StatTone, string> = {
  default: "",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
}

/**
 * A row of labelled figures, such as balance, paid and returned.
 * A description list with hairline dividers between cells; set the column
 * count with grid classes (two columns by default).
 */
function Stats({ className, ...props }: React.ComponentProps<"dl">) {
  return (
    <dl
      data-slot="stats"
      className={cn("grid grid-cols-2 gap-px bg-border", className)}
      {...props}
    />
  )
}

function Stat({
  label,
  value,
  description,
  tone = "default",
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  label: React.ReactNode
  value: React.ReactNode
  /** Small text under the value. */
  description?: React.ReactNode
  /** Colours the value. */
  tone?: StatTone
}) {
  return (
    <div
      data-slot="stat"
      data-tone={tone}
      className={cn("flex min-w-0 flex-col bg-card px-4 py-2", className)}
      {...props}
    >
      <dt
        data-slot="stat-label"
        className="truncate text-xs text-muted-foreground"
      >
        {label}
      </dt>
      <dd
        data-slot="stat-value"
        className={cn(
          "truncate text-base font-semibold tabular-nums",
          TONES[tone]
        )}
      >
        {value}
      </dd>
      {description ? (
        <dd
          data-slot="stat-description"
          className="truncate text-xs text-muted-foreground"
        >
          {description}
        </dd>
      ) : null}
    </div>
  )
}

export { Stat, Stats }
export type { StatTone }
