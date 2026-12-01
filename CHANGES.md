.. Copyright (C) 2023 MESH Research.

    Invenio Modular Detail Page is free software; you can redistribute it
    and/or modify it under the terms of the MIT License; see LICENSE file for
    more details.

# Changes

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
