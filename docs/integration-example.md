# Integration example

This example shows a typical application integration.

```html
<link rel="stylesheet" href="/vendor/vanilla-email-designer/src/email-designer.css">

<form id="newsletterForm" method="post">
    <input type="hidden" name="newsletter_json" id="newsletterJson">
    <input type="hidden" name="newsletter_html" id="newsletterHtml">

    <div id="emailDesigner"></div>

    <button type="submit">Save</button>
</form>

<script type="module">
import EmailDesigner from '/vendor/vanilla-email-designer/src/EmailDesigner.js';
import fr from '/vendor/vanilla-email-designer/src/lang/fr.js';

const editor = new EmailDesigner('#emailDesigner', {
    maxEmailSizeKb: 1024,
    translations: fr,
    socialIconBaseUrl: '/vendor/vanilla-email-designer/src/assets/social/',

    async onImageSelect() {
        const image = await openYourMediaLibrary();

        if (!image) {
            return null;
        }

        return {
            src: image.url,
            alt: image.alt || '',
            size: image.size,
            embedded: true
        };
    }
});

const savedProject = window.savedNewsletterProject || null;

if (savedProject) {
    editor.load(savedProject);
}

document
    .getElementById('newsletterForm')
    .addEventListener('submit', (event) => {
        try {
            const project = editor.getData();
            const html = editor.getHtml();

            document.getElementById('newsletterJson').value =
                JSON.stringify(project);

            document.getElementById('newsletterHtml').value = html;
        } catch (error) {
            event.preventDefault();
            console.error(error);
            window.alert('The newsletter could not be serialized.');
        }
    });
</script>
```

## Recommended storage model

Store two separate values:

```text
newsletter_json  -> editable project
newsletter_html  -> generated email export
```

This makes it possible to reopen the project while keeping a ready-to-send HTML representation.

## Sending

Before sending, your backend may:

1. personalize merge variables;
2. replace `{{unsubscribe_url}}`;
3. replace `{{online_url}}`;
4. convert local images to CID attachments if desired;
5. generate a text alternative;
6. send through SMTP or an email API.
