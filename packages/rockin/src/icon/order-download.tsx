import type { SVGProps } from "react"

/** An order sheet with an arrow coming down out of it. */
export function OrderDownload(props: SVGProps<SVGSVGElement>) {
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
    >
      <path d="M7 14.25H4.25a1.5 1.5 0 0 1-1.5-1.5v-9.5a1.5 1.5 0 0 1 1.5-1.5h7.5a1.5 1.5 0 0 1 1.5 1.5v3" />
      <path d="M5.5 5h5M5.5 8h2" />
      <path d="M12 8.75v5.5M9.75 12 12 14.25 14.25 12" />
    </svg>
  )
}
