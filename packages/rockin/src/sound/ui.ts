import { getSoundSettings } from "./context"
import type { PlayOptions, Sound } from "./engine"

/**
 * Plays a rockin component's built-in feedback sound. `enabled` is the
 * component's `sound` prop: true or false forces it, undefined follows the
 * page-wide `ui` setting (on under rockin's Layout).
 */
export function playUiSound(
  sound: Sound,
  enabled?: boolean,
  options?: PlayOptions
) {
  if (enabled ?? getSoundSettings().ui) sound.play(options)
}
