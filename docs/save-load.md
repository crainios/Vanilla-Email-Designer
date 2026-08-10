# Saving and loading

Store the editable JSON project separately from the exported email HTML:

```javascript
const json = JSON.stringify(editor.getData());
const html = editor.getHtml();
```

Use the JSON to reopen a newsletter in the designer.
Use the HTML as the sending/export format.
