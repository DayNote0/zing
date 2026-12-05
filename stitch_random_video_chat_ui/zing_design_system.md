---
name: "Zing Design System"
description: "Warm, energetic, and trustworthy mobile design system for Zing—a live 1-on-1 video chat and global social discovery app."
---

## Overview

Zing is a live video discovery and 1-on-1 social matching app built for warm, friendly, and spontaneous face-to-face conversations across languages and cultures. The interface pairs a clean off-white Light Mode canvas (`#FAFAFA`) and pure white cards (`#FFFFFF`) with vibrant coral-red actions (`#FF5A5F`), warm amber highlights (`#FFB400`), and crisp charcoal typography (`#222222` and `#717171`). Soft pill controls and generous rounded bento cards keep the experience approachable, energetic, and uncluttered on mobile screens.

## Colors

The palette centers on a warm, friendly coral-red primary (`#FF5A5F` for match, call, and primary CTAs) paired with warm amber (`#FFB400` for coins, premium features, and stars) over a clean off-white Light Mode canvas (`#FAFAFA`) and pure white elevated cards (`#FFFFFF`). Primary text uses deep charcoal (`#222222`) and secondary metadata uses medium gray (`#717171`).

- **Primary:** Drives core video-matching CTAs ("Tap to Start Video Chat", "Sign In", "Create Account") and active tab states.
- **Secondary:** Highlights coins, premium features, verified stars, and active filter chips.
- **Tertiary:** Reserved for online status indicators and secondary discovery tags.
- **Error:** Used strictly for form validation errors, safety warnings, and destructive actions.

```yaml
colors:
  light:
    primary: "#DC3540"
    on-primary: "#FFFFFF"
    primary-container: "#C82E37"
    on-primary-container: "#FFFFFF"
    secondary: "#FFB400"
    on-secondary: "#222222"
    secondary-container: "#FFEED9"
    on-secondary-container: "#281900"
    tertiary: "#006C4C"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#BDFFDE"
    on-tertiary-container: "#002115"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#410002"
    background: "#FAFAFA"
    on-background: "#222222"
    surface: "#FAFAFA"
    surface-dim: "#E3E2E2"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FFFFFF"
    surface-container: "#F2F0F0"
    surface-container-high: "#E8E6E6"
    surface-container-highest: "#DFDDDD"
    on-surface: "#222222"
    surface-variant: "#F2F0F0"
    on-surface-variant: "#6D6D6D"
    outline: "#6E6E6E"
    outline-variant: "#E3E2E2"
    inverse-surface: "#222222"
    inverse-on-surface: "#FAFAFA"
    inverse-primary: "#FFB3B0"
  dark:
    primary: "#FF8887"
    on-primary: "#410007"
    primary-container: "#D83E46"
    on-primary-container: "#070707"
    secondary: "#FFBA35"
    on-secondary: "#281900"
    secondary-container: "#5F4100"
    on-secondary-container: "#FFEED9"
    tertiary: "#59DDAA"
    on-tertiary: "#002115"
    tertiary-container: "#005139"
    on-tertiary-container: "#BDFFDE"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#1B1C1C"
    on-background: "#F2F0F0"
    surface: "#1B1C1C"
    surface-dim: "#1B1C1C"
    surface-bright: "#303031"
    surface-container-lowest: "#121212"
    surface-container-low: "#222222"
    surface-container: "#2A2A2A"
    surface-container-high: "#333333"
    surface-container-highest: "#3E3E3E"
    on-surface: "#F2F0F0"
    surface-variant: "#303031"
    on-surface-variant: "#C7C6C6"
    outline: "#919090"
    outline-variant: "#464747"
    inverse-surface: "#FAFAFA"
    inverse-on-surface: "#222222"
    inverse-primary: "#FF5A5F"
```

## Typography

Zing pairs **Alatsi**—a punchy geometric display sans-serif—for headlines and screen titles with **Instrument Sans** for crisp, legible mobile body copy, form labels, and filter chips, plus **Source Code Pro** for handles, gem counts, and live user metrics. Every level above 32px defines a `-mobile` counterpart for 390px mobile viewports.

```yaml
typography:
  display-lg:
    fontFamily: "Alatsi"
    fontSize: 40px
    fontWeight: 400
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Alatsi"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Alatsi"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Alatsi"
    fontSize: 22px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Mobile screens target a `390px` viewport using a single-column fluid grid with `16px` horizontal page margins and `12px`–`16px` card gutters. A strict `4px` base unit (`4px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px`) governs both internal component padding and vertical section rhythm. Persistent bottom navigation and floating match bars reserve matching bottom scroll padding (`96px`–`112px`) so content never hides behind docked controls.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

Zing uses **Tonal Layers** paired with **Low-Contrast Outlines** (`1px` `outline-variant` borders) instead of heavy drop shadows. Elevated cards sit on `surface-container-lowest` (`#FFFFFF`) over a `surface` (`#FFF8F5`) canvas, while secondary groupings (filter trays, stats strips, input wells) step into `surface-container-low` (`#FFF1E9`) or `surface-container` (`#FDEADE`). Docked bottom bars use a crisp top hairline border and subtle ambient tint.

## Shapes

The **Soft Pill & Bento** shape language pairs generous `20px` rounded bento cards with `9999px` pill-shaped buttons, search bars, and filter chips. Nested elements step their radius down (e.g., `12px`–`16px` media thumbnails inside `20px` cards).

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel immediate and tactile. Button presses, filter chip toggles, and tab switches settle within `120ms` using an ease-out curve. Modals, filter sheets, and profile drawers enter over `240ms` with deceleration and exit over `160ms`. Nothing loops purely for decoration; only `transform`, `opacity`, and color properties animate, honoring `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Fast, friendly, and upbeat without sounding robotic or overly formal ("Pick your vibe, go live", "42,810 people online now"). Avoid corporate jargon or cliché buzzwords.
- **Capitalisation:** Sentence case for headings, labels, and helper copy; concise action-oriented phrases for buttons ("Start Video Match", "Sign In", "Create Account", "Edit Profile").
- **Terminology:** Use "Video Match" for live random pairing, "Gems" for in-app currency, "Vibes" or "Interests" for topic tags, and "Verified" for identity-checked profiles.
- **Numbers & handles:** Use `tabular-nums` for live online counts, gem balances, match counts, and follower metrics. Handles start with `@` in lowercase.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Avatar** → `@components/avatar.html` — `avatar-image`, `avatar-editable`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
