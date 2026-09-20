# API

## Constructor

```javascript
new EmailDesigner(selector, options)
```

Options:

- `width`
- `backgroundColor`
- `contentBackgroundColor`
- `maxEmailSizeKb`
- `requiredFooter`: automatically adds and protects a footer containing the
  unsubscribe and online-version links
- `translations`
- `socialIconBaseUrl`
- `onImageSelect(block)`

```javascript
const editor = new EmailDesigner('#emailDesigner', {
    requiredFooter: true
});
```

`requiredFooter` is controlled by the initialization options. A value stored in
an imported project cannot disable this integration rule.

## getData()

Returns the editable project object.

## load(project)

Loads a version 1 project.

## importHtml(html, options)

Imports a legacy newsletter into one editable rich-text block and returns the
new version 1 project. Escaped HTML is decoded and unsafe active content is
removed. When present, `.email-container` is imported by default.

```javascript
const project = editor.importHtml(legacyHtml);
```

Options:

- `contentSelector`: CSS selector for the part of the document to import
- `align`, `fontSize` (in points), `color`, `padding`: imported block presentation
- `settings`: optional project presentation settings

This method preserves legacy HTML but does not reconstruct it as native
heading, image, column, button, header or footer blocks.

## getHtml()

Returns the email-oriented HTML export.
