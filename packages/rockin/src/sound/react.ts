import { useCallback, useSyncExternalStore } from "react"

import { sounds, type SoundName } from "./catalog"
import {
  getSoundSettings,
  setSoundSettings,
  subscribeSoundSettings,
  type SoundSettings,
} from "./context"
import type { PlayOptions, Sound } from "./engine"

const serverSettings: SoundSettings = { enabled: true, volume: 1, ui: false }

/**
 * The page-wide sound settings and their setter, for a mute toggle or a
 * volume slider. Every sound follows them, inside or outside React.
 */
export function useSoundSettings() {
  const settings = useSyncExternalStore(
    subscribeSoundSettings,
    getSoundSettings,
    () => serverSettings
  )
  return [settings, setSoundSettings] as const
}

export interface UseSoundOptions {
  /** False makes `play` do nothing, for a component's `sound` prop. */
  enabled?: boolean
  /** 0 to 1 for this sound, on top of the page-wide volume. */
  volume?: number
}

/**
 * A `play()` for one sound, by name or a `Sound` from `defineSound`. It does
 * nothing while disabled or muted. Call it from an event handler.
 */
export function useSound(
  sound: SoundName | Sound,
  { enabled = true, volume = 1 }: UseSoundOptions = {}
) {
  const resolved = typeof sound === "string" ? sounds[sound] : sound
  return useCallback(
    (options?: PlayOptions) => {
      if (!enabled || volume <= 0) return
      resolved.play({ ...options, volume: (options?.volume ?? 1) * volume })
    },
    [resolved, enabled, volume]
  )
}
