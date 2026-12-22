# Changes

## 0.5.6 (2026-12-18)

- **Publishing details**: Make ISBN identifiers link properly to an ISBN
  resolver (wikipedia) and make identifiers generally omit the anchor element if
  no landing page link format is available for the identifier.

## 0.5.5 (2026-12-18)

- **Security**: Ensure transitive orjson dependency is excluded.

## 0.5.4 (2026-12-11)

- **Details display**: Update default display family configuration to include a
  "published in" string if appropriate titles are available (journal, imprint,
  or kcr:project_title).

## 0.5.3 (2026-12-10)

- **Published-in**: Add central utilities for generating composite publication
  lines, for use in other parts of the application (like search result items).

## 0.5.2 (2026-12-08)

- Creator/contributors: Update search links to use new aliases that try to
  resolve KC users.

## 0.5.1 (2026-12-07)

- File Preview:
  - Auto-size iframe height for image previews by measuring the loaded image
    content. Expand iframe on audio preview errors so Video.js error messages
    are readable.
  - Video preview: on Video.js failure, replace stock error with short message +
    Download
- Publishing Details:
  - New "Department" panel (kcr:institution_department) for non-thesis records.
  - Improved duration/sizes detection — added abbreviations (mins, sec, hrs,
    etc.) and case-insensitive matching. Audiovisual resource types always label
    metadata.sizes as Duration.
  - Fixed truthiness guards on .filter() → .some() for identifiers and added
    .length checks for formats, languages, and media (empty arrays are truthy in
    JS).
- Creatibutors:
  - Email identifier links no longer include "profile" in their aria-label/title
    (they link to mailto, not a profile page.
  - Byline button style cleanup
- Series: Render kcr:book_series (title/volume) in publication details
- Sidebar Details: Show attached heading and update its layout
- Subjects: Show section when only kcr:user_defined_tags (no schemed subjects)
- Resource Type Families: Mapped all audiovisual and audiovisual-\* resource
  types to the "audiovisual" display family.

## 0.5.0 (2026-12-01)

- **Google Scholar support**: Reintroduces hidden plain-html metadata on the
  initial page load so that legitimate crawler bots for Google Scholar find the
  information the need before React loads the dynamic detail page app. To avoid
  a flash of unstyled content we hide this visually using css.

## 0.4.0

- Added new file selector menu on the main content page
- Sidebar subjects (including keywords) clamp to ~8rem with animated Show more /
  Show less
- Resource type label in sidebar details links to a facet search for that type
- Content tab shows a prominent info message with external content URL(s) for
  metadata-only records (in place of file preview), and clamps the description
  the same way as when a file preview is present
- Bugfixes
  - fixed email icon in contributors tab
  - fixed file preview size when viewing images with upper-case extensions

## Version 0.3.1

- Added Bluesky sharing option

## Version 0.3.0-dev0

- Added ui for collection management
- Refactored record management menu
- Refactored all sidebar menus to allow accessible keyboard navigation
- Fixed display of event metadata
- Added display for work doi as well as version doi

## Version 0.1.0

- Initial public release.
