---
title: Heathrow Surveying App
summary: A draft case study on organising RAAC survey records so an engineer can follow an assessment back to the original observation.
category: Software & surveying
tags: [Laravel, Data workflows, RAAC assessment]
order: 3
status: draft
visual: grid
visualCaption: "Concept sketch: a marked observation on a survey grid. No project or location data is shown."
---
## Follow an assessment back to the observation

Survey observations and engineering assessments have different jobs. The observation records what someone could see at the time. The assessment records what an engineer concluded from it. If the two are flattened into one field, a reviewer can lose the distinction between what was seen, what was inferred and what remains unknown.

## What the workflow needs to preserve

The brief describes a Laravel data platform for RAAC assessment. A useful way to explain the workflow is to start with one hypothetical survey item:

1. **Identify the item.** Record its location and an identifier that stays with it if the display name changes.
2. **Keep the observation.** Attach the evidence and record the limits of access or visibility on the day.
3. **Record the assessment separately.** Keep the reasoning linked to the observation, and make it possible to revisit that link if new evidence comes in.

Those steps explain the design problem without implying a particular inspection workflow was implemented. An item that could not be inspected should read differently from one that was inspected with no issue recorded.

## Where this case study stands

The example is illustrative; it contains no survey or client data. The project description, split of responsibilities and delivery evidence still need approval before this can become a client reference.
