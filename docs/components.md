# Components

Vanilla Email Designer currently provides the following top-level components.

## Header

A single structural header is allowed.

Characteristics:

- only one header can exist;
- it is always kept in first position;
- it cannot be duplicated;
- it cannot be moved below another block;
- it can contain an image selected through the application media picker;
- image URL, alt text, optional link, width, alignment, background, padding and border are configurable.

## Heading

Editable heading block.

Properties include:

- font size in points (`pt`);
- text color;
- background color;
- padding;
- border width and color.

Inline text tools provide:

- bold;
- italic;
- underline;
- font size;
- text color;
- left / center / right / justified alignment;
- links.

## Text

Rich text block using `contenteditable`.

The block background color and padding are configurable from the properties panel.

The toolbar supports:

- bold;
- italic;
- underline;
- font size;
- text color;
- background color for the selected text;
- alignment;
- links;
- remove formatting.

Pasted content is inserted as plain text to avoid importing arbitrary styles and markup from office suites or web pages.

## Image

Image block with:

- media picker integration;
- image URL;
- alt text;
- optional link;
- width;
- padding;
- border.

Its width can also be changed directly in the editor by dragging the blue handle displayed on the right edge of the image. The aspect ratio is preserved and the width remains between 10% and 100%.

The editor does not upload files itself. Use `onImageSelect()` to connect your own media library.

## Button

Call-to-action block with:

- label;
- URL;
- alignment;
- background color;
- text color;
- padding;
- border.

## Divider

Horizontal divider with configurable:

- thickness;
- color;
- padding;
- block border.

## Spacer

Vertical spacing block with configurable height and block border.

## One column

Container with one editable column.

Nested items may include:

- text;
- image;
- button.

Nested items can be reordered or removed.
Nested images can also be resized with the same pointer handle.
Nested text items have their own text color, background color, padding and border properties.

## Two columns

Two-column container with configurable:

- left width;
- right width;
- gap;
- background;
- padding;
- border.

The two widths remain complementary.

Nested text, image and button items can be added independently to each column.

## Footer

A single structural footer is allowed.

Characteristics:

- only one footer can exist;
- it is always kept in last position;
- it cannot be duplicated;
- it cannot be moved above or inside ordinary content;
- unsubscribe link is always exported;
- online-version link is optional;
- social / website links can be added, reordered and removed.

With `requiredFooter: true`, the footer is created automatically when missing,
cannot be deleted, and always exports both the unsubscribe and online-version
links. Its labels and presentation remain editable, but required link labels
cannot be left empty.

Email placeholders:

```text
{{unsubscribe_url}}
{{online_url}}
```

Your application must replace these placeholders before sending.
