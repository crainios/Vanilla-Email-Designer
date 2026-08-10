# Project JSON format

The editable project returned by `editor.getData()` is a plain JavaScript object.

Current project schema version:

```json
{
  "version": 1,
  "settings": {
    "width": 600,
    "backgroundColor": "#f3f4f6",
    "contentBackgroundColor": "#ffffff"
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

Typical fields:

```json
{
  "width": 600,
  "backgroundColor": "#f3f4f6",
  "contentBackgroundColor": "#ffffff"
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
- footer defaults;
- nested-column text defaults;
- structural header / footer position.

Applications should store the project JSON without altering its internal block structure.
