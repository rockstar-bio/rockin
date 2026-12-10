"use client"

import { ChevronDown, Funnel } from "@gravity-ui/icons"
import { cn } from "cn"

import { Button } from "./button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "./dropdown-menu"

type FilterMenuOption<T extends string> = { value: T; label: string }

/**
 * One-choice list filter: a compact button that opens a radio menu.
 * The first option is "no filter"; any other choice shows its name on the
 * button and highlights it. On small screens the idle button is icon-only.
 */
function FilterMenu<T extends string>({
  options,
  value,
  onValueChange,
  heading = "Show",
  placeholder = "Filter",
  align = "end",
  className,
}: {
  options: FilterMenuOption<T>[]
  value: T
  onValueChange: (value: T) => void
  /** Menu heading. */
  heading?: string
  /** Button text while the first option is chosen. */
  placeholder?: string
  align?: "start" | "center" | "end"
  className?: string
}) {
  const current = options.find((item) => item.value === value) ?? options[0]
  const filtered = value !== options[0]?.value

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-slot="filter-menu"
        render={
          <Button
            type="button"
            variant={filtered ? "secondary" : "outline"}
            size="icon-title"
            aria-label={`${placeholder}: ${current?.label ?? ""}`}
            className={className}
          />
        }
      >
        <Funnel className="size-3.5 text-muted-foreground" aria-hidden="true" />
        <span className={cn(!filtered && "max-sm:sr-only")}>
          {filtered ? current?.label : placeholder}
        </span>
        <ChevronDown
          className="size-3.5 text-muted-foreground max-sm:hidden"
          aria-hidden="true"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="min-w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{heading}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={value}
            onValueChange={(next: string) => onValueChange(next as T)}
          >
            {options.map((item) => (
              <DropdownMenuRadioItem key={item.value} value={item.value} closeOnClick>
                {item.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { FilterMenu }
export type { FilterMenuOption }
