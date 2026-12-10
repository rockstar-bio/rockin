"use client"

import {
  CarouselContent as CarouselContentPrimitive,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem as CarouselItemPrimitive,
  CarouselNext as CarouselNextPrimitive,
  CarouselPlayToggle as CarouselPlayTogglePrimitive,
  CarouselPrevious as CarouselPreviousPrimitive,
  Carousel as CarouselPrimitive,
  CarouselViewport as CarouselViewportPrimitive,
  createCarouselController,
  type CarouselAlign,
  type CarouselController,
  type CarouselIndicatorGroupState,
  type CarouselItemState,
  type CarouselOrientation,
  type CarouselPageChangeReason,
  type CarouselSlidesPerPage,
  type CarouselState,
} from "@ui-sdk/react/carousel"
import type { VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type * as React from "react"

import { buttonVariants } from "./button"

type ClassName<State> =
  string | ((state: State) => string | undefined) | undefined

function withBase<State>(base: string, className: ClassName<State>) {
  return typeof className === "function"
    ? (state: State) => cn(base, className(state))
    : cn(base, className)
}

type CarouselProps = React.ComponentProps<typeof CarouselPrimitive>

function CarouselRoot({ className, ...props }: CarouselProps) {
  return (
    <CarouselPrimitive
      className={withBase<CarouselState>("group/carousel relative", className)}
      {...props}
    />
  )
}

function CarouselViewport({
  className,
  ...props
}: React.ComponentProps<typeof CarouselViewportPrimitive>) {
  return (
    <CarouselViewportPrimitive
      className={withBase(
        "scrollbar-none rounded-[inherit] outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring/60 data-dragging:cursor-grabbing [&_:is(img,a)]:[-webkit-user-drag:none] [&::-webkit-scrollbar]:hidden",
        className
      )}
      {...props}
    />
  )
}

function CarouselContent({
  className,
  ...props
}: React.ComponentProps<typeof CarouselContentPrimitive>) {
  return (
    <CarouselContentPrimitive
      className={withBase("gap-4", className)}
      {...props}
    />
  )
}

function CarouselItem({
  className,
  ...props
}: React.ComponentProps<typeof CarouselItemPrimitive>) {
  return (
    <CarouselItemPrimitive
      className={withBase<CarouselItemState>(
        "min-w-0 shrink-0 grow-0 basis-full",
        className
      )}
      {...props}
    />
  )
}

type CarouselStepProps = React.ComponentProps<
  typeof CarouselPreviousPrimitive
> &
  VariantProps<typeof buttonVariants>

const stepClass =
  "touch-manipulation rounded-full group-data-[orientation=vertical]/carousel:rotate-90"

function CarouselPrevious({
  className,
  variant = "outline",
  size = "icon-sm",
  children,
  "aria-label": ariaLabel = "Previous slide",
  ...props
}: CarouselStepProps) {
  return (
    <CarouselPreviousPrimitive
      aria-label={ariaLabel}
      className={withBase(
        cn(buttonVariants({ variant, size }), stepClass),
        className
      )}
      {...props}
    >
      {children ?? <ChevronLeft className="cn-rtl-flip" />}
    </CarouselPreviousPrimitive>
  )
}

function CarouselNext({
  className,
  variant = "outline",
  size = "icon-sm",
  children,
  "aria-label": ariaLabel = "Next slide",
  ...props
}: CarouselStepProps) {
  return (
    <CarouselNextPrimitive
      aria-label={ariaLabel}
      className={withBase(
        cn(buttonVariants({ variant, size }), stepClass),
        className
      )}
      {...props}
    >
      {children ?? <ChevronRight className="cn-rtl-flip" />}
    </CarouselNextPrimitive>
  )
}

type CarouselDotsProps = Omit<
  React.ComponentProps<typeof CarouselIndicatorGroup>,
  "children"
> & {
  getDotLabel?: (index: number, count: number) => string
}

// Dots stay small; each gets a 24px-wide, 44px-tall hit area.
function CarouselDots({
  className,
  getDotLabel = (index, count) => `Slide ${index + 1} of ${count}`,
  "aria-label": ariaLabel = "Choose slide",
  ...props
}: CarouselDotsProps) {
  return (
    <CarouselIndicatorGroup
      aria-label={ariaLabel}
      className={(state: CarouselIndicatorGroupState) =>
        cn(
          "flex items-center justify-center group-data-[orientation=vertical]/carousel:flex-col",
          (state.pageCount ?? 0) < 2 && "hidden",
          typeof className === "function" ? className(state) : className
        )
      }
      {...props}
    >
      {(state) =>
        Array.from({ length: state.pageCount ?? 0 }, (_, index) => (
          <CarouselIndicator
            key={index + 1}
            page={index + 1}
            aria-label={getDotLabel(index, state.pageCount ?? 0)}
            className="group/dot relative flex h-6 min-w-6 touch-manipulation items-center justify-center rounded-full px-1 outline-none group-data-[orientation=vertical]/carousel:h-auto group-data-[orientation=vertical]/carousel:min-h-6 group-data-[orientation=vertical]/carousel:w-6 group-data-[orientation=vertical]/carousel:px-0 group-data-[orientation=vertical]/carousel:py-1 after:absolute after:inset-x-0 after:-inset-y-2.5 after:content-[''] group-data-[orientation=vertical]/carousel:after:-inset-x-2.5 group-data-[orientation=vertical]/carousel:after:inset-y-0"
          >
            <span
              aria-hidden="true"
              className="block size-1.5 rounded-full bg-muted-foreground/45 transition-[width,height,background-color] duration-200 ease-out group-hover/dot:bg-muted-foreground/70 group-focus-visible/dot:ring-2 group-focus-visible/dot:ring-ring/50 group-focus-visible/dot:ring-offset-1 group-focus-visible/dot:ring-offset-background group-data-selected/dot:w-5 group-data-selected/dot:bg-foreground group-data-[orientation=vertical]/carousel:group-data-selected/dot:h-5 group-data-[orientation=vertical]/carousel:group-data-selected/dot:w-1.5 motion-reduce:transition-none"
            />
          </CarouselIndicator>
        ))
      }
    </CarouselIndicatorGroup>
  )
}

function CarouselPlayToggle({
  className,
  variant = "outline",
  size = "icon-sm",
  ...props
}: React.ComponentProps<typeof CarouselPlayTogglePrimitive> &
  VariantProps<typeof buttonVariants>) {
  return (
    <CarouselPlayTogglePrimitive
      className={withBase(
        cn(
          buttonVariants({ variant, size }),
          "touch-manipulation rounded-full"
        ),
        className
      )}
      {...props}
    />
  )
}

const Carousel = Object.assign(CarouselRoot, {
  Viewport: CarouselViewport,
  Content: CarouselContent,
  Item: CarouselItem,
  Previous: CarouselPrevious,
  Next: CarouselNext,
  Dots: CarouselDots,
  PlayToggle: CarouselPlayToggle,
})

export {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPlayToggle,
  CarouselPrevious,
  CarouselViewport,
  createCarouselController,
  type CarouselAlign,
  type CarouselController,
  type CarouselDotsProps,
  type CarouselOrientation,
  type CarouselPageChangeReason,
  type CarouselProps,
  type CarouselSlidesPerPage,
}
