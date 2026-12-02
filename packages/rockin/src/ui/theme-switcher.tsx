"use client"
import { Display, Moon, Sun } from "@gravity-ui/icons"
import { cn } from "cn"

import { switchSound } from "../sound/sounds/switch"
import { toggleOffSound, toggleOnSound } from "../sound/sounds/toggle"
import { playUiSound } from "../sound/ui"
import { useTheme } from "../theme"
import { Tabs } from "./tabs"

// Light switches on, dark switches off, system is a neutral click.
const THEME_SOUNDS = {
  light: toggleOnSound,
  system: switchSound,
  dark: toggleOffSound,
} as const

// Each icon moves as its tab becomes selected, and back as it's left.
const THEMES = [
  { label: "Light", value: "light", icon: Sun, motion: "[[data-selected]_&]:rotate-180" },
  { label: "System", value: "system", icon: Display, motion: "[[data-selected]_&]:scale-115" },
  { label: "Dark", value: "dark", icon: Moon, motion: "[[data-selected]_&]:-rotate-25" },
] as const

const iconMotion =
  "transition-[rotate,scale] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none"

type ThemeSwitcherProps = Omit<
  Parameters<typeof Tabs>[0],
  "value" | "defaultValue" | "onValueChange" | "children"
> & {
  /** Plays a switch sound on change. Defaults to the page-wide `ui` setting. */
  sound?: boolean
}

export function ThemeSwitcher({
  variant = "ghost",
  sound,
  ...props
}: ThemeSwitcherProps) {
  const { theme, setTheme } = useTheme()

  return (
    <Tabs
      variant={variant}
      value={theme}
      onValueChange={(value) => {
        if (!value) return
        setTheme(value)
        const effect = THEME_SOUNDS[value as keyof typeof THEME_SOUNDS]
        if (effect) playUiSound(effect, sound)
      }}
      {...props}
    >
      <Tabs.List aria-label="Theme" className="border">
        {THEMES.map(({ label, value, icon: Icon, motion }) => (
          <Tabs.Tab
            key={value}
            value={value}
            aria-label={label}
            className="px-1.5"
          >
            <Tabs.Icon>
              <Icon className={cn(iconMotion, motion)} />
            </Tabs.Icon>
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </Tabs>
  )
}
