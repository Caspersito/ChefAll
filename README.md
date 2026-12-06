# ChefAll

ChefAll helps restaurant kitchen teams answer three questions at the start of a shift: What ingredients do we have? What still needs to be prepared? Who is taking care of it?

We built ChefAll as a culinary degree project in Chile after seeing how easily a stock count or an unfinished prep task could get lost between shifts. The application is in use at one restaurant in Santiago. This repository documents the project and how the kitchen team uses it.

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
