"use client"

/**
 * Shallow search-param writes that survive stale server renders.
 *
 * A shallow write (`history.replaceState`) skips the server render. But a
 * server render that started *before* it (a `router.refresh()`, or a Server
 * Action that set cookies or revalidated) finishes with the route state it
 * started from, and Next.js writes that old URL back to history. The shallow
 * value would silently disappear.
 *
 * So the last value written through here is kept per pathname and key and
 * read before the URL. When the URL changes for any reason other than
 * back/forward, the kept values are written back. Back/forward and
 * {@link clearShallowParams} hand control back to the URL.
 *
 * It is a module-level external store (read with `useSyncExternalStore`), so
 * every component reading the same param agrees, and nothing needs effects.
 */

type Entry = { path: string; value: string }

const entries = new Map<string, Entry>()
const listeners = new Set<() => void>()
let version = 0
let listening = false

type NavigationTarget = EventTarget & { navigation?: EventTarget }
type EntryChangeEvent = Event & { navigationType?: string }

function emit() {
  version += 1
  for (const listener of listeners) listener()
}

export function subscribeShallowParams(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getShallowParamsVersion() {
  return version
}

/** The kept value for `key` on `pathname`, or `undefined` to read the URL. */
export function readShallowParam(key: string, pathname: string) {
  const entry = entries.get(key)
  return entry && entry.path === pathname ? entry.value : undefined
}

function hrefWith(updates: Iterable<[string, string]>, removeKeys: string[]) {
  const url = new URL(window.location.href)
  for (const [key, value] of updates) {
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  }
  for (const key of removeKeys) url.searchParams.delete(key)
  return url
}

function replaceUrl(url: URL) {
  if (url.href !== window.location.href) {
    window.history.replaceState(null, "", url)
  }
}

/** Write the kept values back if something replaced them in the URL. */
function restore() {
  const path = window.location.pathname
  const current = new URL(window.location.href).searchParams
  const stale: Array<[string, string]> = []

  for (const [key, entry] of entries) {
    if (entry.path !== path) {
      entries.delete(key)
      continue
    }
    if ((current.get(key) ?? "") !== entry.value) stale.push([key, entry.value])
  }

  if (stale.length) replaceUrl(hrefWith(stale, []))
}

function listen() {
  if (listening || typeof window === "undefined") return
  listening = true

  // Back/forward: the URL is the truth again.
  window.addEventListener("popstate", () => clearShallowParams())

  // Any other URL change (Next's history sync after a stale render, router
  // updates): restore kept values once Next has finished committing. Browsers
  // without the Navigation API still read the kept value; only the address
  // bar may lag until the next write.
  const navigation = (window as unknown as NavigationTarget).navigation
  navigation?.addEventListener("currententrychange", (event) => {
    const type = (event as EntryChangeEvent).navigationType
    if (type === "traverse") return
    // A push is a deliberate navigation (link, filter change); it owns the
    // URL. Next's history sync after a stale render is a replace.
    if (type === "push") {
      clearShallowParams()
      return
    }
    if (entries.size) setTimeout(restore, 0)
  })
}

/**
 * Keep `value` for `key` and write it to the URL without a server render.
 * An empty value removes the param. `removeKeys` are dropped from the URL
 * too (for example a page number that a new search resets).
 */
export function writeShallowParam(
  key: string,
  value: string,
  removeKeys: string[] = []
) {
  listen()
  entries.set(key, { path: window.location.pathname, value })
  emit()
  replaceUrl(hrefWith([[key, value]], removeKeys))
}

/**
 * Keep `value` for `key` without writing the URL, for a non-shallow update
 * that writes the URL itself (the kept value covers the gap until it lands).
 */
export function keepShallowParam(key: string, value: string) {
  listen()
  entries.set(key, { path: window.location.pathname, value })
  emit()
}

/** Forget kept values (all, or the given keys) so the URL wins. */
export function clearShallowParams(keys?: string[]) {
  if (!entries.size) return
  if (keys) for (const key of keys) entries.delete(key)
  else entries.clear()
  emit()
}
