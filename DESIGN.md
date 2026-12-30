---
name: "Strata"
description: "Training requirements and onboarding sequences by organizational level."
colors:
  ink: "#191934"
  secondary: "#444e65"
  muted: "#667087"
  edge: "#dee0ec"
  line: "#eaebf3"
  soft: "#f6f6fc"
  accent: "#6545ea"
  action: "#5636d7"
  tint: "#f0ecff"
  danger: "#ba343c"
  surface: "#ffffff"
  focus: "#7861eb"
  company-symbol: "#58637b"
  company: "#485673"
  company-wash: "#eff2f7"
  department-symbol: "#4276d9"
  department: "#265ebd"
  department-wash: "#edf4ff"
  area-symbol: "#149483"
  area: "#087867"
  area-wash: "#e3f7f2"
  task-symbol: "#8063de"
  task: "#5d40c7"
  task-wash: "#f0ebff"
  night: "#14132d"
  canvas: "#f4f5fb"
  nav-current: "#373355"
  focus-light: "#ddd5ff"
  phase-violet: "#6842df"
  phase-azure: "#2566dd"
  phase-jade: "#00887b"
  phase-orange: "#db710a"
typography:
  headline:
    fontFamily: "Inter Variable, Segoe UI, sans-serif"
    fontSize: "1.69rem"
    fontWeight: 725
    lineHeight: 1.25
    letterSpacing: "-0.037em"
  title:
    fontFamily: "Inter Variable, Segoe UI, sans-serif"
    fontSize: "2.1rem"
    fontWeight: 695
    lineHeight: 1.2
    letterSpacing: "-0.037em"
  body:
    fontFamily: "Inter Variable, Segoe UI, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
  curriculum:
    fontFamily: "Inter Variable, Segoe UI, sans-serif"
    fontSize: "0.886rem"
    fontWeight: 625
    lineHeight: 1.42
    letterSpacing: "-0.014em"
  label:
    fontFamily: "Inter Variable, Segoe UI, sans-serif"
    fontSize: "0.76rem"
    fontWeight: 560
    lineHeight: 1.5
rounded:
  label: "6px"
  field: "8px"
  button: "9px"
  block: "11px"
  panel: "15px"
  dialog: "16px"
  action: "10px"
  overview: "18px"
spacing:
  icon: "8px"
  row: "12px"
  mobile: "16px"
  compact: "20px"
  panel: "24px"
  margin: "clamp(24px, 2.45vw, 48px)"
components:
  button-primary:
    textColor: "{colors.surface}"
    rounded: "{rounded.action}"
    padding: "0 15px"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "#393e58"
    rounded: "{rounded.button}"
    padding: "0 16px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.surface}"
    rounded: "{rounded.button}"
    padding: "0 16px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "9px 11px"
  node-current:
    textColor: "{colors.surface}"
    rounded: "{rounded.button}"
  source-area:
    textColor: "{colors.area}"
    backgroundColor: "{colors.area-wash}"
    typography: "{typography.label}"
    rounded: "{rounded.label}"
    padding: "4px 9px"
  phase-bar:
    backgroundColor: "color-mix(in srgb, #f4f1ff 79%, white)"
    textColor: "#2b3349"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
  nav-active:
    backgroundColor: "{colors.nav-current}"
    textColor: "{colors.surface}"
    rounded: "{rounded.button}"
    padding: "0 14px"
  phase-selector:
    textColor: "{colors.ink}"
    rounded: "{rounded.block}"
    padding: "8px 13px"
  scope-overview:
    rounded: "{rounded.overview}"
    backgroundColor: "{colors.surface}"
---

# Strata design system

## Overview

**Creative North Star: "The Training Register"**

A dark navigation bar frames the organization tree and the training register. Selecting a location updates the illustrated header, breadcrumbs and plan totals.

Show the phase selector when the plan has multiple phases. Each phase carries its color into the register, where each row appears in onboarding order.

**Key characteristics**

- A full-height tree with a violet selection
- An isometric scene beside the scope name and totals
- Matching phase colors in the selector, register and editor

## Colors

The ink navigation bar and indigo scope header frame a light register. Violet gradients mark primary actions and the selected tree row. Slate, blue, teal and purple distinguish company, department, area and task sources. Reserve red for errors and destructive actions.

**The Source Rule.** Pair the level icon with the assigning location’s name. For a direct assignment, use a local label such as “This task.”

**The Phase Rule.** Repeat each phase’s color across views. Always include its name and number.

## Typography

Inter Variable uses tabular numerals throughout. The selected location takes the largest type, followed by the page heading. Place IDs and training counts beneath the heavier curriculum names.

## Layout

A sticky bar (68px) sits above a collapsible white rail (285–342px) and the main column (maximum 1536px). At 1130px the rail narrows to 255px. At 960px it becomes a drawer. At 680px the bar scrolls with the page and row details wrap below each curriculum.

Use the plan’s available width for internal changes. Stack the register controls at 710px. At 675px or less, arrange up to four phases in two columns. Longer sequences scroll horizontally.

## Elevation & Depth

A faint grid and shadow ground the isometric scene. Keep the register shadow shallow. Dialogs dim and blur the workspace.

## Shapes

The straight rail edge contrasts with rounded selected rows. Join the scope header and phase selector in one rounded panel (18px). Keep phase bands flush with the register edges.

## Components

- **Navigation.** Fill the active destination and underline the active register tab. Use pale focus outlines on dark surfaces and a white inset outline on the selected tree row.
- **Quick find.** Ctrl+K or Command+K searches locations, curricula and training names. Enter opens the selected result.
- **Scope.** Place the scene on the right, clear of the name and totals. Use the forklift, warehouse, company or manual illustration that matches the location.
- **Phases.** Pair the icon with a name, number and duration. Selecting a phase filters the register. Selecting it again restores the full sequence. Use violet for orientation, azure for safety, jade for practice and orange for certification. Custom phases cycle through these colors.
- **Register.** Use collapsible phase bands above draggable rows. Expand curricula in place to show numbered trainings and identify their shared scope. Exceptions show the reason and waiver location in place of frequency and duration.
- **Editors.** Keep the title and actions visible while fields scroll. Connect numbered training markers with a fine line. Respect reduced motion throughout.

## Do's and Don'ts

- Do keep the source visible when rows wrap.
- Do keep drag handles visible and offer click and keyboard controls on the same handles.
- Don’t use a curriculum icon’s color to infer who assigned it.
- Don’t mix waived requirements into the active sequence.
