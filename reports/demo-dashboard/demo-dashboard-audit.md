# UI Regression Audit — demo-dashboard

- **Generated:** 2026-12-29T11:34:16.783Z
- **OLD (baseline):** `screenshots/old/demo-dashboard_2026-12-29T09-08-19-110Z.png`
- **NEW:** `screenshots/new/demo-dashboard_2026-12-29T09-08-19-110Z.png`
- **Findings:** 8 total — 7 confirmed, 1 suspected, 0 recommendations

> OLD is the baseline for existing behavior, not the standard of correctness.
> Nothing here confirms that functionality works or fails — suspected items require
> manual verification.
>
> Findings are listed and numbered by severity (high first). Within a severity,
> confirmed observations come first, then suspected regressions, then recommendations.
> Each finding's Verification line shows which of the three it is.

## Medium severity

### DEMO_DASHBOARD-001 — Print button text hard to read

- **Category / severity:** accessibility (medium)
- **Description:**
  - **OLD:** Print shows blue text on a blue outline, clearly readable.
  - **NEW:** Print shows very pale grey text on a pale grey outline and looks disabled.
  - **Note:** Users may not notice the button or may think it cannot be clicked.
- **Evidence:**
  - `screenshots/old/demo-dashboard_2026-12-29T09-08-19-110Z.png`
  - `screenshots/new/demo-dashboard_2026-12-29T09-08-19-110Z.png`
- **Confidence:** high
- **Verification:** confirmed-visual
- **Suggested fix:** Raise the Print label contrast toward WCAG AA (4.5:1) and keep it distinct from Export Data. If it is meant to be disabled, show a reason.

### DEMO_DASHBOARD-002 — Open Tickets card missing

- **Category / severity:** element-missing (medium)
- **Description:**
  - **OLD:** Four summary cards: Total Users, Active Today, New Signups and Open Tickets (9).
  - **NEW:** Three summary cards. Open Tickets is not shown.
  - **Note:** It may have been removed on purpose or moved elsewhere.
- **Evidence:**
  - `screenshots/old/demo-dashboard_2026-12-29T09-08-19-110Z.png`
  - `screenshots/new/demo-dashboard_2026-12-29T09-08-19-110Z.png`
- **Confidence:** high
- **Verification:** confirmed-visual
- **Suggested fix:** Confirm with the product owner whether Open Tickets was removed on purpose. If not, restore the card.

## Low severity

### DEMO_DASHBOARD-003 — Help link missing from top menu

- **Category / severity:** element-missing (low)
- **Description:**
  - **OLD:** The top menu shows Dashboard, Reports, Settings and Help.
  - **NEW:** The top menu shows Dashboard, Reports and Settings. Help is not shown.
  - **Note:** The top menu is the main way to find help. See also the footer Help link.
- **Evidence:**
  - `screenshots/old/demo-dashboard_2026-12-29T09-08-19-110Z.png`
  - `screenshots/new/demo-dashboard_2026-12-29T09-08-19-110Z.png`
- **Confidence:** high
- **Verification:** confirmed-visual
- **Suggested fix:** Confirm whether Help moved elsewhere. If not, restore it in the top menu.

### DEMO_DASHBOARD-004 — Help link missing from footer

- **Category / severity:** element-missing (low)
- **Description:**
  - **OLD:** The footer shows Help, Privacy Policy and Terms of Service.
  - **NEW:** The footer shows Privacy Policy and Terms of Service. Help is not shown.
  - **Note:** Users have no visible way to reach help from this page. See also the top menu.
- **Evidence:**
  - `screenshots/old/demo-dashboard_2026-12-29T09-08-19-110Z.png`
  - `screenshots/new/demo-dashboard_2026-12-29T09-08-19-110Z.png`
- **Confidence:** high
- **Verification:** confirmed-visual
- **Suggested fix:** Confirm whether Help moved elsewhere. If not, restore it in the footer.

### DEMO_DASHBOARD-005 — Amount column renamed to Total

- **Category / severity:** content (low)
- **Description:**
  - **OLD:** The Recent Orders column is called Amount.
  - **NEW:** The same column is called Total.
  - **Note:** Other labels on the page are unchanged, so the rename may be unintended.
- **Evidence:**
  - `screenshots/old/demo-dashboard_2026-12-29T09-08-19-110Z.png`
  - `screenshots/new/demo-dashboard_2026-12-29T09-08-19-110Z.png`
- **Confidence:** high
- **Verification:** confirmed-visual
- **Suggested fix:** Confirm the new column name is intended and matches the wording used on other screens.

### DEMO_DASHBOARD-006 — Order #1041 shows Pending instead of Paid

- **Category / severity:** content (low)
- **Description:**
  - **OLD:** Order #1041 shows a green Paid label.
  - **NEW:** Order #1041 shows a yellow Pending label.
  - **Note:** This may be different test data rather than a UI change.
- **Evidence:**
  - `screenshots/old/demo-dashboard_2026-12-29T09-08-19-110Z.png`
  - `screenshots/new/demo-dashboard_2026-12-29T09-08-19-110Z.png`
- **Confidence:** medium
- **Verification:** needs-manual-verification
- **Suggested fix:** Open order #1041 in both versions and check that the stored status is the same.

## Info severity

### DEMO_DASHBOARD-007 — New announcement banner added

- **Category / severity:** element-added (info)
- **Description:**
  - **NEW:** A light teal banner says "New: Weekly summary emails are now available in Settings." It pushes the cards and table down.
  - **Note:** Looks like an intentional addition.
- **Evidence:**
  - `screenshots/old/demo-dashboard_2026-12-29T09-08-19-110Z.png`
  - `screenshots/new/demo-dashboard_2026-12-29T09-08-19-110Z.png`
- **Confidence:** high
- **Verification:** confirmed-visual
- **Suggested fix:** No action needed. Check that the banner can be closed and that it does not hide content on shorter screens.

### DEMO_DASHBOARD-008 — Colour theme changed from navy to teal

- **Category / severity:** content (info)
- **Description:**
  - **OLD:** Top bar and Export Data button are navy and blue. Cards have square corners.
  - **NEW:** Top bar and Export Data button are teal. Cards and the table panel have rounder corners.
  - **Note:** Looks like an intentional restyle.
- **Evidence:**
  - `screenshots/old/demo-dashboard_2026-12-29T09-08-19-110Z.png`
  - `screenshots/new/demo-dashboard_2026-12-29T09-08-19-110Z.png`
- **Confidence:** high
- **Verification:** confirmed-visual
- **Suggested fix:** No action needed if the new theme is approved.
