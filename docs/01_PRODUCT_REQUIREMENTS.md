# 01 --- Product Requirements

## The Window at 03:17

## 1. Product vision

The Window at 03:17 is an internet-native, immersive storytelling
experience. It presents a large, mysterious building at night. Once
every day, at exactly 03:17 UTC, one illuminated window opens and
reveals a selected anonymous human moment.

The experience should create curiosity, intimacy, anticipation, and a
feeling of shared participation. It must not look or behave like a
conventional social network, anonymous confession board, blog, or
content feed.

### Product promise

**One building. One window. One moment. Every day.**

### Emotional outcome

A visitor should feel that they discovered something private and human,
want to explore the building's history, and consider leaving a moment of
their own.

## 2. Audience

-   Global, general internet audience.
-   Visitors may arrive from social links, direct visits, or word of
    mouth.
-   No assumption of a specific age, country, language, or cultural
    background.
-   The experience must work across time zones, devices, and connection
    qualities.

## 3. Global daily opening

### Decision

The release is global and synchronized at **03:17 UTC**, once per UTC
calendar day.

### Expected behavior

-   There is one daily featured moment worldwide.
-   Every visitor sees the same current featured moment during the same
    daily cycle.
-   A visitor's local timezone changes only how the time is displayed,
    not when the release occurs.
-   The current moment remains available throughout the daily cycle.
-   At the next 03:17 UTC release, the previous moment becomes an
    archived moment and the new selected moment becomes current.
-   A visitor who is already on the site during the release should
    experience a deliberate transition, not a jarring page refresh.
-   A visitor arriving after the release sees the current moment
    immediately.
-   A visitor arriving shortly before the release sees a countdown and
    the currently active moment/archive state, but cannot access the
    unreleased moment.

### Time presentation

Always identify the canonical time as **03:17 UTC**. The interface may
additionally show the visitor's local equivalent, clearly labelled as
local time. Never imply that local time controls the release.

### Reliability requirement

The release state must be determined from authoritative server time and
a single globally published daily record. Client clocks must not decide
whether a window has opened.

## 4. Core product areas

1.  **The Building** --- immersive 3D entry point and navigation
    metaphor.
2.  **The Daily Window** --- the single current featured moment.
3.  **The Moment Reader** --- calm, focused reading experience.
4.  **Responses** --- a limited, curated set of replies attached to the
    moment.
5.  **Leave a Moment** --- submission experience for future daily
    selection.
6.  **The Archive** --- historical moments represented as windows in the
    building.
7.  **Moderation** --- private review and safety tools for operators.
8.  **Release State** --- global daily schedule, current moment, next
    opening countdown.

## 5. Visitor capabilities

### 5.1 Discover today's moment

-   Identify the one currently illuminated/active window.
-   Open it with a deliberate, cinematic interaction.
-   Read the featured moment without competing interface elements.
-   Understand the moment's date and that it is shared globally.
-   Return to the building after reading.

### 5.2 Respond to the moment

-   Submit a short, text-based response.
-   Responses must be visually subordinate to the original moment.
-   Responses should be displayed in a curated, paginated or
    progressively revealed presentation---not a dense social comment
    stream.
-   The product must not expose response authors' personal identity by
    default.
-   The interface must explain that responses may be reviewed or
    moderated before appearing.
-   Visitors must be able to report an inappropriate response.

### 5.3 Leave a moment

-   Submit a short anonymous story/moment for possible future selection.
-   Explain that submission does not guarantee publication.
-   Explain that submissions may be edited for spelling, length,
    formatting, or safety while preserving meaning.
-   Explain whether and how a submission can be removed before
    publication.
-   Collect only information necessary to operate the service.
-   Do not request a real name, phone number, address, or social profile
    as a condition of submission.
-   Provide a clear consent statement for publication and moderation.

### 5.4 Explore the archive

-   Past moments remain accessible after their daily cycle ends.
-   Archive exploration should feel like looking through older windows
    in the building.
-   Each archive item has a date and a short preview.
-   The archive should not resemble an infinite feed or a generic grid
    of cards.
-   Search/filter may be deferred from the MVP; if included, it must not
    undermine the architectural metaphor.

## 6. Moment content model --- product-level requirements

A moment should have: - A unique internal identifier. - A publication
date and canonical release cycle. - A title or short identifying phrase,
where appropriate. - Main text. - Optional editorial category or mood
used internally. - Publication status (draft, pending review, approved,
scheduled, published, archived, rejected, removed). - Consent and
moderation status. - Optional curated responses. - A clear relationship
to its daily window in the building.

A response should have: - A unique identifier. - Parent moment
identifier. - Short text. - Submission time. - Review status. - Report
status. - No public profile or follower relationship in the MVP.

## 7. MVP scope

### Must have

-   One 3D building scene.
-   One clearly identifiable daily window.
-   Global 03:17 UTC release behavior.
-   Current moment reading experience.
-   Anonymous moment submission.
-   Response submission and curated display.
-   Archive represented in the building.
-   Moderation and reporting.
-   Responsive desktop/mobile experience.
-   Reduced-motion and low-performance fallback.
-   Clear loading, empty, error, closed, and release states.

### Should have

-   Countdown to next opening.
-   Shareable link to the current/archived moment.
-   Small number of curated responses.
-   Sound toggle, off by default.
-   A simple editorial interface for selecting and scheduling moments.

### Not in MVP

-   Public user profiles.
-   Follower/friend system.
-   Direct messaging.
-   Live chat.
-   Likes, popularity rankings, or leaderboards.
-   AI-generated stories presented as real submissions.
-   Real-time multiplayer avatars.
-   Complex paid membership.
-   NFTs, tokens, crypto, or speculative ownership.
-   User-controlled building construction.
-   Multiple daily windows or region-specific releases.

## 8. Core visitor journey

1.  Visitor lands on a dark, atmospheric night scene.
2.  The building is revealed with restrained camera movement and
    realistic lighting.
3.  The active window is visually distinguishable.
4.  Visitor selects the window.
5.  Camera approaches the selected window; the reading experience opens.
6.  Visitor reads the moment in a quiet, focused layout.
7.  Visitor may reveal a small curated set of responses.
8.  Visitor may leave a response or submit their own moment.
9.  Visitor returns to the building and may explore previous windows.
10. Visitor can share a link to a specific published moment.

## 9. Product acceptance criteria

-   The same daily moment is shown to visitors in Nepal, Europe, and the
    Americas during the same UTC cycle.
-   Refreshing the page does not produce a different current moment.
-   Local timezone differences do not create separate content releases.
-   A new moment becomes current at 03:17 UTC.
-   The previous moment becomes archived without disappearing.
-   Reading remains comfortable on a phone.
-   Responses never visually overwhelm the original story.
-   Submissions clearly explain review and publication consent.
-   Visitors can report content.
-   The 3D experience has a usable non-3D/reduced-motion fallback.
-   The site remains navigable if WebGL is unavailable.
