"use client"
import * as React from "react"
import {
  createController,
  createReorder,
  definePrimitive,
  live,
  type ReorderDraft,
  type OptionsOf,
  type PropsOf,
  type SlotName,
  type StateOf,
} from "@ui-sdk/core"
import { createParts, type PartProps } from "@ui-sdk/react/primitive"
import { cn } from "cn"

/**
 * A spreadsheet-style entry grid (voucher, bill, order lines): every cell holds its
 * own input or button, Tab keeps its native order, and the grid adds sheet keys:
 *
 * - Enter / Shift+Enter: next / previous cell in the row (optionally only the
 *   columns in `enterOrder`); past the row's end, the next row's first cell.
 * - Arrow Up / Down: same column in the row above / below.
 * - Arrow Left / Right: the neighbouring cell once the caret is at the text's edge.
 * - Ctrl/Cmd+Home / End: first / last cell of the grid.
 * - Ctrl/Cmd+Enter / Ctrl/Cmd+Shift+Enter: insert a row below / above (`onInsertRow`).
 * - Alt+Arrow Up / Down: move the row (`order` and `onOrderChange`).
 * - Alt+Backspace / Alt+Delete: remove the row (`onRemoveRow`).
 *
 * Rows also move by dragging a `Handle`, or with it focused: Space picks the row up,
 * arrows move it, Space drops it and Escape puts it back. While a row moves, the
 * grid sets each child's CSS `order`, so render the root as flex or grid.
 *
 * Keys are left alone while a cell's popup is open (`aria-expanded="true"`),
 * so comboboxes and menus inside cells keep their own arrows and Enter.
 */

type EntryGridEdge = "up" | "down"

type EntryGridAt = { row: string; column: string }

type EntryGridPlace = "above" | "below"

type EntryGridOrderDetails = { reason: "drag" | "move-key" | "imperative" }

type EntryGridController = {
  focusCell: (row: string, column?: string) => boolean
  moveRow: (row: string, index: number) => boolean
  rows: () => { value: string; label: string }[]
}

type EntryGridOptions = {
  /** Columns Enter visits, in order. Default: every cell. Arrows and Tab still reach the rest. */
  enterOrder?: string[]
  /** Before Enter moves. Return true when you handled it (say, an empty first cell ends the list). */
  onEnter?: (at: EntryGridAt, event: KeyboardEvent) => boolean | void
  /** Enter left the last cell of a row. Return true when you moved focus yourself. */
  onRowEnd?: (row: string, event: KeyboardEvent) => boolean | void
  /** A key went past the first or last row. */
  onEdge?: (edge: EntryGridEdge, at: EntryGridAt, event: KeyboardEvent) => void
  /** Row values in their order: the rows that can move. Rows left out (a spare blank row, a total) stay put. */
  order?: string[]
  /** A row was moved or dragged to a new place. Render the rows in this order. */
  onOrderChange?: (order: string[], details: EntryGridOrderDetails) => void
  /** Ctrl/Cmd+Enter (below) or Ctrl/Cmd+Shift+Enter (above). Focus the new row yourself. */
  onInsertRow?: (at: EntryGridAt, place: EntryGridPlace) => void
  /** Alt+Backspace or Alt+Delete on a row. */
  onRemoveRow?: (at: EntryGridAt) => void
  controller?: EntryGridController
}

const ROW = '[data-slot="entry-grid-row"]'
const CELL = '[data-slot="entry-grid-cell"]'
const HANDLE = '[data-slot="entry-grid-handle"]'
const CONTROL =
  'input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'

const visible = (el: HTMLElement) => el.getClientRects().length > 0

const controlOf = (cell: Element) =>
  Array.from(cell.querySelectorAll<HTMLElement>(CONTROL)).find(visible) ?? null

/** Cells a key can land on: not skipped, and holding a visible control. */
const cellsOf = (row: Element) =>
  Array.from(row.querySelectorAll<HTMLElement>(CELL)).filter(
    (cell) =>
      cell.closest(ROW) === row &&
      !cell.hasAttribute("data-skip") &&
      controlOf(cell) !== null
  )

const rowsOf = (root: Element) =>
  Array.from(root.querySelectorAll<HTMLElement>(ROW)).filter(
    (row) => row.closest('[data-slot="entry-grid"]') === root
  )

const columnOf = (cell: Element) => cell.getAttribute("data-column") ?? ""
const rowValueOf = (row: Element) => row.getAttribute("data-row") ?? ""

/** Caret position, or null for controls without a text caret (buttons, checkboxes). */
function caretOf(el: HTMLElement) {
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement))
    return null
  try {
    const start = el.selectionStart
    const end = el.selectionEnd
    if (start === null || end === null) return null
    // A fully selected cell (how keys land) counts as both ends, like a sheet.
    return { atStart: start === 0, atEnd: end === el.value.length }
  } catch {
    return null
  }
}

function enter(cell: HTMLElement) {
  const control = controlOf(cell)
  if (!control) return false
  control.focus({ preventScroll: true })
  control.scrollIntoView({ block: "nearest", inline: "nearest" })
  if (control instanceof HTMLInputElement && caretOf(control)) control.select()
  return true
}

const entryGrid = definePrimitive({
  name: "entry-grid",
  options: {
    enterOrder: "value",
    order: "value",
    onOrderChange: "callback",
    onInsertRow: "callback",
    onRemoveRow: "callback",
    onEnter: "callback",
    onRowEnd: "callback",
    onEdge: "callback",
    controller: "value",
  },
  state: (options: EntryGridOptions) => ({
    order: options.order ?? [],
    draft: null as ReorderDraft | null,
  }),
  live: ["draft"],
  sync: (options) =>
    options.order === undefined ? {} : { order: options.order },
  api: (context) => {
    const { options, store } = context
    const root = () => context.element("root")

    const labelOf = (row: string) =>
      findRow(row)?.getAttribute("aria-label") ?? undefined

    const reorder = createReorder(context, {
      slot: "row",
      key: "order",
      draft: "draft",
      label: labelOf,
      set: (value, details) => {
        const onOrderChange = options().onOrderChange
        if (!onOrderChange) return false
        store.set({ order: value })
        onOrderChange(value, { reason: details.reason })
        return true
      },
    })

    /** While a row moves, show the draft order with CSS `order`; the app renders the committed one. */
    function showDraft(el: HTMLElement) {
      const { draft } = store.get()
      const children = Array.from(el.children) as HTMLElement[]
      if (!draft) {
        for (const child of children) child.style.removeProperty("order")
        return
      }
      const moving = new Set(draft.order)
      const byRow = new Map(children.map((child) => [rowValueOf(child), child]))
      let next = 0
      const shown = children.map((child) =>
        moving.has(rowValueOf(child))
          ? (byRow.get(draft.order[next++]) ?? child)
          : child
      )
      shown.forEach((child, index) =>
        child.style.setProperty("order", String(index))
      )
    }

    /** Moving a row can make the browser drop focus from the input inside it: put it back. */
    function keepFocus() {
      const active = document.activeElement
      if (!(active instanceof HTMLElement)) return
      requestAnimationFrame(() => {
        if (document.activeElement !== active && active.isConnected) {
          active.focus({ preventScroll: true })
          active.scrollIntoView({ block: "nearest" })
        }
      })
    }

    const moveRow = (row: string, index: number) => {
      const { order } = store.get()
      if (!order.includes(row)) return false
      const to = Math.min(Math.max(index, 0), order.length - 1)
      if (to === order.indexOf(row)) return false
      keepFocus()
      return reorder.move(row, to)
    }

    const findRow = (value: string) =>
      rowsOf(root() ?? document.body).find((row) => rowValueOf(row) === value)

    const focusCell = (row: string, column?: string) => {
      const el = findRow(row)
      if (!el) return false
      const cells = cellsOf(el)
      const cell =
        (column && cells.find((item) => columnOf(item) === column)) || cells[0]
      return cell ? enter(cell) : false
    }

    const rows = () =>
      rowsOf(root() ?? document.body).map((row) => ({
        value: rowValueOf(row),
        label: (row.getAttribute("aria-label") ?? row.textContent ?? "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 80),
      }))

    /** The first cell of a row that Enter visits. */
    const enterCells = (row: Element) => {
      const order = options().enterOrder
      const cells = cellsOf(row)
      if (!order?.length) return cells
      return cells
        .filter((cell) => order.includes(columnOf(cell)))
        .sort((a, b) => order.indexOf(columnOf(a)) - order.indexOf(columnOf(b)))
    }

    const edge = (
      direction: EntryGridEdge,
      row: HTMLElement,
      cell: HTMLElement,
      event: KeyboardEvent
    ) => {
      const onEdge = options().onEdge
      if (!onEdge) return false
      onEdge(direction, { row: rowValueOf(row), column: columnOf(cell) }, event)
      return true
    }

    function vertical(
      rowEl: HTMLElement,
      cell: HTMLElement,
      delta: number,
      event: KeyboardEvent
    ) {
      const all = rowsOf(root()!)
      let index = all.indexOf(rowEl) + delta
      // Rows with nothing to focus (a section label, a read-only line) are passed over.
      while (all[index] && !cellsOf(all[index]).length) index += delta
      const target = all[index]
      if (!target) return edge(delta > 0 ? "down" : "up", rowEl, cell, event)
      const cells = cellsOf(target)
      const same = cells.find((item) => columnOf(item) === columnOf(cell))
      if (same) return enter(same)
      // That row lacks the column: the cell at the nearest position.
      const position = cellsOf(rowEl).indexOf(cell)
      return enter(cells[Math.min(position, cells.length - 1)])
    }

    function sideways(rowEl: HTMLElement, cell: HTMLElement, delta: number) {
      const cells = cellsOf(rowEl)
      const target = cells[cells.indexOf(cell) + delta]
      return target ? enter(target) : false
    }

    function onEnter(
      rowEl: HTMLElement,
      cell: HTMLElement,
      back: boolean,
      event: KeyboardEvent
    ) {
      const order = enterCells(rowEl)
      const all = cellsOf(rowEl)
      const from = all.indexOf(cell)
      // The next Enter cell after this one in the row (by order, or by position when
      // the current cell isn't in the order).
      const at = order.indexOf(cell)
      const next =
        at >= 0
          ? order[at + (back ? -1 : 1)]
          : back
            ? [...order].reverse().find((item) => all.indexOf(item) < from)
            : order.find((item) => all.indexOf(item) > from)
      if (next) return enter(next)

      const rows = rowsOf(root()!).filter((row) => enterCells(row).length)
      if (back) {
        const previous = rows[rows.indexOf(rowEl) - 1]
        const last = previous ? enterCells(previous).at(-1) : undefined
        return last ? enter(last) : false
      }
      if (options().onRowEnd?.(rowValueOf(rowEl), event)) return true
      const following = rows[rows.indexOf(rowEl) + 1]
      const first = following ? enterCells(following)[0] : undefined
      if (first) return enter(first)
      return edge("down", rowEl, cell, event)
    }

    function keydown(event: KeyboardEvent) {
      const el = root()
      const target = event.target as HTMLElement | null
      if (!el || !target || event.defaultPrevented || event.isComposing) return
      // A handle and a row that's picked up own their keys.
      if (target.closest(HANDLE) || store.get().draft) return
      const cell = target.closest<HTMLElement>(CELL)
      const rowEl = cell?.closest<HTMLElement>(ROW)
      if (!cell || !rowEl || !el.contains(rowEl)) return
      const at = { row: rowValueOf(rowEl), column: columnOf(cell) }
      const done = () => {
        event.preventDefault()
        event.stopPropagation()
      }

      if (event.altKey) {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
          const index = store.get().order.indexOf(at.row)
          if (index < 0) return
          done()
          moveRow(at.row, index + (event.key === "ArrowDown" ? 1 : -1))
          return
        }
        const onRemoveRow = options().onRemoveRow
        if (
          (event.key === "Backspace" || event.key === "Delete") &&
          onRemoveRow
        ) {
          done()
          onRemoveRow(at)
        }
        return
      }

      const onInsertRow = options().onInsertRow
      if (
        event.key === "Enter" &&
        (event.ctrlKey || event.metaKey) &&
        onInsertRow
      ) {
        done()
        onInsertRow(at, event.shiftKey ? "above" : "below")
        return
      }
      // An open popup in the cell (combobox list, menu) owns its keys.
      if (target.getAttribute("aria-expanded") === "true") return
      if (target instanceof HTMLSelectElement) return

      const mod = event.ctrlKey || event.metaKey
      const rtl = getComputedStyle(el).direction === "rtl"
      let moved = false

      if (mod && (event.key === "Home" || event.key === "End")) {
        const rows = rowsOf(el).filter((row) => cellsOf(row).length)
        const row = event.key === "Home" ? rows[0] : rows.at(-1)
        const cells = row ? cellsOf(row) : []
        const pick = event.key === "Home" ? cells[0] : cells.at(-1)
        moved = pick ? enter(pick) : false
      } else if (mod || (event.shiftKey && event.key !== "Enter")) {
        return
      } else if (event.key === "Enter") {
        // Buttons and multi-line text keep Enter.
        if (target instanceof HTMLTextAreaElement) return
        if (target instanceof HTMLButtonElement || target.role === "button")
          return
        if (options().onEnter?.(at, event)) return done()
        moved = onEnter(rowEl, cell, event.shiftKey, event)
        // Enter in a sheet never submits a form, even at the last cell.
        if (!moved) event.preventDefault()
      } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        if (target instanceof HTMLTextAreaElement) return
        moved = vertical(rowEl, cell, event.key === "ArrowDown" ? 1 : -1, event)
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const caret = caretOf(target)
        const forward = (event.key === "ArrowRight") !== rtl
        if (caret && !(forward ? caret.atEnd : caret.atStart)) return
        moved = sideways(rowEl, cell, forward ? 1 : -1)
      } else {
        return
      }

      if (moved) {
        event.preventDefault()
        // Stop the cell's own handler (a closed combobox opening on ArrowDown, and so on).
        event.stopPropagation()
      }
    }

    return {
      focusCell,
      moveRow,
      rows,
      internal: { keydown, reorder, showDraft },
    }
  },
  slots: (slot) => ({
    root: slot({
      role: "grid",
      keys: {
        none: "The grid listens in the capture phase (see bind), so the inputs inside cells keep their own keydown.",
      },
      // Capture phase, so the grid moves before a cell's own key handler runs.
      bind: (el, { api, store }) => {
        const listener = (event: Event) =>
          api.internal.keydown(event as KeyboardEvent)
        el.addEventListener("keydown", listener, true)
        let draft = store.get().draft
        const stop = store.subscribe(() => {
          if (store.get().draft === draft) return
          draft = store.get().draft
          api.internal.showDraft(el)
        })
        return () => {
          stop()
          el.removeEventListener("keydown", listener, true)
        }
      },
    }),
    head: slot({ role: "row" }),
    column: slot<{ value?: string }>({
      role: "columnheader",
      props: { value: "string" },
    }),
    row: slot<{ value: string; fixed?: boolean }>({
      role: "row",
      props: { value: "string", fixed: "boolean" },
      attrs: (_state, { props }) => ({
        "data-row": props.value,
        "data-fixed": props.fixed ? "" : undefined,
      }),
      live: live((state, { key, api }) => ({
        "data-moving": api.internal.reorder.moving(state, key) ? "" : undefined,
        "data-dragging": api.internal.reorder.dragging(state, key)
          ? ""
          : undefined,
      })),
      bind: (el, part) =>
        part.props.fixed ? undefined : part.api.internal.reorder.bind(el, part),
    }),
    // Drags its row, or moves it from the keyboard: Space picks it up, arrows move, Space drops.
    handle: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (_state, { props }) => ({
        "aria-roledescription": "drag handle",
        "data-row": props.value,
      }),
      on: {
        pointerdown: (event, { api, props }) =>
          api.internal.reorder.pointerdown(event as PointerEvent, props.value),
        keydown: (event, { api, props }) => {
          if (api.internal.reorder.keydown(event as KeyboardEvent, props.value))
            event.preventDefault()
        },
      },
    }),
    cell: slot<{ value?: string; column: string; skip?: boolean }>({
      role: "gridcell",
      focus: { none: "The input or button inside the cell takes focus." },
      props: { value: "string", column: "string", skip: "boolean" },
      attrs: (_state, { props }) => ({
        "data-column": props.column,
        "data-skip": props.skip ? "" : undefined,
      }),
    }),
  }),
  agent: {
    actions: ["focusCell", "moveRow"],
    items: (api) => api.rows(),
  },
})

function createEntryGridController() {
  return createController<EntryGridController>()
}

type EntryGridSlot = SlotName<typeof entryGrid>

type EntryGridPartProps<S extends EntryGridSlot> = PropsOf<
  typeof entryGrid,
  S
> &
  Omit<
    PartProps<"div", StateOf<typeof entryGrid, S>>,
    keyof PropsOf<typeof entryGrid, S>
  >

type EntryGridRootProps = OptionsOf<typeof entryGrid> &
  Omit<
    PartProps<"div", StateOf<typeof entryGrid, "root">>,
    keyof OptionsOf<typeof entryGrid>
  >

const Parts = createParts(entryGrid, {
  root: "div",
  head: "div",
  column: "div",
  row: "div",
  cell: "div",
  handle: "button",
})

type ClassName<S> = string | ((state: S) => string | undefined) | undefined

const withClass = <S,>(className: ClassName<S>, base: string) =>
  typeof className === "function"
    ? (state: S) => cn(base, className(state))
    : cn(base, className)

/**
 * Sheet look: inputs (and input groups, like a combobox) inside cells lose their own
 * border, fill and ring. The focused cell gets a selection box drawn over the grid
 * lines, like a spreadsheet, and a cell with an error (`aria-invalid` inside) a tint and red box. `sheet="md"` keeps normal inputs on phones.
 */
const sheetAlways =
  "[&_[data-slot=entry-grid-cell]_:is(input,[data-slot=input-group])]:rounded-none! [&_[data-slot=entry-grid-cell]_:is(input,[data-slot=input-group])]:border-transparent! [&_[data-slot=entry-grid-cell]_:is(input,[data-slot=input-group])]:bg-transparent! [&_[data-slot=entry-grid-cell]_:is(input,[data-slot=input-group])]:shadow-none! [&_[data-slot=entry-grid-cell]_:is(input,[data-slot=input-group])]:ring-0! [&_[data-slot=entry-grid-cell]_:is(input,[data-slot=input-group])]:outline-none! [&_[data-slot=entry-grid-cell]:has([aria-invalid=true])]:bg-destructive/8 [&_[data-slot=entry-grid-cell]:has([aria-invalid=true])]:after:pointer-events-none [&_[data-slot=entry-grid-cell]:has([aria-invalid=true])]:after:absolute [&_[data-slot=entry-grid-cell]:has([aria-invalid=true])]:after:-inset-px [&_[data-slot=entry-grid-cell]:has([aria-invalid=true])]:after:z-10 [&_[data-slot=entry-grid-cell]:has([aria-invalid=true])]:after:border [&_[data-slot=entry-grid-cell]:has([aria-invalid=true])]:after:border-destructive/70 [&_[data-slot=entry-grid-cell]:focus-within]:after:pointer-events-none [&_[data-slot=entry-grid-cell]:focus-within]:after:absolute [&_[data-slot=entry-grid-cell]:focus-within]:after:-inset-px [&_[data-slot=entry-grid-cell]:focus-within]:after:z-10 [&_[data-slot=entry-grid-cell]:focus-within]:after:border-[1.5px] [&_[data-slot=entry-grid-cell]:focus-within]:after:border-ring [&_[data-slot=entry-grid-cell]:has([aria-invalid=true]):focus-within]:after:border-destructive"

const sheetMd =
  "md:[&_[data-slot=entry-grid-cell]_:is(input,[data-slot=input-group])]:rounded-none! md:[&_[data-slot=entry-grid-cell]_:is(input,[data-slot=input-group])]:border-transparent! md:[&_[data-slot=entry-grid-cell]_:is(input,[data-slot=input-group])]:bg-transparent! md:[&_[data-slot=entry-grid-cell]_:is(input,[data-slot=input-group])]:shadow-none! md:[&_[data-slot=entry-grid-cell]_:is(input,[data-slot=input-group])]:ring-0! md:[&_[data-slot=entry-grid-cell]_:is(input,[data-slot=input-group])]:outline-none! md:[&_[data-slot=entry-grid-cell]:has([aria-invalid=true])]:bg-destructive/8 md:[&_[data-slot=entry-grid-cell]:has([aria-invalid=true])]:after:pointer-events-none md:[&_[data-slot=entry-grid-cell]:has([aria-invalid=true])]:after:absolute md:[&_[data-slot=entry-grid-cell]:has([aria-invalid=true])]:after:-inset-px md:[&_[data-slot=entry-grid-cell]:has([aria-invalid=true])]:after:z-10 md:[&_[data-slot=entry-grid-cell]:has([aria-invalid=true])]:after:border md:[&_[data-slot=entry-grid-cell]:has([aria-invalid=true])]:after:border-destructive/70 md:[&_[data-slot=entry-grid-cell]:focus-within]:after:pointer-events-none md:[&_[data-slot=entry-grid-cell]:focus-within]:after:absolute md:[&_[data-slot=entry-grid-cell]:focus-within]:after:-inset-px md:[&_[data-slot=entry-grid-cell]:focus-within]:after:z-10 md:[&_[data-slot=entry-grid-cell]:focus-within]:after:border-[1.5px] md:[&_[data-slot=entry-grid-cell]:focus-within]:after:border-ring md:[&_[data-slot=entry-grid-cell]:has([aria-invalid=true]):focus-within]:after:border-destructive"

function EntryGridRoot({
  className,
  sheet = true,
  ...props
}: EntryGridRootProps & {
  /** Sheet-style cells: `true` everywhere, `"md"` from tablet up, `false` to style cells yourself. */
  sheet?: boolean | "md"
}) {
  return (
    <Parts.Root
      {...props}
      data-sheet={sheet === false ? undefined : String(sheet)}
      className={withClass(
        className,
        cn("text-sm", sheet === true && sheetAlways, sheet === "md" && sheetMd)
      )}
    />
  )
}

function EntryGridHead({ className, ...props }: EntryGridPartProps<"head">) {
  return (
    <Parts.Head
      {...props}
      className={withClass(
        className,
        "text-xs font-medium text-muted-foreground"
      )}
    />
  )
}

function EntryGridColumn({
  className,
  ...props
}: EntryGridPartProps<"column">) {
  // Each part needs its own key; columns and cells have no natural one.
  const key = React.useId()
  return (
    <Parts.Column value={key} {...props} className={withClass(className, "")} />
  )
}

function EntryGridRow({ className, ...props }: EntryGridPartProps<"row">) {
  return (
    <Parts.Row
      {...props}
      className={withClass(
        className,
        cn(
          "transition-colors duration-150 focus-within:bg-muted/40 motion-reduce:transition-none",
          // The row under the pointer follows it; a row moved by keys is marked.
          "data-dragging:relative data-dragging:z-20 data-dragging:translate-y-(--drag-y) data-dragging:bg-card data-dragging:shadow-lg data-dragging:transition-none data-moving:bg-muted/60"
        )
      )}
    />
  )
}

function EntryGridCell({ className, ...props }: EntryGridPartProps<"cell">) {
  const key = React.useId()
  return (
    <Parts.Cell
      value={key}
      {...props}
      className={withClass(className, "relative min-w-0 focus-within:z-10")}
    />
  )
}

function EntryGridHandle({
  className,
  ...props
}: PropsOf<typeof entryGrid, "handle"> &
  Omit<
    PartProps<"button", StateOf<typeof entryGrid, "handle">>,
    keyof PropsOf<typeof entryGrid, "handle">
  >) {
  return (
    <Parts.Handle
      type="button"
      {...props}
      className={withClass(
        className,
        "cursor-grab touch-none outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
      )}
    />
  )
}

const EntryGrid = Object.assign(EntryGridRoot, {
  Head: EntryGridHead,
  Column: EntryGridColumn,
  Row: EntryGridRow,
  Cell: EntryGridCell,
  Handle: EntryGridHandle,
})

export {
  createEntryGridController,
  EntryGrid,
  EntryGridCell,
  EntryGridColumn,
  EntryGridHandle,
  EntryGridHead,
  EntryGridRow,
  entryGrid as entryGridPrimitive,
}
export type {
  EntryGridAt,
  EntryGridController,
  EntryGridEdge,
  EntryGridOrderDetails,
  EntryGridOptions,
  EntryGridPlace,
}
