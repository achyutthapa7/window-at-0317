# 03 --- UX Flows and Information Architecture

## The Window at 03:17

## 1. Experience principles

1.  The building is the primary navigation metaphor.
2.  The daily moment is the primary content.
3.  The original moment always has visual priority over responses.
4.  No conventional infinite feed.
5.  No account wall before reading.
6.  Every interaction should be understandable without instructions.
7.  The visitor should never lose the way back to the building.

## 2. Main experience states

-   **Arrival / Scene loading:** atmospheric scene or poster fallback,
    loading state is calm and informative.
-   **Building / Before opening:** current cycle is visible; next
    release countdown is shown.
-   **Building / Daily window active:** one window is illuminated and
    selectable.
-   **Window approach:** camera transition toward the selected window.
-   **Moment reading:** focused story layout.
-   **Responses:** curated responses are revealed as a secondary layer.
-   **Leave a response:** compact response composer.
-   **Leave a moment:** focused submission composer.
-   **Submission confirmation:** acknowledgment that the moment has been
    received for review.
-   **Archive exploration:** historical windows and dates.
-   **Archived moment reading:** same reading pattern, clearly marked as
    archived.
-   **Error / fallback:** content remains accessible if WebGL or 3D
    assets fail.

## 3. Primary navigation

Keep top-level navigation minimal: - Building (home) - Archive - Leave a
moment - About / How it works - Sound toggle - Accessibility / reduced
motion controls where appropriate

Avoid adding social features, account menus, notifications, or a large
footer navigation to the core experience.

## 4. Flow A --- Discover today's moment

1.  Visitor arrives.
2.  Scene loads with a clear fallback.
3.  Visitor sees the building and understands that one window is
    special.
4.  A subtle label communicates "Today's window" and the global release
    cycle.
5.  Visitor selects the illuminated window.
6.  Camera approaches the window.
7.  Window opens; interior is revealed.
8.  Moment reading view appears.
9.  Visitor can read, reveal responses, respond, or return to building.

Success condition: a first-time visitor can find and read today's moment
without needing an account or explanation.

## 5. Flow B --- Before the daily opening

1.  Visitor arrives before the next 03:17 UTC release.
2.  The interface communicates that the next window has not opened yet.
3.  Show a countdown to the next global opening.
4.  The visitor can explore the archive and submit a moment.
5.  Do not reveal the selected but unpublished story.
6.  Do not create separate opening states for different countries.

The current published moment remains accessible until the next global
release.

## 6. Flow C --- Global release transition

At 03:17 UTC: 1. The site recognizes the new daily release from
authoritative server state. 2. The previous daily moment moves into the
archive. 3. The selected new moment becomes current for all visitors. 4.
The building performs a restrained lighting/scene transition. 5. The new
daily window becomes the focal point. 6. Visitors already on the page
receive a smooth transition and a clear announcement. 7. Visitors
arriving afterward see the new moment immediately.

Avoid forcing a page reload. Avoid a loud sound or disruptive animation.

## 7. Flow D --- Read a moment

The reader should include: - Moment title or short heading, if
supplied. - Main text. - Publication date. - A subtle indication that
this was the shared daily window. - A response entry point. - A
return-to-building control.

The reader should not include: - User profile cards. - Like counts. -
Follower counts. - Ads interrupting the story. - A dense comment
sidebar. - Endless recommended content.

## 8. Flow E --- Respond to a moment

1.  Visitor chooses "Leave a response."
2.  A compact composer appears.
3.  Visitor writes a short response.
4.  The interface explains that responses may be reviewed before public
    display.
5.  Visitor submits.
6.  Show a calm confirmation.
7.  If approved, the response appears in the curated response
    collection.

### Response presentation rules

-   Show a limited set initially (for example, 3--5).
-   Offer "Reveal another response" or "See more responses."
-   Use generous vertical spacing.
-   No avatars or usernames by default.
-   No nested reply threads in the MVP.
-   No visible popularity ranking.
-   Do not show every response at once.
-   If no responses exist, use an intentional empty state rather than a
    blank area.

## 9. Flow F --- Submit a moment

1.  Visitor selects "Leave a moment."
2.  Explain the premise: a moment may be selected for a future daily
    window.
3.  Show a single focused writing field and clear length guidance.
4.  Explain anonymous publication and moderation.
5.  Visitor confirms consent and submits.
6.  Show confirmation that the submission has been received, not that it
    will definitely be published.
7.  The submission enters review.
8.  If selected, it is scheduled for a future global daily release.

### Submission UX requirements

-   No forced account creation.
-   No request for real-world identity.
-   Clear character limit and content guidance.
-   Clear consent and privacy language.
-   Warn users not to include personal contact details or information
    about other people without permission.
-   Provide a way to withdraw a submission before publication where
    operationally feasible.

## 10. Flow G --- Explore archive

1.  Visitor selects Archive.
2.  Camera widens to show the building's historical windows.
3.  Archived windows are distinguishable from the current one.
4.  Visitor selects a window/date.
5.  The camera approaches that window.
6.  The archived moment opens in the same reading layout.
7.  Visitor can return to the building or move to another archive
    window.

### Archive organization

-   Chronological history.
-   Visual grouping by floors, wings, or building sections may be used.
-   Do not place long titles or story excerpts across the facade.
-   The archive should feel like a physical history of the building, not
    a content management grid.

## 11. Response and moment separation

To prevent clutter: - Treat the featured moment as the main room. -
Treat responses as a secondary room or lower layer. - Treat submission
as a separate quiet space. - Keep the 3D building uncluttered. - Never
place response text directly across the facade. - Use progressive
disclosure: visitors choose to reveal more. - Keep the archive visually
separate from current-day participation.

## 12. Share behavior

A shareable link should open the exact published moment, including
archived moments. If it is the current moment, the visitor should see
the current window state. If it has been archived, the visitor should
see the archived state. Sharing must not expose private submission data
or moderation metadata.

## 13. Accessibility and error states

-   Provide keyboard navigation for all essential controls.
-   Ensure visible focus states.
-   Ensure story text contrast and readable font sizes.
-   Provide reduced-motion mode.
-   Sound off by default.
-   Provide non-WebGL fallback.
-   If the scene fails, visitors can still read the current moment and
    explore a simplified archive.
-   If release data cannot be loaded, show a clear retry state and do
    not guess the daily moment from the client clock.
