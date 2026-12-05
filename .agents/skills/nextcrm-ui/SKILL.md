---
name: nextcrm-ui
description: Use for ANY change to the NextCRM frontend in apps/web (pages, components, styling, copy). Project design rules and guardrails so UI work stays consistent, incremental and safe.
---

# NextCRM UI rules

NextCRM is a B2B product for e-commerce businesses. The UI must look like a trustworthy business tool, not a developer console or a template.

## Work incrementally

- Change only what the task names. Do not rewrite page logic, handlers, data fetching or routing while restyling.
- Keep the existing component structure unless the task says to restructure it. Prefer editing classes and markup over creating new abstractions.
- No new dependencies unless the task explicitly asks for one (for example a chart library for a charts task).
- Keep each change small enough to review as a single diff. If a task is large, do the first coherent slice and say what remains.

## Design tokens

- Use the `crm-*` colors, fonts and spacing already in `apps/web/tailwind.config.js`. Never hard-code hex colors in components. If a new color is needed, add a named token to the config.
- Fonts: IBM Plex Sans for body, Space Grotesk for headings. JetBrains Mono is only for genuinely code-like values (IDs, phone numbers, API keys), never for labels or badges.
- Status colors are semantic: green = success, amber = pending or warning, red = error or failed, grey = neutral. Use the same chip style everywhere.

## Typography

- Body text 14px, secondary text 13px, nothing smaller than 12px. Do not use arbitrary sizes like `text-[9px]`, `text-[10px]` or `text-[11px]`.
- No ALL-CAPS, wide-tracking, monospace micro-labels. Labels are sentence case, 13px, medium weight.
- Clear hierarchy: one page title, section titles, then body. Do not make everything the same size and weight.

## Wording

- All user-facing text must be written for a business owner. Never expose implementation details in the UI: no "httpOnly", JWT, cookies, Prisma, BullMQ, queue names, or internal IDs unless the user needs the ID.
- Prefer plain, specific verbs on buttons ("Send campaign", "Connect store"), not generic ones ("Submit", "Process").

## Layout and components

- Cards: consistent padding (`p-5`), radius and border from the existing style. Vertical rhythm with `gap-4` or `gap-6`.
- Every interactive element has a visible hover and a `focus-visible` ring. Primary buttons are at least 36px tall.
- Inputs always have a visible label and a clear error message.
- Layouts must still work at 1024px width.

## Every data view needs all of these states

- **Loading:** a skeleton that matches the final layout, not just a spinner.
- **Empty:** a short explanation and one clear next action.
- **Error:** a plain-language message with a retry action.
- **Stale data:** never show numbers under a label that does not match them.

## Safety rules (UI tasks must never break these)

- Do not change API contracts, auth, cookies, tenant scoping or anything under `apps/api`, `apps/worker` or `packages/` unless the task explicitly says so.
- Never read, print, edit or commit `.env` files or secrets.
- Never use real customer names, phone numbers or message content in mock data, screenshots or examples. Use obviously fake sample data.
- The production database and Redis are shared. Do not start the API or worker, and do not run anything that connects to them.

## Verification

- Run the TypeScript check for the web app: `npx tsc --noEmit -p apps/web/tsconfig.json`. Report new errors separately from existing ones.
- Do not leave build output (`dist/`) in the repo, and restore `apps/web/tsconfig.tsbuildinfo` if a build modifies it.
- Visual check: you may run only the Vite dev server and look at pages that need no backend (the login page). For pages that need data, do not run the backend. List what the user should check by hand instead.
- Do not commit or push. Leave changes uncommitted for review.

## Report back

List every file changed, a one-line summary of each change, anything you chose not to do, and anything surprising you noticed but did not change.
