# Internationalization

Vanilla Email Designer uses plain JavaScript translation objects.

English is imported by the core and acts as the fallback dictionary.

## Use French

```javascript
import EmailDesigner from '../src/EmailDesigner.js';
import fr from '../src/lang/fr.js';

const editor = new EmailDesigner('#emailDesigner', {
    translations: fr
});
```

## Create another language

Copy `src/lang/en.js` to a new file such as `src/lang/de.js` and translate
the values while keeping the keys unchanged.

Translations are deep-merged over the English fallback, so a file may be
partial.

## Runtime override

```javascript
const editor = new EmailDesigner('#emailDesigner', {
    translations: {
        toolbar: {
            desktop: 'Large screen'
        }
    }
});
```

Placeholders use `{name}` syntax, for example:

```javascript
linkNumber: 'Link {number}'
```
