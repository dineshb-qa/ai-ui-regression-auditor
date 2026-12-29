# UI Regression Audit — {{SCREEN}}

- **Generated:** {{GENERATED_AT}}
- **OLD (baseline):** `{{OLD_IMAGE}}`
- **NEW:** `{{NEW_IMAGE}}`
- **Findings:** {{COUNT_TOTAL}} total — {{COUNT_CONFIRMED}} confirmed, {{COUNT_SUSPECTED}} suspected, {{COUNT_RECOMMENDATION}} recommendations

> OLD is the baseline for existing behavior, not the standard of correctness.
> Nothing here confirms that functionality works or fails — suspected items require
> manual verification.
>
> Findings are listed and numbered by severity (high first). Within a severity,
> confirmed observations come first, then suspected regressions, then recommendations.
> Each finding's Verification line shows which of the three it is.

<!--
  Repeat one severity section per severity that has findings, highest first:
  Critical, High, Medium, Low, Info. Omit a severity heading when it has no findings.
  Replace {{SEVERITY_TITLE}} with e.g. "High". Repeat the FINDING_BLOCK for each
  finding in that severity, in the order defined in references/report-fields.md.
-->
## {{SEVERITY_TITLE}} severity

<!-- FINDING_BLOCK -->
### {{id}} — {{title}}

- **Category / severity:** {{category}} ({{severity}})
- **Description:**
  - **OLD:** {{description_old}}
  - **NEW:** {{description_new}}
  - **Note:** {{description_note}}
- **Evidence:**
  {{evidence}}
- **Confidence:** {{confidence}}
- **Verification:** {{verification_status}}
- **Suggested fix:** {{suggested_fix}}
<!-- /FINDING_BLOCK -->

<!--
  Include this section only when IDs were renumbered since an earlier copy of the report
  (see "id" in references/finding-schema.md). Omit it otherwise.
-->
## ID mapping

IDs follow severity order, so they change when findings are added or a severity changes.
Earlier copies of this report use the previous IDs.

| Previous ID | Current ID |
|---|---|
| {{previous_id}} | {{current_id}} |
