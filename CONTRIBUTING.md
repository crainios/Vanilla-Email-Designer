# Contributing

Contributions are welcome.

## Before opening a pull request

1. Keep the project framework-free.
2. Do not introduce jQuery, React, Vue, Angular or a required build tool.
3. Preserve the public JSON project format when possible.
4. Keep email export compatibility in mind.
5. Add or update translations for user-visible interface strings.
6. Update documentation when behavior changes.
7. Run the JavaScript syntax checks.

## Development

Serve the repository locally:

```bash
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080/demo/
```

## Style

- Vanilla JavaScript only.
- Prefer small, explicit APIs.
- Avoid application-specific backend assumptions.
- Keep media selection delegated to `onImageSelect()`.
