# The Window at 03:17 --- Claude Project Pack

## Read this first

This pack defines the product, experience, visual direction,
requirements, and technical recommendations for **The Window at 03:17**.
It is a product/design specification, not an implementation plan or
source-code instruction.

### Product in one sentence

A mysterious, immersive 3D building on the internet reveals one
carefully selected anonymous human moment to the entire world once every
day at **03:17 UTC**.

## Documents in this pack

1.  `01_PRODUCT_REQUIREMENTS.md` --- product vision, scope, functional
    requirements, user journeys, content lifecycle, acceptance criteria.
2.  `02_DESIGN_DIRECTION.md` --- visual identity, immersive Three.js
    direction, lighting, architecture, atmosphere, motion, sound,
    responsive behavior.
3.  `03_UX_FLOWS_AND_INFORMATION_ARCHITECTURE.md` --- how visitors
    discover, read, respond, submit, and revisit moments without
    clutter.
4.  `04_CONTENT_SAFETY_AND_MODERATION.md` --- submission quality,
    privacy, moderation, reporting, consent, and operational safeguards.
5.  `05_TECH_STACK_AND_NONFUNCTIONAL_REQUIREMENTS.md` --- recommended
    stack and quality requirements, without implementation logic.
6.  `06_CLAUDE_WORKING_RULES.md` --- how Claude must inspect, plan,
    preserve scope, checkpoint, test, and document work.
7.  `The_Window_at_0317_Product_Requirements.pdf` --- consolidated
    requirements and diagrams.

## Non-negotiable product decisions

-   The opening happens once per day globally at **03:17 UTC**.
-   All visitors worldwide see the same featured moment for that daily
    cycle.
-   Do not use each visitor's local timezone to create separate
    openings.
-   The current moment stays available until the next global opening.
-   The archive is represented visually by the building's windows and
    rooms, not a conventional endless feed.
-   Reading and basic participation should be possible without creating
    an account.
-   The 3D building is the experience, not a decorative hero image. It
    must be immersive, tactile, atmospheric, and usable.
-   Never sacrifice readability, accessibility, mobile performance, or
    safety for visual effects.
-   Paid experiences are not part of the first MVP unless explicitly
    approved after the free experience is validated.

## Recommended first-release scope

Build a single polished building experience, one daily featured moment,
a carefully designed response panel, a submission flow, a curated
archive, and basic moderation/reporting. Avoid adding chat, public
profiles, follower systems, likes, leaderboards, or a generic social
feed.

## Important interpretation

"Once per day" means one **global release event** per UTC date, not one
opening per visitor. If someone visits after the release, they can see
that day's moment. If they visit before the next release, they see the
same moment as everyone else. The site should communicate the next
opening time clearly without exposing unreleased content.
