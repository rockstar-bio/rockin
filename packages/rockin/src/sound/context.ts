// One AudioContext for every synthesized sound on the page. Browsers cap
// concurrent contexts, so all sounds share this one. It is created on the
// first play (inside a user gesture) and kept for the page's lifetime.
//
// Every sound connects to `audioOutput()` rather than the context's
// destination, so the page-wide volume and mute from `setSoundSettings`
// reach all of them in one place, inside or outside React.

type AudioContextCtor = typeof AudioContext

export interface SoundSettings {
  enabled: boolean
  volume: number
  ui: boolean
}

let context: AudioContext | null = null
let master: GainNode | null = null
let settings: SoundSettings = { enabled: true, volume: 1, ui: false }
const listeners = new Set<() => void>()

/** Current page-wide sound settings. */
export function getSoundSettings(): SoundSettings {
  return settings
}

/** Changes the page-wide mute and volume for every sound. */
export function setSoundSettings(next: Partial<SoundSettings>) {
  const volume = Math.min(1, Math.max(0, next.volume ?? settings.volume))
  const enabled = next.enabled ?? settings.enabled
  const ui = next.ui ?? settings.ui
  if (
    volume === settings.volume &&
    enabled === settings.enabled &&
    ui === settings.ui
  )
    return
  settings = { enabled, volume, ui }
  if (master) master.gain.value = volume
  // Deferred, so a provider can apply settings while rendering without
  // updating other components mid-render. Snapshots read `settings` directly.
  queueMicrotask(() => {
    for (const listener of listeners) listener()
  })
}

/** Subscribes to settings changes; returns the unsubscribe function. */
export function subscribeSoundSettings(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * The shared context, created on first call and resumed if suspended. Null
 * during SSR, in browsers without Web Audio, and while sounds are muted or at
 * zero volume.
 */
export function getAudioContext(): AudioContext | null {
  if (!settings.enabled || settings.volume <= 0) return null
  if (!context) {
    if (typeof window === "undefined") return null
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: AudioContextCtor })
        .webkitAudioContext
    if (!Ctor) return null
    context = new Ctor()
  }
  // Browsers may refuse outside a user gesture; a later call from a pointer
  // or key handler finds it running.
  if (context.state === "suspended")
    void context.resume().catch(() => undefined)
  return context
}

/** The node every sound connects to: the page-wide volume, then the speakers. */
export function audioOutput(ctx: AudioContext): AudioNode {
  if (master?.context !== ctx) {
    master = ctx.createGain()
    master.gain.value = settings.volume
    master.connect(ctx.destination)
  }
  return master
}
