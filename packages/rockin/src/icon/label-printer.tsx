import type { SVGProps } from "react"
import { cn } from "cn"

/** A small thermal printer with an item label coming out. */
export function LabelPrinter(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
      className={cn("inline-block text-muted-foreground", props.className)}
    >
      <path d="M4 10.25h-.75a1.5 1.5 0 0 1-1.5-1.5v-3.5a3.5 3.5 0 0 1 3.5-3.5h5.5a3.5 3.5 0 0 1 3.5 3.5v3.5a1.5 1.5 0 0 1-1.5 1.5H12" />
      <path d="M4.25 7.75h7.5v5a1.5 1.5 0 0 1-1.5 1.5h-4.5a1.5 1.5 0 0 1-1.5-1.5z" />
      <path d="M6.75 11h2.5" />
      <circle cx="11" cy="4.9" r=".9" fill="currentColor" stroke="none" />
    </svg>
  )
}
