import type { PlayOptions, Sound } from "./engine"

import { bellSound } from "./sounds/bell"
import { bubbleSound } from "./sounds/bubble"
import { burstSound } from "./sounds/burst"
import { buzzSound } from "./sounds/buzz"
import { cameraSound } from "./sounds/camera"
import { checkSound } from "./sounds/check"
import { chimeSound } from "./sounds/chime"
import { closeSound } from "./sounds/close"
import { coinSound } from "./sounds/coin"
import { collapseSound } from "./sounds/collapse"
import { connectSound } from "./sounds/connect"
import { copySound } from "./sounds/copy"
import { deleteSound } from "./sounds/delete"
import { disconnectSound } from "./sounds/disconnect"
import { dismissSound } from "./sounds/dismiss"
import { dockSound } from "./sounds/dock"
import { dropSound } from "./sounds/drop"
import { errorSound } from "./sounds/error"
import { expandSound } from "./sounds/expand"
import { heartSound } from "./sounds/heart"
import { liftSound } from "./sounds/lift"
import { lockSound } from "./sounds/lock"
import { navigateSound } from "./sounds/navigate"
import { notifySound } from "./sounds/notify"
import { openSound } from "./sounds/open"
import { pingSound } from "./sounds/ping"
import { popSound } from "./sounds/pop"
import { pressSound } from "./sounds/press"
import { receiveSound } from "./sounds/receive"
import { refreshSound } from "./sounds/refresh"
import { revealSound } from "./sounds/reveal"
import { selectSound } from "./sounds/select"
import { sendSound } from "./sounds/send"
import { shutterSound } from "./sounds/shutter"
import { snapSound } from "./sounds/snap"
import { starSound } from "./sounds/star"
import { successSound } from "./sounds/success"
import { swipeSound } from "./sounds/swipe"
import { switchSound } from "./sounds/switch"
import { tapSound } from "./sounds/tap"
import { tickSound } from "./sounds/tick"
import { timerSound } from "./sounds/timer"
import { toggleOnSound, toggleOffSound } from "./sounds/toggle"
import { trashSound } from "./sounds/trash"
import { typeSound } from "./sounds/type"
import { unlockSound } from "./sounds/unlock"
import { warningSound } from "./sounds/warning"
import { whisperSound } from "./sounds/whisper"

export {
  bellSound,
  burstSound,
  bubbleSound,
  cameraSound,
  chimeSound,
  checkSound,
  coinSound,
  collapseSound,
  connectSound,
  deleteSound,
  buzzSound,
  disconnectSound,
  dropSound,
  closeSound,
  dismissSound,
  liftSound,
  expandSound,
  errorSound,
  openSound,
  copySound,
  navigateSound,
  lockSound,
  receiveSound,
  dockSound,
  popSound,
  pingSound,
  sendSound,
  heartSound,
  revealSound,
  refreshSound,
  successSound,
  notifySound,
  tickSound,
  shutterSound,
  pressSound,
  typeSound,
  snapSound,
  swipeSound,
  selectSound,
  starSound,
  switchSound,
  timerSound,
  tapSound,
  toggleOnSound,
  toggleOffSound,
  warningSound,
  unlockSound,
  trashSound,
  whisperSound,
}

/** Every sound by short name, for `playSound("success")` and `useSound("tap")`. */
export const sounds = {
  bell: bellSound,
  bubble: bubbleSound,
  camera: cameraSound,
  burst: burstSound,
  buzz: buzzSound,
  check: checkSound,
  coin: coinSound,
  chime: chimeSound,
  connect: connectSound,
  collapse: collapseSound,
  delete: deleteSound,
  close: closeSound,
  dismiss: dismissSound,
  disconnect: disconnectSound,
  drop: dropSound,
  error: errorSound,
  copy: copySound,
  lock: lockSound,
  expand: expandSound,
  lift: liftSound,
  ping: pingSound,
  open: openSound,
  dock: dockSound,
  navigate: navigateSound,
  receive: receiveSound,
  heart: heartSound,
  refresh: refreshSound,
  pop: popSound,
  notify: notifySound,
  send: sendSound,
  shutter: shutterSound,
  press: pressSound,
  swipe: swipeSound,
  reveal: revealSound,
  success: successSound,
  select: selectSound,
  timer: timerSound,
  tick: tickSound,
  star: starSound,
  unlock: unlockSound,
  snap: snapSound,
  type: typeSound,
  tap: tapSound,
  switch: switchSound,
  whisper: whisperSound,
  toggleOn: toggleOnSound,
  toggleOff: toggleOffSound,
  trash: trashSound,
  warning: warningSound,
} as const

/** Short name of a built-in sound, like "tap" or "success". */
export type SoundName = keyof typeof sounds

/**
 * Plays a built-in sound by name, or any `Sound` from `defineSound`. Silent
 * during SSR and while sounds are muted. Call it from an event handler.
 */
export function playSound(sound: SoundName | Sound, options?: PlayOptions) {
  ;(typeof sound === "string" ? sounds[sound] : sound).play(options)
}
