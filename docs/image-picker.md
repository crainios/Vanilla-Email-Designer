# Image picker

The editor does not impose an upload backend or media manager.

```javascript
const editor = new EmailDesigner('#emailDesigner', {
    async onImageSelect(block) {
        const selected = await openYourMediaLibrary();

        return {
            src: selected.url,
            alt: selected.alt || '',
            size: selected.size,
            embedded: true
        };
    }
});
```

Return `null` when the user cancels.

`size` is the original file size in bytes. Set `embedded: true` only when the
host application will actually attach the image to the message (for example as
a CID image). Remote images should use `embedded: false` or omit the property;
only their HTML then contributes to the estimated message size.
