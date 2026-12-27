import type { SVGProps } from "react"

/** A torn-off receipt with two item rows, for an order's details. */
export function OrderReceipt(props: SVGProps<SVGSVGElement>) {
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
      <path d="M2.75 14.25v-11a1.5 1.5 0 0 1 1.5-1.5h7.5a1.5 1.5 0 0 1 1.5 1.5v11L11.5 13l-1.75 1.25L8 13l-1.75 1.25L4.5 13z" />
      <path d="M8 5.5h2.25M8 9h2.25" />
      <circle cx="5.6" cy="5.5" r=".9" fill="currentColor" stroke="none" />
      <circle cx="5.6" cy="9" r=".9" fill="currentColor" stroke="none" />
    </svg>
  )
}
