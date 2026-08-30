# Saving and loading

Store the editable JSON project separately from the exported email HTML:

```javascript
const json = JSON.stringify(editor.getData());
const html = editor.getHtml();
```

Use the JSON to reopen a newsletter in the designer.
Use the HTML as the sending/export format.

## Importing an older HTML newsletter

When no editable JSON project exists yet, import the old HTML once and save the
returned version 1 project:

```javascript
if (savedProject) {
    editor.load(savedProject);
} else if (legacyHtml) {
    const migratedProject = editor.importHtml(legacyHtml);
    // Store migratedProject as the editable JSON source.
}
```

Do not assign a complete legacy document directly to a text block's `content`.
`importHtml()` decodes escaped markup, extracts the useful email container and
removes active content that must not be injected into the editor.

For compatibility with existing integrations, `load()` also recognizes legacy
text blocks containing entity-encoded (`&lt;p&gt;`) or backslash-escaped
(`\<p>`) tags and migrates their content automatically.
