# SendByCloud — Design System & Component Guide

> **Purpose:** This document is the single source of truth for every visual and interactive element in the SBC app. When building or redesigning any component, **always follow this guide exactly**. Never invent new button sizes, colours, or styles that are not listed here.

---

## Table of Contents
1. [Brand Colors](#1-brand-colors)
2. [CSS Custom Properties (Tokens)](#2-css-custom-properties-tokens)
3. [Typography](#3-typography)
4. [Spacing & Sizing](#4-spacing--sizing)
5. [Border Radius](#5-border-radius)
6. [Shadows](#6-shadows)
7. [Buttons](#7-buttons)
8. [Inputs & Forms](#8-inputs--forms)
9. [Cards & Modals](#9-cards--modals)
10. [Icons](#10-icons)
11. [Dark Mode Rules](#11-dark-mode-rules)
12. [Animation Guidelines](#12-animation-guidelines)
13. [Component Patterns](#13-component-patterns)
14. [What NOT To Do](#14-what-not-to-do)

---

## 1. Brand Colors

These are the **only** approved brand colours. Do not substitute with ad-hoc hex values.

| Role | Light Mode | Dark Mode |
|---|---|---|
| **Primary (Brand Blue)** | `#2e3d8e` | `#2e3d8e` |
| **Primary Hover** | `#1f295e` | `#1f295e` |
| **Primary Alt (Bright Blue)** | `#2B4ECC` | `#2B4ECC` |
| **Primary Alt Hover** | `#1E3BA8` | `#1E3BA8` |
| **Primary Light (link/accent)** | `#4f6dff` | `#9fb0ff` |
| **Brand Link** | `#2e3d8e` | `#7C9EFF` |
| **Success / Green** | `#0e9974` | `#4fe0b0` |
| **Warning / Orange** | `#e0653c` | `#ff9166` |
| **Error / Red** | `#EF4444` | `#f87171` |
| **Sky Blue (icon accent)** | `#38bdf8` | `#38bdf8` |

### Text Colors

| Role | Light Mode | Dark Mode |
|---|---|---|
| **Strong / Heading** | `#181b3d` | `#f3f5ff` |
| **Body text** | `#6d7591` | `#a3abce` |
| **Muted / Subtext** | `#7a8197` | `#9aa3c4` |
| **Nav text** | `#5b6275` | `#a3abce` |
| **Label** | `#3a4166` | `#c5cce2` |
| **Card heading** | `#1c2147` | `#f3f5ff` |
| **Card subtext** | `#7681a3` | `#aab2d0` |
| **Gray 900 (primary text)** | `#0F172A` | `#ffffff` |
| **Gray 700** | `#374151` | `#e4e4e7` |
| **Gray 500** | `#6b7280` | `#9ca3af` |
| **Gray 400** | `#9CA3AF` | `#71717a` |

---

## 2. CSS Custom Properties (Tokens)

All tokens are defined in `src/index.css` and switch automatically between light and dark modes. **Always use these tokens instead of raw hex values wherever possible.**

```css
/* Backgrounds */
--sbc-bg            /* Page gradient background */
--sbc-card-bg       /* Card / modal background */
--sbc-fbg           /* Input field background */
--sbc-ffocus        /* Input focused background */
--sbc-gbtn-bg       /* Ghost / Google button background */
--sbc-cbg           /* Content card background */

/* Borders */
--sbc-card-border
--sbc-fborder       /* Input border */
--sbc-divider

/* Text */
--sbc-strong        /* Primary / heading text */
--sbc-body          /* Body text */
--sbc-muted         /* Muted text */
--sbc-nav           /* Nav link text */
--sbc-label         /* Form labels */
--sbc-ctext         /* Content card text */
--sbc-csub          /* Content card subtext */

/* Shadows */
--sbc-card-shadow
--sbc-card-shadow2
--sbc-csh

/* Segment / Tab BG */
--sbc-seg-bg
--sbc-seg-border

/* Special */
--sbc-enc-fg        /* Encryption badge: #0e9974 / #4fe0b0 */
--sbc-pass-fg       /* Password badge: #4f6dff / #9fb0ff */
--sbc-once-fg       /* Self-destruct badge: #e0653c / #ff9166 */
```

---

## 3. Typography

### Font Family
```
-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text',
'Helvetica Neue', 'Segoe UI', Arial, sans-serif
```
Or equivalently in Tailwind: `font-sans`
The app also references `font-['Inter',sans-serif]` inside specific components — keep it consistent per component (do not mix).

### Font Sizes (standard scale)

| Use Case | Size | Weight |
|---|---|---|
| Page H1 / Card Title | `20–22px` | `700` (Bold) |
| Section Heading | `16–17px` | `700` |
| Sub-heading | `14–15px` | `600–700` |
| Body / Labels | `13–14px` | `500–600` |
| Small / Captions | `11–12px` | `500` |
| Micro / Badges | `10–11px` | `700` (uppercased) |

### Tracking / Letter Spacing

- Headings: `tracking-tight` (`tracking-[-0.02em]`)
- Micro-labels (ALL CAPS): `tracking-widest` (`letter-spacing: 0.1em`)

---

## 4. Spacing & Sizing

Use the **standard 4px grid**. Prefer Tailwind scale values:

| Token | px |
|---|---|
| `gap-1` | 4px |
| `gap-2` | 8px |
| `gap-3` | 12px |
| `gap-4` | 16px |
| `gap-6` | 24px |
| `p-3` / `px-3` | 12px |
| `p-4` / `px-4` | 16px |
| `p-5` / `px-5` | 20px |
| `p-6` / `px-6` | 24px |

Card internal padding: `24px–32px` (auth card), `18–20px` (home cards).

---

## 5. Border Radius

| Context | Radius |
|---|---|
| **Primary / CTA buttons** | `rounded-[999px]` (fully pill) or `rounded-xl` (12px) |
| **Ghost / secondary buttons** | `rounded-[999px]` or `rounded-[14px]` |
| **Icon buttons** | `rounded-[14px]` |
| **Inputs** | `rounded-xl` (12px) or `rounded-[11px]` |
| **Cards** | `rounded-[24px]` |
| **Modals** | `rounded-[24px]` |
| **Dropdown panels** | `rounded-[16px]` |
| **Badges / Pills** | `rounded-full` |
| **Tab buttons** | `rounded-xl` or `rounded-lg` |
| **Small toggles** | `rounded-full` |
| **Settings header** | `rounded-tr-[24px]` |

> **Rule:** Never mix radii arbitrarily. Pick from this table based on the element type.

---

## 6. Shadows

| Context | Shadow |
|---|---|
| **Auth card** | `0 32px 80px -24px var(--sbc-card-shadow)` |
| **Primary CTA button (resting)** | `0 8px 24px -8px rgba(46, 61, 142, 0.4)` |
| **Primary CTA button (hover)** | `0 12px 28px -8px rgba(46, 61, 142, 0.5)` |
| **GuestUpsell CTA** | `0 4px 18px rgba(46,61,142,0.28)` |
| **GuestUpsell CTA (hover)** | `0 6px 24px rgba(46,61,142,0.38)` |
| **Download primary button** | `shadow-md` |
| **Secondary / ghost buttons** | `shadow-sm` |
| **Settings panel** | `shadow-[20px_0_50px_rgba(0,0,0,0.1)]` |
| **Upsell modal** | `0 24px 64px rgba(0,0,0,0.15), 0 8px 24px rgba(0,0,0,0.1)` |

---

## 7. Buttons

> **Critical rule:** Every button variant has a fixed height. **Do not change heights, font sizes, or colours** without a design decision. Using `py-` padding instead of a fixed `h-` causes inconsistency.

### 7.1 Primary CTA — Full Width (Auth Pages)

```
Height:        48px  (h-[48px])
Border-radius: 12px  (rounded-xl)
Background:    #2e3d8e
Hover bg:      #1f295e
Text:          white, 15px, font-weight 700
Shadow:        0 8px 24px -8px rgba(46,61,142,0.4)
Hover shadow:  0 12px 28px -8px rgba(46,61,142,0.5)
Hover lift:    translateY(-1px)
Active:        scale(0.98)
Disabled:      opacity 0.6, cursor not-allowed
```

Tailwind equivalent:
```jsx
className="w-full h-12 rounded-xl bg-[#2e3d8e] hover:bg-[#1f295e] text-white text-[15px] font-bold
           shadow-[0_8px_24px_-8px_rgba(46,61,142,0.4)] hover:shadow-[0_12px_28px_-8px_rgba(46,61,142,0.5)]
           hover:-translate-y-px active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed
           transition-all duration-150 flex items-center justify-center gap-2"
```

---

### 7.2 Primary CTA — Full Width (Download Card)

```
Height:        54px  (h-[54px])
Border-radius: 16px  (rounded-[16px])
Background:    #2b44c6
Hover bg:      #203494
Text:          white, 16px, font-weight 700
Shadow:        shadow-md
Disabled:      opacity 0.5
```

Tailwind equivalent:
```jsx
className="w-full h-[54px] bg-[#2b44c6] hover:bg-[#203494] text-white rounded-[16px]
           font-bold text-[16px] transition-colors flex items-center justify-center gap-2
           disabled:opacity-50 shadow-md"
```

---

### 7.3 Primary CTA — Full Width (General Modal Actions)

```
Height:        42px  (h-[42px])
Border-radius: 999px (pill, rounded-[999px])
Background:    #2B4ECC
Hover bg:      #1E3BA8
Text:          white, 13px, font-weight 700
```

Tailwind equivalent:
```jsx
className="w-full h-[42px] bg-[#2B4ECC] hover:bg-[#1E3BA8] text-white rounded-[999px]
           font-bold text-[13px] transition-colors flex items-center justify-center gap-[7px]
           border-none outline-none cursor-pointer"
```

> Used in: `SuccessCard`, `PasswordProtectionCard`

---

### 7.4 Primary CTA — Full Width (Transfer / Upload Action)

```
Height:        40px  (h-10)
Border-radius: 12px  (rounded-xl)
Background:    #2e3d8e (default) | bg-blue-50 (uploading) | bg-emerald-500 (success)
Text:          white (default), #2e3d8e (uploading), white (success), 13px, font-weight 800
```

States:
- **Default:** `bg-[#2e3d8e] text-white hover:bg-blue-800 hover:shadow-lg`
- **Uploading:** `bg-blue-50 dark:bg-blue-900/20 text-[#2e3d8e] cursor-default`
- **Success:** `bg-emerald-500 text-white cursor-default`
- **Disabled:** `bg-gray-300 dark:bg-zinc-700 text-gray-500 cursor-not-allowed shadow-none`

---

### 7.5 Secondary / Ghost Button — Full Width

```
Height:        42px  (h-[42px])
Border-radius: 999px (pill) or 14px
Background:    white / #F8FAFC (light) | zinc-800 (dark)
Border:        1.5px solid #E2E8F0 (light) | zinc-700 (dark)
Text:          #0F172A (light) | white (dark), 13px, font-weight 700
Hover bg:      #F1F5F9 (light) | zinc-700 (dark)
```

Tailwind equivalent:
```jsx
className="w-full h-[42px] bg-[#F8FAFC] dark:bg-zinc-800 hover:bg-[#F1F5F9] dark:hover:bg-zinc-700
           text-[#0F172A] dark:text-white border-[1.5px] border-[#E2E8F0] dark:border-zinc-700
           rounded-full text-[13px] font-bold cursor-pointer flex items-center justify-center gap-[7px]
           transition-colors"
```

---

### 7.6 Secondary / Ghost Button — Flexible Width (Download area)

```
Height:        54px  (h-[54px])
Border-radius: 14px  (rounded-[14px])
Background:    white (light) | #18181b (dark)
Border:        1px solid #e5e7eb (light) | white/5 (dark)
Text:          #374151 (light) | zinc-200 (dark), 14px, font-weight 700
Shadow:        shadow-sm
Hover bg:      gray-50 (light) | zinc-800 (dark)
```

> Used in: Preview button in `DownloadCard`

---

### 7.7 Icon Button (Square / Circular)

```
Size:          36px (close button in modals)  or  54px (action icon buttons)
Border-radius: rounded-full (36px close) | rounded-[14px] (54px icon action)
Background:    gray-100 (light) | #2a2b31 (dark)
Hover bg:      gray-200 (light) | #35363d (dark)
Icon color:    gray-500 (light) | #9a9ba8 (dark)
Hover color:   gray-900 (light) | white (dark)
```

---

### 7.8 Tab / Segment Buttons (inside panels)

```
Padding:       px-4 py-1.5
Border-radius: rounded-lg (8px)
Font:          11px, font-weight 700

Active:        bg-white text-[#2e3d8e] shadow-lg
Inactive:      text-white/70, hover: text-white hover:bg-white/5
Container bg:  white/10 backdrop-blur, rounded-xl, p-1
```

---

### 7.9 Method Selector Buttons (Email / Link toggle)

```
Padding:       py-1 px-2.5
Border-radius: rounded-xl (12px)
Font:          12px, font-weight 600

Active:        bg-blue-50 text-blue-700 ring-2 ring-blue-500/20 border-transparent shadow-sm
               dark: bg-blue-900/30 text-blue-400 ring-blue-500/40
Inactive:      bg-gray-50 text-gray-500 border-gray-100
               dark: bg-zinc-800 text-zinc-400 border-zinc-700
               hover: bg-gray-100 text-gray-700
```

---

### 7.10 Google / OAuth Button

```
Height:        48px  (h-[48px])
Border-radius: 12px  (rounded-xl)
Background:    var(--sbc-gbtn-bg)
Border:        1.5px solid var(--sbc-fborder)
Text:          var(--sbc-gbtn-text), 14px, font-weight 600
Hover border:  var(--sbc-gbtn-hover-border)
Hover bg:      var(--sbc-gbtn-hover-bg)
Hover shadow:  0 2px 8px rgba(0,0,0,0.07)
Disabled:      opacity 0.6
```

---

### 7.11 Text-only / Link Button

```
Font:     12–13px, font-weight 500–600
Color:    #2B4ECC (light) | blue-400 (dark)
Hover:    underline
No background, no border, no outline
```

---

### Button Summary Table

| Variant | Height | Radius | Background | Text Size |
|---|---|---|---|---|
| Primary — Auth | `48px` | `12px` | `#2e3d8e` | `15px / 700` |
| Primary — Download | `54px` | `16px` | `#2b44c6` | `16px / 700` |
| Primary — Modal action | `42px` | `pill` | `#2B4ECC` | `13px / 700` |
| Primary — Transfer btn | `40px` | `12px` | `#2e3d8e` | `13px / 800` |
| Secondary ghost — wide | `42px` | `pill` | `white/gray` | `13px / 700` |
| Secondary ghost — icon area | `54px` | `14px` | `white/gray` | `14px / 700` |
| Icon btn — close | `36px` | `full` | `gray-100` | — |
| Icon btn — action | `54px` | `14px` | `white` | — |
| Tab / Segment | auto | `8px` | contextual | `11px / 700` |
| Method toggle | auto | `12px` | contextual | `12px / 600` |
| Google / OAuth | `48px` | `12px` | var token | `14px / 600` |
| Text link btn | auto | none | none | `12–13px / 500` |

---

## 8. Inputs & Forms

### Standard Input

```
Height:        48px
Padding:       0 44px 0 16px  (with icon) | 0 16px (no icon)
Background:    var(--sbc-fbg)
Border:        1.5px solid var(--sbc-fborder)
Border-radius: 12px
Font:          14px, weight 500, color var(--sbc-strong)
Placeholder:   var(--sbc-or)
Transition:    border-color, background, box-shadow 0.15s
```

Focus state:
```
border-color:  #4f6dff
background:    var(--sbc-ffocus)
box-shadow:    0 0 0 3px rgba(79, 109, 255, 0.12)
```

> CSS class: `.sbc-auth-input` in `index.css`

### Password / Inline Input (inside bordered container)

```
Container:    border-[1.5px] border-[#E2E8F0] dark:border-zinc-700/80
              rounded-[11px] px-[12px] py-[10px] gap-[8px]
Input field:  flex-1, bg-transparent, text-[12px], text-[#374151] dark:text-white
              placeholder-[#9CA3AF], no outline
```

### Textarea

```
Background:    transparent (with gradient overlay behind)
Font:          12px, weight 500, text-gray-800
Resize:        none, height 50px
Padding:       px-2.5 py-1.5
Border container: rounded-xl, border-gray-200, with group focus ring (ring-4 ring-blue-100)
```

---

## 9. Cards & Modals

### Home / Main Card

```
Width:          min(340px, 28vw), min-width 290px
Border-radius:  24px
Background:     var(--sbc-card-bg)
Border:         1px solid var(--sbc-card-border)
Shadow:         0 32px 80px -24px var(--sbc-card-shadow)
Padding:        30px 32px
```

### Download / Action Cards

```
Border-radius:  inherit from container (24px)
Background:     white / dark: #15171e
Padding-bottom: 24px (pb-6)
```

### Settings Side Panel

```
Width:          360px
Background:     from-[#f8fafc] to-[#f1f5f9] / dark: from-zinc-900 to-zinc-800
Border-radius:  right side: rounded-r-[24px]
Shadow:         20px 0 50px rgba(0,0,0,0.1)
Header bg:      gradient from-[#2b3a8c] to-[#1e2a6a]
```

### Upsell Modal (slide-in)

```
Width:          290px (desktop) | 100% (mobile)
Border-radius:  rounded-t-[24px] (mobile) | rounded-r-[24px] (desktop)
Background:     white / dark: #1c1d21
Border:         1px solid black/5 | white/5
Shadow:         0 24px 64px rgba(0,0,0,0.15), 0 8px 24px rgba(0,0,0,0.1)
Padding:        24px (sides), 32px (bottom on mobile), 24px (desktop)
```

---

## 10. Icons

**Library:** Lucide React — this is the **only** icon library used in the project.

### Standard Icon Sizes

| Context | Size |
|---|---|
| Button icon (primary action) | `w-[15px] h-[15px]` |
| Button icon (download area) | `w-5 h-5` |
| Inline / label icon | `w-3.5 h-3.5` |
| Header / title icon | `w-4 h-4` |
| Large state icon (e.g. loading) | `w-10 h-10` |
| Card illustration icon | `w-[28px]–w-[46px]` |
| Close button X | `w-[14px]–w-[15px]` |

### Stroke Width

- Most icons: default (strokeWidth 2)
- Emphasis / close: `strokeWidth={2.5}`
- Decorative / light: `strokeWidth={1.5}`

---

## 11. Dark Mode Rules

Dark mode is toggled by adding the `.dark` class to the root `<html>` element. All tokens in `index.css` switch automatically.

**Rules:**
1. Always pair every light Tailwind color class with a `dark:` variant.
2. Use `var(--sbc-*)` tokens for backgrounds, borders, and text wherever possible.
3. Do **not** use `prefers-color-scheme` media queries; rely solely on the `.dark` class.
4. White surfaces in light mode map to: `#12141a`, `#15171e`, `#18181b`, or `zinc-900` in dark.
5. Borders in dark mode use `white/5`, `white/8`, or `zinc-700/80` — not solid colours.

---

## 12. Animation Guidelines

**Library:** Framer Motion for component-level animations.

### Standard Entrance Animation

```jsx
initial={{ opacity: 0, y: 15 }}
animate={{ opacity: 1, y: 0 }}
transition={{ duration: 0.4, ease: "easeOut" }}
```

### Modal / Overlay Fade

```jsx
initial={{ opacity: 0, scale: 0.95 }}
animate={{ opacity: 1, scale: 1 }}
```

### Side Panel Slide (Upsell, Desktop)

```jsx
initial={{ x: '-100%', y: '-50%' }}
animate={{ x: 0, y: '-50%' }}
transition={{ type: 'tween', ease: 'easeInOut', duration: 0.4 }}
```

### Button Hover/Tap (Framer Motion)

```jsx
whileHover={{ scale: 1.04 }}
whileTap={{ scale: 0.96 }}
```

### Transition Durations

| Type | Duration |
|---|---|
| Colours, borders | `0.15s` |
| Transforms (hover lift) | `0.15s` |
| Panel slides | `0.4s–0.5s` |
| Tab switches | `0.3s` |
| Page entrance | `0.4s` |

---

## 13. Component Patterns

### 13.1 Standard Modal Close Button

Always place top-right, absolutely positioned:

```jsx
<button
  onClick={onClose}
  className="absolute top-[12px] right-[12px] bg-transparent border-none outline-none
             shadow-none p-0 cursor-pointer text-[#9CA3AF] hover:text-[#374151]
             dark:hover:text-zinc-300 flex items-center justify-center transition-colors"
>
  <X className="w-[15px] h-[15px]" strokeWidth={2.5} />
</button>
```

### 13.2 Section Micro-Label (ALL CAPS label above a group)

```jsx
<p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-1.5">
  How to share?
</p>
```

### 13.3 Stats / Info Row (file count, size)

```jsx
<div className="w-full flex items-center bg-white dark:bg-[#18181b] rounded-[16px]
                border border-[#f1f4f9] dark:border-white/5 p-3.5 shadow-sm">
  <div className="flex flex-col text-left flex-1 border-r border-[#f1f4f9] dark:border-white/5 pr-4 items-center justify-center">
    <span className="text-[11px] font-bold text-[#9ca3af] uppercase tracking-wider mb-1">Items</span>
    <span className="text-[15px] font-bold text-gray-900 dark:text-white">3 files</span>
  </div>
  <div className="flex flex-col text-left flex-1 pl-5 items-center justify-center">
    <span className="text-[11px] font-bold text-[#9ca3af] uppercase tracking-wider mb-1">Size</span>
    <span className="text-[15px] font-bold text-gray-900 dark:text-white">24 MB</span>
  </div>
</div>
```

### 13.4 Toggle / Switch

```jsx
<div className={`relative w-9 h-5 rounded-full transition-colors duration-300
  ${active ? 'bg-gradient-to-r from-red-400 to-orange-400' : 'bg-gray-200 dark:bg-zinc-700'}`}>
  <motion.div
    animate={{ x: active ? 16 : 2 }}
    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
    className="absolute top-[2px] w-4 h-4 bg-white rounded-full shadow-md"
  />
</div>
```

### 13.5 Divider

```jsx
<div className="w-full h-[1px] bg-[#F0F2F7] dark:bg-zinc-800/50" />
```

### 13.6 Badge / Pill

```jsx
<span className="bg-blue-50 dark:bg-blue-900/20 text-[#294ee6] dark:text-blue-400
                 text-[10px] font-bold px-2 py-0.5 rounded-full
                 border border-blue-100 dark:border-blue-900/40">
  Download Restricted
</span>
```

### 13.7 Message / Note Box

```jsx
<div className="w-full mb-3 rounded-[12px] border border-[#f1f4f9] dark:border-white/5
                bg-[#fcfdfe] dark:bg-zinc-800/50 px-3.5 py-2 text-left">
  <span className="text-[12px] text-[#6b7280] dark:text-zinc-400 break-all block
                   whitespace-pre-wrap leading-[1.4]">
    {message}
  </span>
</div>
```

### 13.8 Error State with Icon

```jsx
<motion.div
  initial={{ opacity: 0, y: -5 }}
  animate={{ opacity: 1, y: 0 }}
  className="flex items-center gap-[6px] text-red-500 text-[11px] font-[500] justify-center"
>
  <AlertCircle className="w-[14px] h-[14px]" />
  <span>{error}</span>
</motion.div>
```

### 13.9 Loading State

Use `Loader2` from Lucide with `animate-spin`:

```jsx
<Loader2 className="w-5 h-5 animate-spin" />
```

Full-card loading:
```jsx
<div className="flex flex-col items-center justify-center p-12 space-y-4 h-full">
  <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
  <p className="text-sm font-semibold text-gray-400 animate-pulse">Loading...</p>
</div>
```

---

## 14. What NOT To Do

These are the exact problems the design system was created to prevent:

| ❌ Don't | ✅ Do instead |
|---|---|
| Use random button heights (`h-8`, `h-9`, `h-11`, etc.) | Use the fixed heights from Section 7 |
| Use `py-` padding as a substitute for a fixed `h-` | Set `h-[42px]`, `h-[48px]`, etc. explicitly |
| Use raw `#0000ff`, `blue-600`, `indigo-500` for the brand | Use `#2e3d8e` or `#2B4ECC` |
| Use border-radius values not in Section 5 | Pick the closest value from the table |
| Import from a different icon library | Use Lucide React only |
| Use `prefers-color-scheme` CSS | Use `.dark` class + Tailwind `dark:` prefix |
| Add inline `style={{}}` for layout without a design decision | Use Tailwind classes + design tokens |
| Use font-size values outside the typography scale | Pick from Section 3 size table |
| Create new shadow styles not in Section 6 | Use existing shadow tokens |
| Mix `font-['Inter']` and `font-sans` in the same component | Pick one and stay consistent |
| Set button width to anything other than `w-full` or a fixed icon size | Buttons are always full-width or fixed icon squares |
| Invent a new "primary" colour variant | Use only the approved brand colours |

---

## Quick Reference Card

```
Brand Primary:       #2e3d8e  (hover: #1f295e)
Brand Alt:           #2B4ECC  (hover: #1E3BA8)
Font:                SF Pro / Segoe UI / Arial, sans-serif
Card radius:         24px
Button radii:        pill (999px), 16px, 14px, 12px

Primary btn (auth):  48px h, 12px radius, #2e3d8e bg, 15px/700
Primary btn (DL):    54px h, 16px radius, #2b44c6 bg, 16px/700
Primary btn (modal): 42px h, pill radius, #2B4ECC bg, 13px/700
Transfer btn:        40px h, 12px radius, #2e3d8e bg, 13px/800
Ghost btn:           42px h, pill radius, white bg, border #E2E8F0

Input height:        48px, 12px radius, 14px font
Icon library:        Lucide React only
Animation:           Framer Motion
Dark mode:           .dark class + dark: Tailwind prefix
```

---

*Last updated: October 2026 — If you make a design change that diverges from this guide, update this document first.*
