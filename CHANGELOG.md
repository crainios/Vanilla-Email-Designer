# Changelog

## 0.1.12

- Add padding and border properties to text items inside column components
- Apply nested text padding and borders in the editor and exported email HTML
- Add compatible defaults when loading older JSON v1 projects

## 0.1.11

- Add a background-color property to text items inside one- and two-column components
- Apply nested text backgrounds in the editor and exported email HTML
- Preserve the visual appearance of older JSON v1 projects during migration

## 0.1.10

- Resize top-level and column images directly with a mouse or pointer handle
- Preserve image proportions and persist widths from 10% to 100%
- Record a single undo history entry when a resize gesture finishes

## 0.1.9

- Use points (`pt`) instead of pixels for newsletter text sizes
- Convert existing JSON v1 font sizes from pixels to points while preserving their visual scale
- Convert editor-generated inline `font-size` declarations during migration and legacy HTML import
- Persist `settings.fontSizeUnit` so projects are converted only once

## 0.1.8

- Add a block background-color property to heading and text components
- Apply heading and text backgrounds in both the editor and exported email HTML
- Migrate older JSON v1 projects using the project content background color
- Fall back to the existing toolbar translation when an older language file lacks the new background-color property label

## 0.1.7

- Fix contextual toolbar coordinates inside the scrollable editing stage
- Reposition the contextual toolbar during editor, page and responsive scrolling
- Keep the toolbar within the visible horizontal and vertical editor bounds
- Allow horizontal toolbar scrolling on narrow screens

## 0.1.6

- Add `importHtml()` for migrating legacy HTML newsletters to editable JSON v1 projects
- Decode escaped legacy markup and extract the email content container
- Migrate entity-encoded and backslash-escaped HTML automatically during `load()`
- Remove unsafe active content and attributes before inserting imported HTML in the editor
- Document the one-time HTML-to-JSON migration workflow
- Add the `requiredFooter` initialization option with automatic migration and deletion protection
- Keep the empty-editor insertion guidance visible when only structural blocks are present
- Add a translated About dialog with version, project credits, license and GitHub link
- Add the project SVG icon and use it for the About toolbar button

## 0.1.5

- Restore valid JavaScript by resolving nine accidentally committed merge conflicts
- Remove duplicate settings initialization without changing JSON v1 compatibility
- Adding text background color
- Spanish added to the languages

## 0.1.4

- Estimate the UTF-8 HTML and embedded-image MIME/base64 message size
- Add a configurable `settings.maxEmailSizeKb` warning threshold
- Show normal, near-limit and exceeded states without blocking save or export
- Accept optional `size` and `embedded` metadata from `onImageSelect()`
- Preserve JSON schema v1 compatibility and migrate older projects
- Configure the size limit only through the initialization option and use it when loading projects
- Keep the compact size indicator readable when older language files are still present
- Include the latest nested-column and insert-menu fixes

## 0.1.3

- Expand public documentation
- Document all components and project JSON format
- Add complete integration example
- Add email export / compatibility notes
- Add release checklist
- Add `CONTRIBUTING.md`, `SECURITY.md` and `.gitignore`
- Improve the standalone demo with English / French switching
- Add package metadata for public distribution

## 0.1.2

- Change project license from MIT to GNU Affero General Public License v3.0 (AGPL-3.0)
- Add AI-assisted development disclosure in English and French
- Update package metadata

## 0.1.1

- Fix immediate heading alignment refresh in the editor

## 0.1.0

- First public packaging as Vanilla Email Designer
- English fallback dictionary
- French language file
- Deep-merged translation overrides
- Generic media-library hook
- JSON save/load
- Email HTML export
