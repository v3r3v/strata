# Strata training workspace

A single-page Vite and React preview for training coordinators. The sample company, curriculum inventory and coordinator profile are fictional.

## Run locally

From this folder with Node.js and npm installed, use `npm ci` on first setup, then `npm run dev`. Open [the local workspace](http://127.0.0.1:5174/). The development server listens on the loopback address only.

## Try a new-hire plan

1. Select **Warehouse** under **Operations**. Use **Manage phases** to add a phase and save it. Drag a phase header or its icon in the timeline to change the onboarding sequence.
2. Drag a curriculum to another row to insert it there. Drop on a phase header or timeline icon to append it, even when the phase is collapsed. Use the plus beside a phase to assign one or more curricula. Select **New curriculum** to build one and arrange its trainings.
3. Select **Forklift Operation** to inspect the inherited plan. Select a curriculum and drag its trainings into order. This updates the shared definition everywhere it is assigned. Use **Edit curriculum** to add trainings or change their details.
4. Use the actions button on an inherited row to record an exception. **Exceptions** lists waived curricula, the decision location and reason. Restoring a curriculum in a narrower branch leaves other branches unchanged.
5. **Export** downloads a CSV of the selected location or the whole organization. Each row describes one training with its phase, curriculum, position, assignment and exception details.

## Navigate the workspace

- Press **Ctrl + K** or **Command + K** to open Quick find. Enter a location, curriculum, training name or curriculum ID. Use the arrow keys to choose a result, then press Enter.
- Select a phase below the illustration to focus on its curricula. **Add requirement** then defaults to that phase. Select the same phase again to return to the whole plan.
- Use the dotted handles with a mouse or touchscreen. Click or tap one for move options, or focus it and use the up and down arrow keys. Press Escape to cancel a drag. Moves save immediately and the confirmation offers **Undo** for the latest move.
- The header shows the full plan. Each phase time sums the required training minutes for one pass, excluding exceptions and future renewals.
- Use the button beside the Strata logo to hide or show the organization tree. At narrow widths it opens the tree in a drawer.

## Behavior and limits

- General requirements apply to all employees. Departments, areas and tasks can each add requirements and phases. New lower levels start with their parent's plan.
- A local sequence can move an inherited item without changing its source. The most specific assignment of a curriculum takes precedence. Exceptions attach to that particular assignment.
- Recurrence belongs to the curriculum assignment. Duration is the sum of the training minutes. Phases define sequence only, with no assumed dates or completion gates.
- This preview defines onboarding plans. It has no production backend, authentication, individual enrollment or completion tracking. Changes and the activity log use browser local storage for this origin. The last open location uses session storage. Use one editing tab and avoid entering sensitive personnel data.

## Verification

- `npm test` runs the data and inheritance tests.
- `npm run build` creates the production bundle.
- With Chrome installed and the Vite server running, `node tests/workflows.mjs` runs the browser workflows in a temporary profile. `node tests/drag.mjs` checks pointer, simulated touch and keyboard reordering, scrolling, cancellation, undo and persistence. `node tests/screens.mjs` records desktop, tablet and phone layouts in the ignored `.qa` folder.

The preview was checked in headless Chrome from 320 through 1440 CSS pixels, including keyboard dismissal, narrow navigation, assignment, sequencing, exceptions, persistence and CSV downloads. Physical device and screen reader testing remain open.
