# ADR-124: What Review opens with is a synced preference, and prefs go to format 4
Date: 2026-12-23   Status: **Proposed** (Chris asked for the setting; the format bump follows ADR-097)   Relates to: ADR-061, ADR-097, ADR-118

## Context

Since v10.10 the Review panel opened empty each session. Chris wants a default
he picks in Settings › General, History, Reselect and Layers until changed.

## Decision

1. **`Preferences.reviewSections`**: an ordered list of at most three section
   keys, appended last in `serializePreferences`. `normalizeReviewSections`
   (`app/src/lib/reviewSections.ts`) drops unknown keys and repeats. Missing
   means the default three; an empty list is a choice.
2. **Only the default is saved.** What the user adds or closes in the panel is
   still session-only and never writes the preference.
3. **A default that arrives from another tab or device** shows only if the
   panel has not been arranged by hand in this session. Settings' own Apply
   always shows it.
4. **`PREFS_FORMAT` 3 → 4**, so `reconcile.ts` holds an older build's push
   instead of letting it erase the choice.

## Consequences

- ADR-118: the previous release (v10.10, format 3) opens a format-4 blob and
  keeps every other preference; it drops `reviewSections`.
- As in ADR-097, a device on an old build holds its own preference changes
  back from the account until it updates.

## Alternatives considered

- **Remember the last arrangement instead of a setting.** Rejected: closing a
  section for a minute would change what the panel opens with.
- **Per device, not synced.** Rejected: every other General setting syncs.
