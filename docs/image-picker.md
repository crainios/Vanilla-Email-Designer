# Image picker

The editor does not impose an upload backend or media manager.

```javascript
const editor = new EmailDesigner('#emailDesigner', {
    async onImageSelect(block) {
        const selected = await openYourMediaLibrary();

        return {
            src: selected.url,
            alt: selected.alt || ''
        };
    }
});
```

Return `null` when the user cancels.
