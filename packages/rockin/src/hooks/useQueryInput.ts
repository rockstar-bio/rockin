"use client"

import * as React from "react"

import { useSearchParams } from "./useSearchParams"

export type QueryInputOptions = {
  /**
   * Milliseconds typing must pause before `?q=` is written.
   * @defaultValue 300
   */
  delay?: number
  /**
   * Write `?q=` without a server render (see `setQuery`'s `shallow`). Pass a
   * function to decide per value, e.g. render on the server only when a
   * server-rendered search is cleared.
   * @defaultValue false
   */
  shallow?: boolean | ((value: string) => boolean)
  /**
   * What to write to the URL for the typed text, e.g. trim it, or write ""
   * until it is long enough to search. The input keeps showing the typed text.
   * @defaultValue the text as typed
   */
  format?: (value: string) => string
}

function asTyped(value: string) {
  return value
}

/**
 * A search box bound to `?q=`. The input shows what is typed right away; the
 * URL (and anything reading `query` from `useSearchParams`) updates once
 * typing pauses. Text an input method is still composing waits until it is
 * committed. Spread `inputProps` on the input, or use the pieces.
 */
export function useQueryInput({
  delay = 300,
  shallow = false,
  format = asTyped,
}: QueryInputOptions = {}) {
  const { query, setQuery, isQueryPending } = useSearchParams()
  const [draft, setDraft] = React.useState<string | null>(null)
  const [written, setWritten] = React.useState(query)
  const [seenQuery, setSeenQuery] = React.useState(query)
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  // The URL changed without us (back/forward, a reset link, clearAll): show
  // it. Our own writes land as `written` and keep what is being typed.
  if (query !== seenQuery) {
    setSeenQuery(query)
    if (query !== written) {
      setWritten(query)
      setDraft(null)
    }
  }

  const value = draft ?? query

  const cancel = React.useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
  }, [])

  /** Write `next` to `?q=` now. */
  const commit = React.useCallback(
    (next: string) => {
      cancel()
      const url = format(next)
      setDraft((current) => (current === url ? null : current))
      setWritten(url)
      if (url === query) return
      setQuery(url, {
        shallow: typeof shallow === "function" ? shallow(url) : shallow,
        debounce: false,
      })
    },
    [cancel, format, query, setQuery, shallow]
  )

  /** Show `next` now and write it once typing pauses. */
  const setValue = React.useCallback(
    (next: string, details?: { composing?: boolean }) => {
      setDraft(next)
      cancel()
      if (details?.composing) return
      timerRef.current = setTimeout(() => commit(next), delay)
    },
    [cancel, commit, delay]
  )

  /** Empty the box and the URL now. */
  const clear = React.useCallback(() => {
    setDraft("")
    commit("")
  }, [commit])

  /** Ref callback for the input: drops a pending write when it unmounts. */
  const ref = React.useCallback(
    (node: HTMLInputElement | null) => (node ? cancel : undefined),
    [cancel]
  )

  const onChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) =>
      setValue(event.currentTarget.value, {
        composing: (event.nativeEvent as Partial<InputEvent>).isComposing,
      }),
    [setValue]
  )

  const onCompositionEnd = React.useCallback(
    (event: React.CompositionEvent<HTMLInputElement>) =>
      setValue(event.currentTarget.value),
    [setValue]
  )

  return {
    /** What the input shows. */
    value,
    /** The value in the URL (what results are for). */
    query,
    /** A non-shallow write is still rendering on the server. */
    isPending: isQueryPending,
    setValue,
    commit,
    clear,
    cancel,
    ref,
    inputProps: { value, onChange, onCompositionEnd, ref },
  }
}
