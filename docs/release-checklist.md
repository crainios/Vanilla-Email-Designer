# Release checklist

Use this checklist before publishing a release.

## Code

- [ ] `node --check src/EmailDesigner.js`
- [ ] `node --check src/lang/en.js`
- [ ] `node --check src/lang/fr.js`
- [ ] demo loads through a local HTTP server
- [ ] editor opens in English without `translations`
- [ ] editor opens in French with `translations: fr`
- [ ] JSON export works
- [ ] JSON reload works
- [ ] HTML export works

## Components

- [ ] header is unique and locked at the top
- [ ] footer is unique and locked at the bottom
- [ ] text paste is sanitized to plain text
- [ ] text formatting works
- [ ] heading and text block background colors are preserved in editor and export
- [ ] one-column nested items work
- [ ] two-column nested items work
- [ ] images use the application picker callback
- [ ] border settings render and export correctly

## Email

- [ ] exported HTML opens correctly in a browser
- [ ] test email renders header and content images
- [ ] unsubscribe placeholder is replaced by the backend
- [ ] online-version placeholder is replaced by the backend
- [ ] mobile rendering checked
- [ ] desktop rendering checked

## Repository

- [ ] version updated in `package.json`
- [ ] `CHANGELOG.md` updated
- [ ] `README.md` reviewed
- [ ] `LICENSE` present
- [ ] no private URLs, credentials or application-specific paths
- [ ] Git tag matches package version
