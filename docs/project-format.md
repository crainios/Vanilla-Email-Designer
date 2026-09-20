# Project JSON format

The editable project returned by `editor.getData()` is a plain JavaScript object.

Current project schema version:

```json
{
  "version": 1,
  "settings": {
    "width": 600,
    "backgroundColor": "#f3f4f6",
    "contentBackgroundColor": "#ffffff",
    "maxEmailSizeKb": 1024,
    "fontSizeUnit": "pt"
  },
  "blocks": []
}
```

## Important rule

The JSON project is the canonical editable representation.

The HTML returned by `editor.getHtml()` is an export format and should not be treated as a lossless project source.

## Top-level fields

### `version`

Current value:

```json
1
```

`editor.load()` rejects projects with an unsupported version or missing block array.

### `settings`

Global email settings.

`maxEmailSizeKb` is supplied by the host application when the editor is
initialized. Its initialization value takes precedence when a project is loaded
and is then persisted in the returned project JSON.

Typical fields:

```json
{
  "width": 600,
  "backgroundColor": "#f3f4f6",
  "contentBackgroundColor": "#ffffff",
  "maxEmailSizeKb": 1024,
  "fontSizeUnit": "pt"
}
```

### `blocks`

Ordered array of blocks.

Each block contains at least:

```json
{
  "id": "unique-id",
  "type": "text",
  "options": {}
}
```

The exact fields depend on the component type.

## Compatibility

When loading older version-1 projects, the editor normalizes some missing fields, including:

- border defaults;
- heading and text block background defaults;
- pixel-to-point font-size conversion when `settings.fontSizeUnit` is missing;
- footer defaults;
- nested-column text defaults;
- nested-column text background colors, padding and borders, with compatible defaults when missing;
- structural header / footer position.
- the default maximum email size when `settings.maxEmailSizeKb` is missing.
- a required footer when the initialization option `requiredFooter` is enabled.

Applications should store the project JSON without altering its internal block structure.
