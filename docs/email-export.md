# Email export and compatibility

`editor.getHtml()` returns HTML intended for email delivery.

The export favors traditional email-compatible structures, including presentation tables for major layout elements.

## Responsive behavior

The generated document includes a small media query for mobile layouts.

Two-column blocks are stacked on narrow screens.

## Images

The exported HTML contains ordinary `<img>` URLs.

Vanilla Email Designer does not:

- download images;
- upload images;
- embed images as CID attachments;
- rewrite remote image URLs.

These operations belong to the sending application.

## Dynamic content

JavaScript should not be included in email HTML.

If you need dynamic server-side content, generate it before sending or use a remote resource only when appropriate for your delivery model.

## Unsubscribe and online-version links

The footer exports:

```text
{{unsubscribe_url}}
{{online_url}}
```

The backend must replace them before sending.

## Client differences

Email clients differ significantly in CSS support.

Always test important campaigns in the target clients used by your audience.

The editor aims for conservative HTML, but no single HTML email can guarantee identical rendering in every client.
