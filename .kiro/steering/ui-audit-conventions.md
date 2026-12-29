# UI audit conventions (OLD vs NEW)

Working agreements for every audit in this project. Edit them to match your team.

## Workflow
- One report per screen or tab. Do not combine screens.
- Generate only the working audit while findings are being triaged. Run `npm run shareable` only when the findings are final.
- Always run `npm run annotate -- <screen>` after `npm run build-report`, then check that every image and video path in the HTML exists.
- A finding with its own screenshot pair needs `box.image` set to that NEW screenshot. If it is missing, the box is drawn on the default NEW screenshot.
- Copy screenshots and recordings into `screenshots/old|new` and `recordings/old|new|both`. Never cite a Downloads path.
- Recordings cannot be viewed by the AI. Say so in the finding note.

## Do not report (intentional changes)
- List design changes the team has agreed on here, so the audit skips them.

## Scope
- Desktop browser only. No narrow-window checks.
- Issues that exist in both OLD and NEW are still reported, with a note that they are not new.

## Wording
- Plain language for titles and descriptions. Name things as the screen labels them.
- Tester-reported behaviour: say "Confirmed by the tester during manual testing" in the note. Use `needs-manual-verification` only while the tester has not yet checked it.
- Behaviour found by hand with proof is `confirmed-visual`. Use category `ux` for misleading messages and missing validation.
- Tested scenarios are listed as "Verified that, ..." for working behaviour and "Observed that, ..." for issues.
- Lower-impact polish items are `info` recommendations.
