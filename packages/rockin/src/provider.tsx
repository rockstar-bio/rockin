"use client"

import * as React from "react"

import { useFullscreen } from "#hooks/useFullscreen"
import { useNative } from "#hooks/useNative"

import { TooltipProvider } from "#components/tooltip"
import { usePreference } from "@ui-sdk/react/preferences"
import { useShortcut } from "@ui-sdk/react/shortcuts"
import { GooeyToaster } from "goey-toast"
import { preferencesScript } from "#lib/preferences"
import { TopLoader } from "./loader"
import { setSoundSettings } from "./sound/context"
import { toggleOffSound, toggleOnSound } from "./sound/sounds/toggle"
import { playUiSound } from "./sound/ui"
import {
  PreferencesProvider,
  usePreferences,
  useSoundPreference,
  useTheme,
} from "./theme"

export const browserThemeColors = {
  light: "#ffffff",
  dark: "#000000",
} as const

export type BrowserTheme = keyof typeof browserThemeColors
export type BrowserThemeColors = Record<BrowserTheme, string>
export type ClientProviderProps = {
  children?: React.ReactNode
  cookie?: string | null
  light?: string
  dark?: string
  fullscreen?: boolean
  sound?: boolean
}

function BrowserChrome({ light, dark }: BrowserThemeColors) {
  const { colorScheme } = usePreferences()
  const { value, resolved } = usePreference(colorScheme)

  React.useEffect(() => {
    if (resolved === "unknown") return
    const style = resolved === "dark" ? "black-translucent" : "default"
    for (const meta of document.head.querySelectorAll<HTMLMetaElement>(
      'meta[name="apple-mobile-web-app-status-bar-style"]'
    ))
      meta.content = style
    window.dispatchEvent(
      new CustomEvent("rockin:theme-change", { detail: { theme: resolved } })
    )
  }, [resolved])

  return (
    <>
      {value === "system" ? (
        <>
          <meta
            name="theme-color"
            media="(prefers-color-scheme: light)"
            content={light}
          />
          <meta
            name="theme-color"
            media="(prefers-color-scheme: dark)"
            content={dark}
          />
        </>
      ) : (
        <meta name="theme-color" content={value === "dark" ? dark : light} />
      )}
      <style href={`rockin-chrome-${light}-${dark}`} precedence="default">
        {`:root{background-color:light-dark(${light},${dark})}`}
      </style>
    </>
  )
}

// The server copy runs before first paint. A client-created copy never runs, and
// React warns about it unless its type marks it as data, e.g. after a root re-render.
export function PreferencesScript({ cookie }: { cookie: string }) {
  return (
    <script
      suppressHydrationWarning
      type={typeof window === "undefined" ? undefined : "text/plain"}
      dangerouslySetInnerHTML={{ __html: preferencesScript(cookie) }}
    />
  )
}

export function ClientProvider({
  children,
  light = browserThemeColors.light,
  dark = browserThemeColors.dark,
  fullscreen = true,
  sound = true,
  cookie,
}: ClientProviderProps) {
  return (
    <TooltipProvider>
      <PreferencesProvider cookie={cookie}>
        <TopLoader>
          <AppToaster />
          <AppStatusBarBackground />
          <BrowserChrome light={light} dark={dark} />
          <SoundSync ui={sound} />
          <ThemeHotkey />
          {fullscreen ? <FullscreenHotkey /> : null}
          {children}
        </TopLoader>
      </PreferencesProvider>
    </TooltipProvider>
  )
}

function AppToaster() {
  const { resolvedTheme } = useTheme()
  const toasterTheme = resolvedTheme === "dark" ? "dark" : "light"

  return (
    <GooeyToaster
      key={toasterTheme}
      theme={toasterTheme}
      position="bottom-right"
      closeButton="top-left"
    />
  )
}

function AppStatusBarBackground() {
  return (
    <div
      aria-hidden
      className="fixed inset-x-0 top-0 z-50 hidden h-(--app-safe-top) bg-background/80 backdrop-blur-xl standalone:block native:block"
    />
  )
}

/**
 * Keeps `rockin/sound` in step with the app's `sound` prop and the person's
 * saved choice. Applied while rendering; it only changes the store when one
 * of them changes, and the store tells listeners a microtask later.
 */
function SoundSync({ ui }: { ui: boolean }) {
  const { sound } = useSoundPreference()
  setSoundSettings({ enabled: sound, ui })
  return null
}

function ThemeHotkey() {
  const { resolvedTheme, setTheme } = useTheme()

  useShortcut(
    "d",
    () => {
      const dark = resolvedTheme === "dark"
      setTheme(dark ? "light" : "dark")
      playUiSound(dark ? toggleOnSound : toggleOffSound)
    },
    { description: "Toggle dark mode" }
  )

  return null
}

function FullscreenHotkey() {
  const isNative = useNative()
  const { toggleFullscreen } = useFullscreen()

  useShortcut(isNative ? null : "f", () => void toggleFullscreen(), {
    description: "Toggle full screen",
  })

  return null
}
