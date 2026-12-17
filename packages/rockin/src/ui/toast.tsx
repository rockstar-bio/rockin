"use client"

import {
  CircleCheckFill,
  CircleInfoFill,
  CircleXmarkFill,
  TriangleExclamationFill,
  Xmark,
} from "@gravity-ui/icons"
import {
  createToaster,
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastProgress,
  ToastRegion,
  ToastTitle,
  type ToastOptions as QueueOptions,
  type ToastActionDetails,
  type ToastData,
  type ToastType,
} from "@ui-sdk/react/toast"
import { cn } from "cn"
import * as React from "react"

import { Loader } from "../icon/loader"
import { buttonVariants } from "./button"

type ToastPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right"

type ToastQueue = ReturnType<typeof createToaster<React.ReactNode>>
type Content = React.ReactNode

type ToastActionInput = {
  label: Content
  /** Runs when it's pressed. A returned Promise keeps the toast open, pending, until it settles. */
  onClick?: (event: Event | undefined, details: ToastActionDetails) => unknown
  onAction?: (event: Event | undefined, details: ToastActionDetails) => unknown
  href?: string
  dismiss?: boolean
}

type ToastOptions = Omit<QueueOptions<Content>, "action"> & {
  action?: ToastActionInput
  /** Show this toast at another edge than the toaster's default. */
  position?: ToastPosition
}

type ToastMessage = Content | ToastOptions
type PromiseMessage<Value> = ToastMessage | ((value: Value) => ToastMessage)

const queues = new Map<string, ToastQueue>()
const owners = new Map<string, ToastQueue>()
const positionListeners = new Set<() => void>()
let positionKeys: readonly string[] = []
let defaultPosition: ToastPosition = "bottom-right"

function queueFor(position?: ToastPosition) {
  const key = position && position !== defaultPosition ? position : "default"
  let queue = queues.get(key)
  if (!queue) {
    queue = createToaster<Content>()
    queues.set(key, queue)
    positionKeys = [...queues.keys()]
    for (const listener of positionListeners) listener()
  }
  return queue
}

function isOptions(message: ToastMessage): message is ToastOptions {
  return (
    typeof message === "object" &&
    message !== null &&
    !Array.isArray(message) &&
    !React.isValidElement(message)
  )
}

function toQueueOptions({
  action,
  position: _position,
  ...rest
}: ToastOptions): QueueOptions<Content> {
  if (!action) return rest
  const { onClick, onAction, ...actionRest } = action
  return { ...rest, action: { ...actionRest, onAction: onAction ?? onClick } }
}

const fallbackTitle: Partial<Record<ToastType, string>> = {
  error: "Something went wrong",
  success: "Done",
}

function normalize(
  message: ToastMessage,
  options?: ToastOptions
): ToastOptions {
  const merged = isOptions(message)
    ? { ...message, ...options }
    : { ...options, title: message }
  const empty =
    merged.title === undefined ||
    merged.title === null ||
    (typeof merged.title === "string" && !merged.title.trim())
  return empty
    ? { ...merged, title: fallbackTitle[merged.type ?? "default"] ?? "Notice" }
    : merged
}

function track(queue: ToastQueue, id: string) {
  owners.set(id, queue)
  return id
}

function show(type?: ToastType) {
  return (message: ToastMessage, options?: ToastOptions) => {
    const next = normalize(message, { ...options, ...(type && { type }) })
    const queue = queueFor(next.position)
    const onDismiss = next.onDismiss
    const id: string = queue({
      ...toQueueOptions(next),
      onDismiss: (details) => {
        onDismiss?.(details)
        if (!details.canceled) owners.delete(id)
      },
    })
    return track(queue, id)
  }
}

function promiseMessage<Value>(message: PromiseMessage<Value>) {
  return (value: Value) => {
    const resolved =
      typeof message === "function"
        ? (message as (value: Value) => ToastMessage)(value)
        : message
    return toQueueOptions(normalize(resolved))
  }
}

const toast = Object.assign(show(), {
  success: show("success"),
  error: show("error"),
  info: show("info"),
  warning: show("warning"),
  loading: show("loading"),
  promise<Value>(
    promise: Promise<Value> | (() => Promise<Value>),
    messages: {
      loading: ToastMessage
      success?: PromiseMessage<Value>
      error?: PromiseMessage<unknown>
    },
    options?: ToastOptions
  ) {
    const queue = queueFor(options?.position)
    return track(
      queue,
      queue.promise(
        promise,
        {
          loading: toQueueOptions(normalize(messages.loading)),
          success: messages.success && promiseMessage(messages.success),
          error: messages.error && promiseMessage(messages.error),
        },
        options && toQueueOptions(options)
      )
    )
  },
  /** Changes a showing toast. Returns whether it was still there. */
  update(id: string, message: ToastMessage) {
    const options = toQueueOptions(
      isOptions(message) ? message : { title: message }
    )
    const queue = owners.get(id)
    if (queue) return queue.update(id, options)
    return [...queues.values()].some((each) => each.update(id, options))
  },
  /** Closes one toast, or every toast without an id. */
  dismiss(id?: string) {
    if (id === undefined) {
      for (const queue of queues.values()) queue.dismiss()
      return
    }
    const queue = owners.get(id)
    if (queue) queue.dismiss(id)
    else for (const each of queues.values()) each.dismiss(id)
  },
})

function subscribePositions(listener: () => void) {
  positionListeners.add(listener)
  return () => {
    positionListeners.delete(listener)
  }
}
const getPositions = () => positionKeys
const serverPositions = ["default"] as const
const getServerPositions = () => serverPositions

const alignByPosition = {
  left: "start",
  center: "center",
  right: "end",
} as const

type ToasterProps = {
  /** Where the stack sits. Defaults to the bottom-right corner. */
  position?: ToastPosition
  /** How many toasts show at once; the rest wait. */
  maxVisible?: number
  /** Keep the stack fanned out instead of only on hover or focus. */
  expanded?: boolean
  /** Key that moves focus into the toasts and back. `null` turns it off. */
  shortcut?: string | null
  /** Show a bar that runs out with each toast's timer. */
  progress?: boolean
  className?: string
  "aria-label"?: string
}

const iconClass = "size-4 shrink-0"

function ToastIcon({ type }: { type: ToastType }) {
  switch (type) {
    case "success":
      return (
        <CircleCheckFill
          aria-hidden
          className={cn(iconClass, "text-success")}
        />
      )
    case "error":
      return (
        <CircleXmarkFill
          aria-hidden
          className={cn(iconClass, "text-destructive")}
        />
      )
    case "warning":
      return (
        <TriangleExclamationFill
          aria-hidden
          className={cn(iconClass, "text-warning")}
        />
      )
    case "info":
      return (
        <CircleInfoFill aria-hidden className={cn(iconClass, "text-info")} />
      )
    case "loading":
      return (
        <Loader
          aria-hidden
          size={16}
          className="shrink-0 text-muted-foreground"
        />
      )
    default:
      return null
  }
}

function ToastCard({
  item,
  progress,
}: {
  item: ToastData<React.ReactNode>
  progress: boolean
}) {
  const dismissible = item.dismissible !== false

  return (
    <Toast className="group/toast">
      <div className="flex items-start gap-2.5 py-2.5 ps-3 pe-2">
        {item.type !== "default" ? (
          <span className="flex h-6 items-center">
            <ToastIcon type={item.type} />
          </span>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col py-0.5">
          <ToastTitle className="text-sm leading-5 font-medium text-pretty wrap-break-word" />
          {item.description ? (
            <ToastDescription className="text-xs leading-4 text-pretty wrap-break-word text-muted-foreground" />
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {item.action ? (
            <ToastAction
              className={cn(
                buttonVariants({ size: "xs" }),
                "data-pending:opacity-70"
              )}
            >
              {(state) =>
                state.pending ? (
                  <>
                    <Loader aria-hidden size={12} />
                    {item.action?.label}
                  </>
                ) : state.error ? (
                  "Retry"
                ) : (
                  item.action?.label
                )
              }
            </ToastAction>
          ) : null}
          {item.cancel ? (
            <ToastClose
              action={item.cancel.onCancel}
              className={buttonVariants({ size: "xs", variant: "ghost" })}
            >
              {item.cancel.label}
            </ToastClose>
          ) : null}
          {dismissible ? (
            <ToastClose
              aria-label="Close"
              className={cn(
                buttonVariants({ size: "icon-xs", variant: "ghost" }),
                "relative text-muted-foreground after:absolute after:-inset-2 after:content-['']"
              )}
            >
              <Xmark aria-hidden />
            </ToastClose>
          ) : null}
        </div>
      </div>
      {progress ? <ToastProgress /> : null}
    </Toast>
  )
}

function ToastStack({
  position,
  shortcut,
  ...props
}: Omit<ToasterProps, "position"> & {
  position: ToastPosition
  queue: ToastQueue
}) {
  const [side, edge] = position.split("-") as [
    "top" | "bottom",
    keyof typeof alignByPosition,
  ]
  const { queue, maxVisible, expanded, progress = false, className } = props

  return (
    <ToastRegion
      toaster={queue}
      side={side}
      align={alignByPosition[edge]}
      maxVisible={maxVisible}
      expanded={expanded}
      shortcut={shortcut}
      aria-label={props["aria-label"]}
      className={cn("rockin-toaster", className)}
    >
      {(item) => <ToastCard item={item} progress={progress} />}
    </ToastRegion>
  )
}

function Toaster({
  position = "bottom-right",
  maxVisible = 3,
  shortcut,
  "aria-label": label = "Notifications",
  ...props
}: ToasterProps) {
  defaultPosition = position
  queueFor()
  const keys = React.useSyncExternalStore(
    subscribePositions,
    getPositions,
    getServerPositions
  )

  return keys.map((key) => (
    <ToastStack
      key={key}
      {...props}
      queue={queues.get(key) ?? queueFor()}
      position={key === "default" ? position : (key as ToastPosition)}
      maxVisible={maxVisible}
      // Only the default stack takes the focus shortcut, so F6 has one target.
      shortcut={key === "default" ? shortcut : null}
      aria-label={label}
    />
  ))
}

export { toast, Toaster }
export type {
  ToastActionInput,
  ToasterProps,
  ToastMessage,
  ToastOptions,
  ToastPosition,
  ToastType,
}
