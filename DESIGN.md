---
name: 鹿Lu
description: "A local LoRA / Anima image-generation workbench inside DeepSeek Harness — clean, direct, conventional tool UI with a day and night palette."
colors:
  canvas: "#F4F5F7"
  surface: "#FFFFFF"
  surface-muted: "#F8FAFC"
  surface-sunken: "#F2F4F7"
  border: "#E4E7EC"
  border-strong: "#D0D5DD"
  text: "#101828"
  text-secondary: "#475467"
  text-muted: "#667085"
  accent: "#2563EB"
  accent-hover: "#1D4ED8"
  accent-soft: "#EFF4FF"
  accent-on: "#FFFFFF"
  success: "#067647"
  danger: "#B42318"
  warning: "#B54708"
  night-canvas: "#0B1018"
  night-surface: "#121926"
  night-surface-muted: "#172132"
  night-border: "#243149"
  night-text: "#EEF3FA"
  night-text-secondary: "#B3C0D3"
  night-accent: "#4F8DF7"
typography:
  display:
    fontFamily: "\"Segoe UI Variable Text\", \"Segoe UI\", \"Microsoft YaHei UI\", \"PingFang SC\", \"Hiragino Sans GB\", system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  title:
    fontFamily: "\"Segoe UI Variable Text\", \"Segoe UI\", \"Microsoft YaHei UI\", \"PingFang SC\", system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 650
    lineHeight: 1.4
  body:
    fontFamily: "\"Segoe UI Variable Text\", \"Segoe UI\", \"Microsoft YaHei UI\", \"PingFang SC\", system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "\"Segoe UI Variable Text\", \"Segoe UI\", \"Microsoft YaHei UI\", \"PingFang SC\", system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.5
  code:
    fontFamily: "ui-monospace, Consolas, \"Cascadia Mono\", monospace"
    fontSize: "10.5px"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  sm: "8px"
  md: "10px"
  lg: "12px"
  xl: "14px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  xxl: "28px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-on}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-ghost:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 14px"
    height: "36px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.xl}"
    padding: "16px 18px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "11px 12px"
  tab-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: "32px"
  chip-active:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-on}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
---

# 鹿Lu Design System

## Overview
鹿Lu is a working tool, so the interface behaves like one: quiet neutral surfaces, one cobalt accent that marks the primary action and current selection, standard web controls, and images given the most visual weight. The user deliberately chose the category standard over themed redesigns on 2026-12-29; execute it straight, without ornamental gold, gradients, glass blur, glow, or ironic retro costume.

At ≥1080px the panel is a two-column workbench: the left column holds the current slots, the generate card, the edit card and (below the fold) the LoRA / tag library; the right column holds the latest output card and history. Below 1080px everything stacks in task order. The mobile web page follows the same palette, type and control shapes in a single column.

## Colors
- **Day (default):** canvas `#F4F5F7`, surface `#FFFFFF`, muted surface `#F8FAFC`, sunken `#F2F4F7`; borders `#E4E7EC` / `#D0D5DD`; text `#101828`, secondary `#475467`, muted `#667085`.
- **Accent:** cobalt `#2563EB` (hover `#1D4ED8`), soft `#EFF4FF` with border `#C7D7FE`. Accent is reserved for primary buttons, active tab/chip, selection rings, active slider fill, links and focus outlines. Never use it as decoration.
- **State:** success `#067647` on `#ECFDF3`; danger `#B42318` on `#FEF3F2`; warning `#B54708` on `#FFFAEB`.
- **Night:** canvas `#0B1018`, surface `#121926`, muted `#172132`, sunken `#1D2A3F`, borders `#243149` / `#33435F`, text `#EEF3FA` / `#B3C0D3` / `#8E9DB4`, accent `#4F8DF7` (hover `#6BA0FF`, on-accent `#061124`). State colours lighten to `#6EE7A8` / `#FF9C93` / `#F7C26B`.
- Imagery is the only saturated colour field; UI chrome stays neutral.

## Typography
- System UI stack: `Segoe UI Variable Text`, `Segoe UI`, `Microsoft YaHei UI`, `PingFang SC`, `Hiragino Sans GB`, `system-ui`, sans-serif. No display serif, no decorative display face.
- Scale: panel title 21px/700/-0.01em; card titles 14px/650; body & textarea 13–14px/400–500, line-height 1.6; controls 12–13.5px/550–650; meta and captions 11–12px; mono 10.5px only for prompt details, triggers, token and URLs.
- Numbers that update (weights, counts, seeds, steps) use `font-variant-numeric: tabular-nums`.
- Keep helper copy short; placeholders carry examples, not paragraphs.

## Layout
- Shell max-width 1320px; padding 20px with 16–28px side gutters; header margin-bottom 20px.
- Desktop ≥1080px: `grid-template-columns: minmax(0, 1fr) 432px; column-gap: 20px;` areas `primary side` / `library library`: the left column stacks slots → generate → edit → independent 标签集 panel, while the right column holds latest output + history; this fills the space beneath the edit card instead of leaving it blank. Below both columns the LoRA library spans full width (5 cards per row at 1213px), with no tab switcher and no empty right column when scrolled down. Primary stack gap 14px; side stack gap 14px. No sticky right column so tall history never traps scroll.
- <1080px: flex column with order slots → generate → edit → latest output → history → library; mobile web max-width 720px with the same order.
- Spacing rhythm: 4 / 8 / 12 / 16 / 20 / 28px. Card padding 13–18px. Controls min-height 36px on desktop, 44–46px on phone.

## Elevation & Depth
- Structure comes from 1px borders plus tonal surfaces, not blur or glass. One soft shadow step for resting cards (`0 1px 2px rgba(16,24,40,.05)`), a medium step for hover and the sticky quick bar, and a large step only for logger/modal dialogs. Night mode uses darker, larger offsets instead of light halos.

## Shapes
- Cards 14px, active slot tiles 12px, LoRA cards / history thumbnails 8–9px, buttons & inputs 9–10px, small icon buttons 7–8px, tabs container 10px, chips & badges fully rounded 999px. Borders stay 1px; focus outlines 2px cobalt with 2px offset; selected cards carry an extra 1px cobalt ring, never a gradient.

## Components
- **Header:** brand mark 34px + 鹿Lu title + one-line count subtitle; right actions: theme toggle (白天/黑夜, persists `lu-theme`), 返回对话, 刷新 (primary blue).
- **Active slots:** three equal cards showing icon, label, title (up to two lines) and weight; filled slots get a soft blue border, blue icon tile and weight pill + slider.
- **Generate card:** title, large textarea (min 92px), row of 双人分区 checkbox, phase status and the blue 一键生成 button. Primary action remains visible without scrolling at desktop widths.
- **Edit card:** dashed drop target state, compact source thumbnail/badge/name, instruction textarea, strength slider + numeric value, blue 开始改图 button; result stays inside the card.
- **Latest output card:** right column, 14px/650 title + size/steps meta; image max-height 448px (60vh on mobile) with drag-to-edit; title/meta lines; actions 保存图片 (primary), 用这张改图 (ghost), 查看大图 (ghost); optional details for optimized prompt; empty state is one sentence.
- **History card:** title + count + 原图文件夹 / 历史副本 / 收起 buttons in the header; 5-column thumbnail grid; hover reveals download/delete; selected ring blue; batch bar uses accent-soft surface; drag a thumbnail straight onto the edit card.
- **Independent 标签集 panel:** a card in the left column under the edit card; header has title + total count + the short "点一下添加，再点取消" hint and its own tag search; a soft-surface preset bar offers a preset `<select>` plus 套用预设 / 预设名称输入 / 保存预设 / 删除预设 (apply appends the preset's tag prompts and marks chips active; save captures currently active tags, auto-names when blank, same name updates; delete removes the selected preset; presets persist in `localStorage['lu-tag-presets']` as `{id,name,tagIds}` and missing tag ids are skipped on apply); group filter chips (active solid blue); tag chips in a 3–4 column grid with `grid-auto-rows: max-content` and a 196px internal scroll area, active chips tinted blue-soft with blue border/text; clicking appends/removes prompt words and syncs the prompt + quick bar. Loading/error/empty states are one line each. It is no longer a tab inside the LoRA library.
- **LoRA library (below the fold, full width):** plain "LoRA 库" heading + count (no tabs), search field, filter chips (active solid blue), LoRA cards with cover, category, weight, title, triggers, filename and slot hint; empty/error states use standard icon tile + one sentence + retry.
- **Quick prompt bar:** sticky at top only when the main prompt scrolls out of view; same content, compact height, blue 生成 button.
- **Mobile page:** light default with a text theme toggle (切换到黑夜 / 切换到白天) persisted as `lu_mobile_theme`; slots card, segmented 生图/改图, prompt card with full-width 生成, collapsible LoRA and tag pickers, 3–4 column history; minimum touch target 44px.

## Developer mode
- Header button 「开发者」 toggles `.lp-workspace[data-dev="true"]`: the workspace becomes a free-positioned canvas; `.lp-primary` / `.lp-side` use `display:contents` and seven boxes (`active`, `generate`, `edit`, `tags`, `output`, `history`, `library`) receive inline absolute `left/top/width/height` from `devLayout` (stored in `localStorage['lu-dev-layout']`, mode in `localStorage['lu-dev-mode']`).
- Overlay frames (`.lp-devFrame`) show dashed cobalt bounds, a move pill `.lp-devMove` (top-left, label + current W×H) and resize square `.lp-devResize` (bottom-right). Move pill drags position (x clamped to workspace, y ≥ 0); resize adjusts width/height. Arrow keys nudge by 1px, Shift+Arrow by 10px. Pointer drag and keyboard share one `devMinSize(id)` minimum table (220×56 general, 320×160 library, 220×120 for tags/output/history). The box being dragged or nudged is raised to z-index 6 above the other boxes so overlapping work stays accessible. Workspace uses `overflow: visible` so the protruding resize handles and top-row pills never clip or shift the coordinate system; x/y/w/h stay exact px against the workspace origin.
- `.lp-devBar` above the canvas carries 「重置默认布局」 and 「完成」. 「完成」 exits editing (overlay/handles hidden) but the saved custom layout stays applied in normal view and after reload (`data-layout="custom"` on `.lp-workspace`); entering developer mode again reopens handles on the same layout. Reset clears storage and re-measures the default layout.
- Dev CSS: boxes scroll their own overflow (`overflow:auto`), except the tags box which is a flex column whose `.lp-tagsGrid` fills the resized height and scrolls internally; workspace height = max(y+h)+28; quick prompt bar is hidden while editing layout.

## Do's and Don'ts
- **Do** keep images largest, keep every primary action visible in the first viewport, and use exactly one accent for meaning.
- **Do** keep day and night parity for contrast (body ≥4.5:1, large text ≥3:1), focus rings, disabled/loading/error states and tabular numerals.
- **Do** use the authored SVG icon set in `Icon` (one stroke weight) and plain text labels; no emoji as icons.
- **Don't** add gradients, glow, glass blur, gold, serif display faces, decorative bars/eyebrows, section numbers or extra helper paragraphs.
- **Don't** replace standard web controls with themed widgets or hide the generate action below the fold on desktop.
- **Don't** change backend routes, data files, mobile token auth, install scripts or repository layout for visual reasons.
