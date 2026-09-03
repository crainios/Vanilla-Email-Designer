# Vanilla Email Designer

A lightweight visual email designer written in **Vanilla JavaScript**.

**No React. No Vue. No Angular. No jQuery. No build step required.**

Vanilla Email Designer provides a block-based interface for composing HTML emails while keeping the editable project structure separate from the exported email HTML.

**[Try the live demo](https://anshare.net/crainios/Vanilla-Email-Designer/)**

## Features

- Visual block editor
- Inline text editing
- Bold, italic, underline, text color, font size and alignment
- Heading, text, image, button, divider and spacer blocks
- One- and two-column layouts
- Reorderable items inside columns
- Single locked header and footer
- Optional required footer with protected unsubscribe and online-version links
- Social / website links in the footer
- Undo / redo
- Desktop and mobile preview
- Editable JSON project format
- Legacy HTML newsletter import
- Email-oriented HTML export
- External media-library hook
- Internationalization with language files
- About dialog with project information, license and GitHub link
- English fallback and French translation included
- No framework and no build tool required

![Vanilla Email Designer interface](docs/images/vanilla-email-designer.png)

## Quick start

Clone or extract the project, then serve it over HTTP:

```bash
python3 -m http.server 8080
```

Open:

```text
http://localhost:8080/demo/
```

ES modules cannot reliably be tested by opening `demo/index.html` directly with `file://`; use a local HTTP server.

## Basic integration

```html
<link rel="stylesheet" href="/vanilla-email-designer/src/email-designer.css">

<div id="emailDesigner"></div>

<script type="module">
import EmailDesigner from '/vanilla-email-designer/src/EmailDesigner.js';
import fr from '/vanilla-email-designer/src/lang/fr.js';

const editor = new EmailDesigner('#emailDesigner', {
    translations: fr,
    requiredFooter: true,
    socialIconBaseUrl: '/vanilla-email-designer/src/assets/social/',

    async onImageSelect() {
        // Open your own media library here.
        return {
            src: '/uploads/image.jpg',
            alt: 'Description'
        };
    }
});
</script>
```

Without the `translations` option, the interface uses English.

## Main API

```javascript
const project = editor.getData();
const html = editor.getHtml();

editor.load(project);

// One-time migration when only an old HTML newsletter is available:
const migratedProject = editor.importHtml(legacyHtml);
```

The **JSON project is the editable source**.
The **HTML output is the export intended for email sending**.

Do not use the generated HTML as the primary format for reopening a newsletter in the editor.

## Internationalization

English is the built-in fallback language.

French:

```javascript
import fr from './src/lang/fr.js';

const editor = new EmailDesigner('#emailDesigner', {
    translations: fr
});
```

Spanish:

```javascript
import fr from './src/lang/es.js';

const editor = new EmailDesigner('#emailDesigner', {
    translations: es
});
```

Partial translation overrides are supported:

```javascript
const editor = new EmailDesigner('#emailDesigner', {
    translations: {
        components: {
            footer: 'Legal footer'
        }
    }
});
```

See [Internationalization](docs/internationalization.md).

## Documentation

- [API](docs/api.md)
- [Components](docs/components.md)
- [Project JSON format](docs/project-format.md)
- [Saving and loading](docs/save-load.md)
- [Image picker integration](docs/image-picker.md)
- [Internationalization](docs/internationalization.md)
- [Integration example](docs/integration-example.md)
- [Email export and compatibility](docs/email-export.md)
- [Release checklist](docs/release-checklist.md)

## Email sending

Vanilla Email Designer only produces HTML. It does not send email and does not impose a backend.

Your application remains responsible for:

- storing the JSON project;
- storing or generating the HTML export;
- replacing application placeholders such as `{{unsubscribe_url}}` and `{{online_url}}`;
- embedding images with CID if required;
- sending the message through your SMTP / email provider.

## License

Vanilla Email Designer is open source software distributed under the copyleft **GNU Affero General Public License v3.0 (AGPL-3.0)**.

Vanilla Email Designer est un logiciel open source distribué sous licence copyleft **GNU Affero General Public License v3.0 (AGPL-3.0)**.

See the [`LICENSE`](LICENSE) file for the complete license text.

## AI-assisted development

Vanilla Email Designer is a project initiated, directed and validated by **François Milhiet**.

Its design and development were carried out in collaboration with **OpenAI's ChatGPT**, through a series of prompts, analyses, iterations and validations.

Functional direction, architectural decisions, trade-offs, real-world testing and final validation remain under the responsibility of the project's initiator. ChatGPT acts as an assistant for design, programming, documentation and review.

This AI-assisted development approach is an integral part of Vanilla Email Designer's history and is disclosed here in the interest of transparency.

## Une construction assistée par intelligence artificielle

Vanilla Email Designer est un projet initié, dirigé et validé par **François Milhiet**.

Sa conception et son développement ont été réalisés en collaboration avec **ChatGPT d’OpenAI**, au fil d’une série de prompts, d’analyses, d’itérations et de validations.

Les orientations fonctionnelles, les choix d’architecture, les arbitrages, les essais en conditions réelles et la validation finale restent conduits par l’initiateur du projet. ChatGPT intervient comme assistant de conception, de programmation, de documentation et de contrôle.

Cette méthode de développement assisté par intelligence artificielle fait partie intégrante de l’histoire de Vanilla Email Designer et est indiquée ici dans un souci de transparence.
