# ChefAll

ChefAll helps restaurant kitchen teams answer three questions at the start of a shift: What ingredients do we have? What still needs to be prepared? Who is taking care of it?

We built ChefAll as a culinary degree project in Chile after seeing how easily a stock count or an unfinished prep task could get lost between shifts. The application is in use at one restaurant in Santiago. This repository includes the project source, demo screenshots, and a guide to the kitchen workflows.

[Download the source](./ChefAll-source-v134.zip) · [View screenshots](#screenshots-from-the-demo) · [Run locally](#run-locally)

## A shift handover in practice

Suppose the evening service needs six portions of a sauce and the morning team has prepared four. Before leaving, the cook records the four portions, notes that two are still needed, and assigns the remaining work. The evening cook can check the handover before starting prep, even if the two cooks never overlap. This is an illustrative example of the workflow.

## What the team records

| Kitchen routine | What staff record | How the next person uses it |
| --- | --- | --- |
| Inventory | Ingredient, quantity on hand, unit of measure, and minimum stock level | Check whether an ingredient is running low before planning prep. |
| Station prep and handover | Morning or evening shift, station, task, quantity, person responsible, and notes | See what is ready and pick up unfinished work. |
| Weekly cleaning | Cleaning task, scheduled shift, and completion status | See which tasks are due and which have already been completed. |
| Daily closing | Person responsible and photos of closing checks, such as refrigeration temperatures | Review the closing record and follow up on anything that needs attention. |

## How we assess its impact

We use three questions to guide evaluation: How often does a physical count match the inventory record? How many shift changes include a written handover? How many expected closing checklists are completed? These measures help us judge whether ChefAll is useful during service. This overview describes the measures; it does not report measured improvements.

## Development priorities

- Reduce the number of taps needed to update stock and record a handover on a phone or tablet.
- Connect digital orders with printed kitchen tickets so staff can enter each order once.
- Document how another restaurant can adapt the setup to its own stations, schedules, and routines.

## Source code and local setup

**[Download the ChefAll v134 source snapshot](./ChefAll-source-v134.zip)** and extract it. The archive contains the application screens, API routes, restaurant workflow logic, database schema and migrations, project assets, build scripts, and tests. It uses sample staff names and a placeholder administrator email. Live service records are stored separately from the application source.

Three files are also available to read directly on GitHub:

| File | What to look for |
| --- | --- |
| [Stock levels](./stock-level.ts) | How an ingredient is marked empty, low, or sufficiently stocked against its configured minimum. |
| [Reservation rules](./reservation-rules.ts) | How table capacity, opening hours, booking duration, and existing bookings determine available times. |
| [Kitchen printer bridge](./chefall-print-agent.py) | The local Python agent that retrieves print jobs and sends ESC/POS tickets to configured kitchen printers. |

### Run locally

Use Node.js 22.13 or later, npm, and a Linux shell. From the extracted folder containing `package.json`:

```sh
npm ci
npm run build
npm run dev
```

Open the address printed by Vite. The public demo route is `/demo`. The README inside the archive explains the database bindings, migration order, source layout, and test commands. To connect a real kitchen printer, see `docs/lab-orders-wayku.md` inside the archive.

## Screenshots from the demo

These are screenshots of ChefAll using demonstration data. The Spanish labels are the ones kitchen staff see in the application.

| Inventory | Prep checklist |
| --- | --- |
| ![Inventory screen with ingredient quantities and low-stock indicators](./chefall-inventory-demo.webp) | ![Morning and evening preparation tasks grouped by kitchen station](./chefall-checklist-demo.webp) |
| Check available quantities and flag ingredients that need attention. | Hand over a task with its status and assigned cook. |

| Weekly cleaning | Daily closing |
| --- | --- |
| ![Weekly cleaning view with calendar and scheduled tasks](./chefall-cleaning-demo.webp) | ![Closing record with date and evidence controls](./chefall-closing-demo.webp) |
| Review cleaning duties across the week. | Keep the closing record and photos together for the next shift. |

| Reservations | Customer loyalty |
| --- | --- |
| ![Booking form with available tables on a floor plan](./chefall-reservations-demo.webp) | ![Loyalty program setup and customer card settings](./chefall-loyalty-demo.webp) |
| Choose a table for an available time. | Configure a digital stamp card and its rewards. |

| Shift team | Restaurant selection |
| --- | --- |
| ![Team setup dialog for the shift](./chefall-team-demo.webp) | ![Restaurant selection page showing demo restaurants](./chefall-restaurants-demo.webp) |
| Assign people to kitchen stations for a shift. | Open the workspace for a particular restaurant. |

## Architecture

The interface uses React and TypeScript. Vinext and Vite build the application for a Cloudflare Worker. D1 stores records such as inventory movements, tasks, and reservations. R2 stores uploaded media, such as closing evidence. The Python print bridge runs near the kitchen printer so a digital order can reach a physical station. Printing is documented as a laboratory feature.
