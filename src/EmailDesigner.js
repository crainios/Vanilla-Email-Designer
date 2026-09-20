import defaultTranslations from './lang/en.js';

export default class EmailDesigner {
    static VERSION = '0.1.12';

    constructor(selector, options = {}) {
        this.root = typeof selector === 'string' ? document.querySelector(selector) : selector;
        if (!this.root) throw new Error('Vanilla Email Designer: container not found');

        this.options = {
            width: 600,
            backgroundColor: '#f3f4f6',
            contentBackgroundColor: '#ffffff',
            maxEmailSizeKb: 1024,
            requiredFooter: false,
            onImageSelect: null,
            socialIconBaseUrl: './assets/social/',
            translations: null,
            ...options
        };

        this.translations = this.mergeTranslations(
            defaultTranslations,
            this.options.translations || {}
        );
        this.aboutIconUrl = new URL(
            './assets/vanilla-email-designer-icon.svg',
            import.meta.url
        ).href;

        this.state = {
            version: 1,
            settings: {
                width: this.options.width,
                backgroundColor: this.options.backgroundColor,
                contentBackgroundColor: this.options.contentBackgroundColor,
                maxEmailSizeKb: Math.max(1, Number(this.options.maxEmailSizeKb) || 1024),
                requiredFooter: Boolean(this.options.requiredFooter),
                fontSizeUnit: 'pt'
            },
            blocks: []
        };

        if (this.options.requiredFooter) {
            this.state.blocks.push(this.createBlock('footer'));
        }

        this.selectedId = null;
        this.selectedColumnId = null;
        this.selectedColumnItemId = null;
        this.previewMode = 'desktop';
        this.history = [];
        this.future = [];
        this.draggedId = null;
        this.inlineToolbarFrame = null;
        this.imageResize = null;

        this.renderShell();
        this.bindShellEvents();
        this.pushHistory();
        this.render();
    }

    mergeTranslations(base, override) {
        const output = structuredClone(base);

        const merge = (target, source) => {
            Object.entries(source || {}).forEach(([key, value]) => {
                if (
                    value
                    && typeof value === 'object'
                    && !Array.isArray(value)
                    && target[key]
                    && typeof target[key] === 'object'
                    && !Array.isArray(target[key])
                ) {
                    merge(target[key], value);
                } else {
                    target[key] = value;
                }
            });
        };

        merge(output, override);
        return output;
    }

    t(key, replacements = {}) {
        const parts = key.split('.');
        let value = this.translations;

        for (const part of parts) {
            value = value?.[part];
            if (value === undefined) return key;
        }

        if (typeof value !== 'string') return key;

        return value.replace(/\{([^}]+)\}/g, (match, name) => {
            return Object.prototype.hasOwnProperty.call(replacements, name)
                ? replacements[name]
                : match;
        });
    }

    uid() {
        return 'b_' + Math.random().toString(36).slice(2, 10);
    }

    createBlock(type) {
        const id = this.uid();
        const common = { id, type };
        const defaultBackgroundColor = this.state?.settings?.contentBackgroundColor
            || this.options.contentBackgroundColor
            || '#ffffff';
        const blocks = {
            heading: { ...common, content: this.t('defaults.heading'), options: { align: 'left', fontSize: 21, color: '#111827', backgroundColor: defaultBackgroundColor, padding: 20 } },
            text: { ...common, content: this.t('defaults.text'), options: { align: 'left', fontSize: 12, color: '#374151', backgroundColor: defaultBackgroundColor, padding: 20 } },
            image: { ...common, src: 'https://placehold.co/600x260?text=Image', alt: 'Image', href: '', options: { width: 100, padding: 0 } },
            button: { ...common, content: this.t('defaults.button'), href: '#', options: { align: 'left', backgroundColor: '#0d6efd', color: '#ffffff', padding: 20 } },
            divider: { ...common, options: { color: '#d1d5db', thickness: 1, padding: 20 } },
            spacer: { ...common, options: { height: 30 } },
            'one-column': {
                ...common,
                columns: [
                    {
                        id: this.uid(),
                        items: [
                            { id: this.uid(), type: 'text', content: this.t('defaults.column'), align: 'left', fontSize: 12, color: '#374151', backgroundColor: '#ffffff', padding: 0, borderWidth: 0, borderColor: '#d1d5db' }
                        ]
                    }
                ],
                options: {
                    padding: 20,
                    backgroundColor: '#ffffff',
                    gap: 0
                }
            },
            'two-columns': {
                ...common,
                columns: [
                    {
                        id: this.uid(),
                        items: []
                    },
                    {
                        id: this.uid(),
                        items: []
                    }
                ],
                options: {
                    padding: 20,
                    backgroundColor: '#ffffff',
                    gap: 16,
                    leftWidth: 50,
                    rightWidth: 50
                }
            },
            header: {
                ...common,
                src: 'https://placehold.co/600x180?text=En-t%C3%AAte',
                alt: this.t('defaults.headerAlt'),
                href: '',
                options: {
                    width: 100,
                    align: 'center',
                    backgroundColor: '#ffffff',
                    padding: 0
                }
            },
            footer: {
                ...common,
                text: this.t('defaults.footerText'),
                unsubscribeLabel: this.t('defaults.unsubscribe'),
                onlineEnabled: true,
                onlineLabel: this.t('defaults.online'),
                socialAlign: 'center',
                socialIconSize: 28,
                socialGap: 8,
                links: [],
                options: {
                    align: 'center',
                    fontSize: 9,
                    color: '#6b7280',
                    linkColor: '#0d6efd',
                    backgroundColor: '#f8fafc',
                    padding: 24
                }
            }
        };
        return blocks[type];
    }

    renderShell() {
        this.root.innerHTML = `
            <div class="bted-app">
                <aside class="bted-sidebar bted-left">
                    <div class="bted-panel-title">${this.t("app.components")}</div>
                    <div class="bted-block-list">
                        ${this.paletteButton('heading', this.t('components.heading'), 'T')}
                        ${this.paletteButton('text', this.t('components.text'), '☰')}
                        ${this.paletteButton('image', this.t('components.image'), '▧')}
                        ${this.paletteButton('button', this.t('components.button'), '▭')}
                        ${this.paletteButton('divider', this.t('components.divider'), '―')}
                        ${this.paletteButton('spacer', this.t('components.spacer'), '↕')}
                        ${this.paletteButton('one-column', this.t('components.oneColumn'), '▯')}
                        ${this.paletteButton('two-columns', this.t('components.twoColumns'), '▯▯')}
                        ${this.paletteButton('header', this.t('components.header'), '▱')}
                        ${this.paletteButton('footer', this.t('components.footer'), '⌄')}
                    </div>
                </aside>

                <main class="bted-main">
                    <div class="bted-toolbar">
                        <div class="bted-toolbar-group">
                            <button type="button" data-action="undo" title="${this.t("toolbar.undo")}">↶</button>
                            <button type="button" data-action="redo" title="${this.t("toolbar.redo")}">↷</button>
                        </div>
                        <div class="bted-toolbar-group">
                            <button type="button" data-preview="desktop" class="is-active">${this.t("toolbar.desktop")}</button>
                            <button type="button" data-preview="mobile">${this.t("toolbar.mobile")}</button>
                        </div>
                        <div class="bted-email-size is-normal" data-email-size>
                            <span data-email-size-label></span>
                        </div>
                        <div class="bted-toolbar-group">
                            <button type="button" data-action="save-json">JSON</button>
                            <button type="button" data-action="export-html">HTML</button>
                            <button type="button"
                                    class="bted-about-button"
                                    data-action="about"
                                    title="${this.t("toolbar.about")}"
                                    aria-label="${this.t("toolbar.about")}">
                                <img src="${this.aboutIconUrl}" alt="" aria-hidden="true">
                            </button>
                        </div>
                    </div>
                    <div class="bted-stage-wrap">
                        <div class="bted-inline-toolbar" data-inline-toolbar>
                            <button type="button" data-format="bold" title="${this.t("toolbar.bold")}"><strong>B</strong></button>
                            <button type="button" data-format="italic" title="${this.t("toolbar.italic")}"><em>I</em></button>
                            <button type="button" data-format="underline" title="${this.t("toolbar.underline")}"><u>U</u></button>
                            <select class="bted-font-size" data-font-size title="${this.t("toolbar.fontSize")}" aria-label="${this.t("toolbar.fontSize")}">
                                <option value="">${this.t("toolbar.fontSize")}</option>
                                <option value="9">9 pt</option>
                                <option value="10">10 pt</option>
                                <option value="11">11 pt</option>
                                <option value="12">12 pt</option>
                                <option value="14">14 pt</option>
                                <option value="16">16 pt</option>
                                <option value="18">18 pt</option>
                                <option value="20">20 pt</option>
                                <option value="24">24 pt</option>
                                <option value="28">28 pt</option>
                                <option value="32">32 pt</option>
                            </select>
                            <label class="bted-text-color" title="${this.t("toolbar.textColor")}">
                                <span>A</span>
                                <input type="color" data-text-color value="#374151" aria-label="${this.t("toolbar.textColor")}">
                            </label>
                            <label class="bted-text-color bted-background-color" title="${this.t("toolbar.backgroundColor")}">
                                <span style="background:#fff3a3;color:#111827;padding:0 2px;border-radius:2px;">A</span>
                                <input type="color" data-text-background-color value="#fff3a3" aria-label="${this.t("toolbar.backgroundColor")}">
                            </label>
                            <span class="bted-toolbar-separator"></span>
                            <button type="button" class="bted-align-icon bted-align-left" data-align="left" title="${this.t("toolbar.alignLeft")}" aria-label="${this.t("toolbar.alignLeft")}"><span></span><span></span><span></span><span></span></button>
                            <button type="button" class="bted-align-icon bted-align-center" data-align="center" title="${this.t("toolbar.alignCenter")}" aria-label="${this.t("toolbar.alignCenter")}"><span></span><span></span><span></span><span></span></button>
                            <button type="button" class="bted-align-icon bted-align-right" data-align="right" title="${this.t("toolbar.alignRight")}" aria-label="${this.t("toolbar.alignRight")}"><span></span><span></span><span></span><span></span></button>
                            <button type="button" class="bted-align-icon bted-align-justify" data-align="justify" title="${this.t("toolbar.justify")}" aria-label="${this.t("toolbar.justify")}"><span></span><span></span><span></span><span></span></button>
                            <span class="bted-toolbar-separator"></span>
                            <button type="button" data-format="createLink" title="${this.t("toolbar.link")}">🔗</button>
                            <button type="button" data-format="unlink" title="${this.t("toolbar.unlink")}">⛓</button>
                            <button type="button" data-format="removeFormat" title="${this.t("toolbar.removeFormat")}">Tx</button>
                        </div>
                        <div class="bted-stage" data-stage>
                            <div class="bted-email" data-email></div>
                        </div>
                    </div>
                </main>

                <aside class="bted-sidebar bted-right">
                    <div class="bted-panel-title">${this.t("app.properties")}</div>
                    <div data-properties class="bted-properties">
                        <div class="bted-empty-properties">${this.t("app.selectBlock")}</div>
                    </div>
                </aside>
            </div>
            <input type="file" accept="image/*" data-image-file hidden>

            <dialog class="bted-dialog" data-dialog>
                <div class="bted-dialog-content">
                    <div class="bted-dialog-head">
                        <strong data-dialog-title></strong>
                        <button type="button" data-dialog-close aria-label="${this.t("app.close")}">×</button>
                    </div>
                    <textarea data-dialog-content spellcheck="false"></textarea>
                    <div class="bted-dialog-actions">
                        <button type="button" data-dialog-close>${this.t("app.close")}</button>
                    </div>
                </div>
            </dialog>

            <dialog class="bted-dialog bted-about-dialog" data-dialog data-about-dialog>
                <div class="bted-dialog-content">
                    <div class="bted-dialog-head">
                        <strong>${this.t("about.title")}</strong>
                        <button type="button" data-dialog-close aria-label="${this.t("app.close")}">×</button>
                    </div>
                    <div class="bted-about-content">
                        <h2>${this.t("about.product")}</h2>
                        <p class="bted-about-version">${this.t("about.version", { version: EmailDesigner.VERSION })}</p>
                        <p>${this.t("about.description")}</p>
                        <ul>
                            <li>${this.t("about.vanilla")}</li>
                            <li>${this.t("about.noFramework")}</li>
                        </ul>
                        <p>
                            <a href="https://github.com/crainios/Vanilla-Email-Designer"
                               target="_blank"
                               rel="noopener noreferrer"><strong>${this.t("about.github")}</strong></a>
                        </p>
                        <div class="bted-about-credits">
                            <p>${this.t("about.idea")}</p>
                            <p>${this.t("about.programming")}</p>
                        </div>
                        <p><strong>${this.t("about.license")}:</strong> AGPL-3.0</p>
                    </div>
                    <div class="bted-dialog-actions">
                        <button type="button" data-dialog-close>${this.t("app.close")}</button>
                    </div>
                </div>
            </dialog>
        `;
    }

    paletteButton(type, label, icon) {
        return `<button type="button" class="bted-palette-item" data-add="${type}"><span class="bted-palette-icon">${icon}</span><span>${label}</span></button>`;
    }

    bindShellEvents() {
        document.addEventListener('click', (event) => {
            const insertUi = event.target.closest?.('.bted-insert-menu, [data-insert-at]');
            if (insertUi && this.root.contains(insertUi)) return;
            this.closeInsertMenus();
        });

        this.root.addEventListener('click', (event) => {
            if (event.target.closest('[data-image-resize-handle]')) {
                event.preventDefault();
                event.stopPropagation();
                return;
            }

            const dialogClose = event.target.closest('[data-dialog-close]');
            if (dialogClose) {
                const dialog = dialogClose.closest('[data-dialog]');
                if (dialog && dialog.open) dialog.close();
                return;
            }

            const editorLink = event.target.closest('.bted-email a[href]');
            if (editorLink && !event.target.closest('[data-block-action]')) {
                event.stopPropagation();
            }

            const align = event.target.closest('[data-align]');
            if (align) {
                this.applyTextAlignment(align.dataset.align);
                return;
            }

            const format = event.target.closest('[data-format]');
            if (format) {
                this.applyInlineFormat(format.dataset.format);
                return;
            }

            const columnInsert = event.target.closest('[data-column-insert]');
            if (columnInsert) {
                this.addColumnItem(
                    columnInsert.dataset.blockId,
                    columnInsert.dataset.columnId,
                    columnInsert.dataset.columnInsert
                );
                return;
            }

            const footerAddLink = event.target.closest('[data-footer-add-link]');
            if (footerAddLink) {
                this.addFooterLink();
                return;
            }

            const footerRemoveLink = event.target.closest('[data-footer-remove-link]');
            if (footerRemoveLink) {
                this.removeFooterLink(footerRemoveLink.dataset.footerRemoveLink);
                return;
            }

            const footerMoveLink = event.target.closest('[data-footer-move-link]');
            if (footerMoveLink) {
                this.moveFooterLink(
                    footerMoveLink.dataset.footerMoveLink,
                    Number(footerMoveLink.dataset.delta)
                );
                return;
            }

            const columnMove = event.target.closest('[data-column-move]');
            if (columnMove) {
                this.moveColumnItem(
                    columnMove.dataset.blockId,
                    columnMove.dataset.columnId,
                    columnMove.dataset.itemId,
                    Number(columnMove.dataset.columnMove)
                );
                return;
            }

            const columnRemove = event.target.closest('[data-column-remove]');
            if (columnRemove) {
                this.removeColumnItem(
                    columnRemove.dataset.blockId,
                    columnRemove.dataset.columnId,
                    columnRemove.dataset.columnRemove
                );
                return;
            }

            const imageAction = event.target.closest('[data-image-action]');
            if (imageAction) {
                this.handleImageAction(imageAction.dataset.imageAction);
                return;
            }

            const add = event.target.closest('[data-add]');
            if (add) {
                this.addBlock(add.dataset.add);
                return;
            }

            const insert = event.target.closest('[data-insert-at]');
            if (insert) {
                this.openInsertMenu(insert);
                return;
            }

            const insertType = event.target.closest('[data-insert-type]');
            if (insertType) {
                this.addBlock(insertType.dataset.insertType, Number(insertType.dataset.index));
                this.closeInsertMenus();
                return;
            }

            const action = event.target.closest('[data-action]');
            if (action) {
                this.handleAction(action.dataset.action);
                return;
            }

            const preview = event.target.closest('[data-preview]');
            if (preview) {
                this.root.querySelectorAll('[data-preview]').forEach(btn => btn.classList.remove('is-active'));
                preview.classList.add('is-active');
                this.previewMode = preview.dataset.preview;
                this.root.querySelector('[data-stage]').classList.toggle('is-mobile', this.previewMode === 'mobile');
                this.renderEmail();
                return;
            }

            const columnItem = event.target.closest('[data-column-item-id]');
            if (columnItem && !event.target.closest('[data-column-move], [data-column-remove]')) {
                const parentBlock = columnItem.closest('[data-block-id]');
                const column = columnItem.closest('[data-column-id]');
                if (parentBlock && column) {
                    const inlineEdit = event.target.closest('[data-inline-edit]');
                    this.selectColumnItem(
                        parentBlock.dataset.blockId,
                        column.dataset.columnId,
                        columnItem.dataset.columnItemId,
                        !inlineEdit
                    );
                    if (inlineEdit) {
                        this.root.querySelectorAll('.bted-block').forEach(element => {
                            element.classList.toggle('is-selected', element === parentBlock);
                        });
                        this.root.querySelectorAll('.bted-column-item').forEach(element => {
                            element.classList.toggle('is-selected', element === columnItem);
                            element.style.borderColor = element === columnItem ? '#0d6efd' : '';
                        });
                        this.renderProperties();
                    }
                    return;
                }
            }

            const block = event.target.closest('[data-block-id]');
            if (block && !event.target.closest('[data-block-action]')) {
                if (event.target.closest('[data-inline-edit]')) {
                    this.selectedId = block.dataset.blockId;

                    this.root.querySelectorAll('.bted-block').forEach(el => {
                        el.classList.toggle('is-selected', el.dataset.blockId === this.selectedId);
                    });

                    this.renderProperties();
                    return;
                }

                this.selectBlock(block.dataset.blockId);
            }

            const blockAction = event.target.closest('[data-block-action]');
            if (blockAction) {
                const id = blockAction.closest('[data-block-id]').dataset.blockId;
                if (blockAction.dataset.blockAction === 'up') this.moveBlock(id, -1);
                if (blockAction.dataset.blockAction === 'down') this.moveBlock(id, 1);
                if (blockAction.dataset.blockAction === 'duplicate') this.duplicateBlock(id);
                if (blockAction.dataset.blockAction === 'delete') this.deleteBlock(id);
            }
        });

        this.root.addEventListener('change', (event) => {
            if (event.target.matches('[data-font-size]')) {
                const size = Number(event.target.value);
                if (!size) return;

                this.applyFontSize(size);
                event.target.value = '';
                return;
            }

            if (event.target.matches('[data-text-color]')) {
                this.applyTextColor(event.target.value);
                return;
            }

            if (event.target.matches('[data-text-background-color]')) {
                this.applyTextBackgroundColor(event.target.value);
                return;
            }

            if (event.target.matches('[data-prop-checkbox]') && this.selectedId) {
                this.updateSelectedProperty(
                    event.target.dataset.propCheckbox,
                    event.target.checked,
                    'checkbox'
                );
            }
        });

        this.root.addEventListener('paste', (event) => {
            const editable = event.target.closest('[data-inline-edit]');
            if (!editable) return;

            event.preventDefault();

            const clipboard = event.clipboardData || window.clipboardData;
            if (!clipboard) return;

            let text = clipboard.getData('text/plain') || '';

            // Uniformiser les fins de ligne.
            text = text.replace(/\r\n?/g, '\n');

            // Un titre reste volontairement sur une seule ligne.
            if (editable.dataset.inlineEdit === 'heading') {
                text = text.replace(/\n+/g, ' ');
            }

            this.insertPlainTextAtCursor(editable, text);

            // Déclencher la synchronisation normale contenteditable -> JSON.
            editable.dispatchEvent(new Event('input', {
                bubbles: true
            }));
        });

        this.root.addEventListener('input', (event) => {
            if (event.target.matches('[data-inline-edit]')) {
                const blockElement = event.target.closest('[data-block-id]');
                if (!blockElement) return;

                const block = this.state.blocks.find(b => b.id === blockElement.dataset.blockId);
                if (!block) return;

                if (block.type === 'heading') {
                    block.content = event.target.textContent;
                }

                if (block.type === 'text') {
                    block.content = event.target.innerHTML;
                }

                if (event.target.dataset.inlineEdit === 'column-item-text') {
                    const columnId = event.target.dataset.columnId;
                    const itemId = event.target.dataset.itemId;
                    const column = block.columns?.find(col => col.id === columnId);
                    const item = column?.items?.find(item => item.id === itemId);
                    if (item) item.content = event.target.innerHTML;
                }

                this.selectedId = block.id;
                this.pushHistoryDebounced();
                this.renderProperties();
                this.updateEmailSizeIndicator();
                return;
            }

            if (event.target.matches('[data-footer-link-prop]')) {
                this.updateFooterLinkProperty(
                    event.target.dataset.footerLinkId,
                    event.target.dataset.footerLinkProp,
                    event.target.value
                );
                return;
            }

            if (!event.target.matches('[data-prop]') || !this.selectedId) return;
            this.updateSelectedProperty(event.target.dataset.prop, event.target.value, event.target.type);
        });

        this.root.addEventListener('pointerdown', (event) => {
            const resizeHandle = event.target.closest('[data-image-resize-handle]');
            if (resizeHandle) {
                this.startImageResize(resizeHandle, event);
                return;
            }

            const editable = event.target.closest('[data-inline-edit]');
            if (!editable) return;

            const block = editable.closest('[data-block-id]');
            if (!block) return;

            block.setAttribute('draggable', 'false');
            block.classList.add('is-editing');
        });

        this.root.addEventListener('pointermove', (event) => this.updateImageResize(event));
        this.root.addEventListener('pointerup', (event) => this.finishImageResize(event));
        this.root.addEventListener('pointercancel', (event) => this.finishImageResize(event));

        this.root.addEventListener('focusin', (event) => {
            const editable = event.target.closest('[data-inline-edit]');
            if (!editable) return;

            const block = editable.closest('[data-block-id]');
            if (!block) return;

            block.setAttribute('draggable', 'false');

            this.selectedId = block.dataset.blockId;
            block.classList.add('is-editing');
            this.root.querySelectorAll('.bted-block').forEach(el => {
                if (el !== block) el.classList.remove('is-selected');
            });
            block.classList.add('is-selected');
            this.renderProperties();
        });

        this.root.addEventListener('focusout', (event) => {
            const editable = event.target.closest('[data-inline-edit]');
            if (!editable) return;

            const block = editable.closest('[data-block-id]');
            if (block) {
                block.classList.remove('is-editing');
                block.setAttribute('draggable', 'true');
            }

            clearTimeout(this.historyTimer);
            this.pushHistory();
            this.future = [];

            setTimeout(() => this.updateInlineToolbar(), 0);
        });

        this.root.addEventListener('keydown', (event) => {
            const editable = event.target.closest('[data-inline-edit]');
            if (!editable) return;

            if (event.key === 'Escape') {
                editable.blur();
                return;
            }

            if (editable.dataset.inlineEdit === 'heading' && event.key === 'Enter') {
                event.preventDefault();
                editable.blur();
            }
        });

        const email = this.root.querySelector('[data-email]');
        email.addEventListener('dragstart', (event) => {
            if (
                event.target.closest('[data-inline-edit]')
                || event.target.closest('.is-editing')
                || event.target.closest('[data-image-resize-handle]')
                || this.imageResize
            ) {
                event.preventDefault();
                event.stopPropagation();
                return;
            }

            const block = event.target.closest('[data-block-id]');
            if (!block) return;

            const stateBlock = this.state.blocks.find(item => item.id === block.dataset.blockId);
            if (stateBlock?.type === 'footer' || stateBlock?.type === 'header') {
                event.preventDefault();
                return;
            }

            this.draggedId = block.dataset.blockId;
            event.dataTransfer.effectAllowed = 'move';
            block.classList.add('is-dragging');
        });

        email.addEventListener('dragend', () => {
            if (this.draggedId) {
                this.pushHistory();
                this.future = [];
            }
            this.draggedId = null;
            email.querySelectorAll('.is-dragging').forEach(el => el.classList.remove('is-dragging'));
        });

        email.addEventListener('dragover', (event) => {
            event.preventDefault();
            if (!this.draggedId) return;
            const target = event.target.closest('[data-block-id]');
            if (!target || target.dataset.blockId === this.draggedId) return;

            const rect = target.getBoundingClientRect();
            const after = event.clientY > rect.top + rect.height / 2;
            this.reorderBlock(this.draggedId, target.dataset.blockId, after);
        });

        document.addEventListener('selectionchange', () => {
            this.scheduleInlineToolbarUpdate();
        });

        // L'événement scroll ne remonte pas normalement. L'écoute en capture
        // couvre le défilement interne de la scène ainsi que celui de la page
        // dans la disposition responsive.
        window.addEventListener('scroll', () => {
            this.scheduleInlineToolbarUpdate();
        }, { capture: true, passive: true });

        window.addEventListener('resize', () => {
            this.scheduleInlineToolbarUpdate();
        }, { passive: true });
    }

    async handleImageAction(action) {
        const selectedColumnItem = this.getSelectedColumnItem();
        const block = selectedColumnItem?.item || this.state.blocks.find(b =>
            b.id === this.selectedId && ['image', 'header'].includes(b.type)
        );
        if (!block || !['image', 'header'].includes(block.type)) return;

        if (action === 'library') {
            if (typeof this.options.onImageSelect !== 'function') {
                window.alert(this.t('messages.mediaNotConnected'));
                return;
            }

            try {
                const result = await this.options.onImageSelect(block);

                if (!result) return;

                const src = typeof result === 'string' ? result : result.src;
                const alt = typeof result === 'object' && result.alt ? result.alt : block.alt;
                const size = typeof result === 'object' && Number.isFinite(Number(result.size))
                    ? Math.max(0, Math.round(Number(result.size)))
                    : null;
                const embedded = typeof result === 'object' && result.embedded === true;

                if (!src) return;

                this.commit(() => {
                    block.src = src;
                    block.alt = alt;
                    block.size = size;
                    block.embedded = embedded;
                });

                this.render();
            } catch (error) {
                console.error(this.t('messages.imageSelectionFailed'), error);
            }
        }
    }

    createColumnItem(type) {
        if (type === 'text') {
            return { id: this.uid(), type: 'text', content: this.t('defaults.newText'), align: 'left', fontSize: 12, color: '#374151', backgroundColor: '#ffffff', padding: 0, borderWidth: 0, borderColor: '#d1d5db' };
        }

        if (type === 'image') {
            return {
                id: this.uid(),
                type: 'image',
                src: 'https://placehold.co/260x160?text=Image',
                alt: 'Image',
                href: '',
                width: 100
            };
        }

        if (type === 'button') {
            return {
                id: this.uid(),
                type: 'button',
                content: this.t('defaults.button'),
                href: '#',
                backgroundColor: '#0d6efd',
                color: '#ffffff',
                align: 'left'
            };
        }

        return null;
    }

    addColumnItem(blockId, columnId, type) {
        const block = this.state.blocks.find(b => b.id === blockId);
        const column = block?.columns?.find(col => col.id === columnId);
        if (!block || !column) return;

        const item = this.createColumnItem(type);
        if (!item) return;
        if (item.type === 'text') {
            item.backgroundColor = block.options?.backgroundColor || '#ffffff';
        }

        this.commit(() => {
            if (!Array.isArray(column.items)) column.items = [];
            column.items.push(item);
        });

        this.selectedId = block.id;
        this.selectedColumnId = column.id;
        this.selectedColumnItemId = item.id;
        this.render();
    }

    moveColumnItem(blockId, columnId, itemId, delta) {
        const block = this.state.blocks.find(b => b.id === blockId);
        const column = block?.columns?.find(col => col.id === columnId);
        if (!block || !column || !Array.isArray(column.items)) return;

        const from = column.items.findIndex(item => item.id === itemId);
        const to = from + delta;

        if (from < 0 || to < 0 || to >= column.items.length) return;

        this.commit(() => {
            const [item] = column.items.splice(from, 1);
            column.items.splice(to, 0, item);
        });

        this.selectedId = block.id;
        this.render();
    }

    removeColumnItem(blockId, columnId, itemId) {
        const block = this.state.blocks.find(b => b.id === blockId);
        const column = block?.columns?.find(col => col.id === columnId);
        if (!block || !column) return;

        this.commit(() => {
            column.items = (column.items || []).filter(item => item.id !== itemId);
        });

        this.selectedId = block.id;
        if (this.selectedColumnItemId === itemId) {
            this.selectedColumnId = null;
            this.selectedColumnItemId = null;
        }
        this.render();
    }

    renderColumnItems(block, column) {
        const items = column.items || [];

        const html = items.map((item, index) => {
            const controls = `
                <div class="bted-column-item-tools">
                    <button type="button"
                            data-column-move="-1"
                            data-block-id="${block.id}"
                            data-column-id="${column.id}"
                            data-item-id="${item.id}"
                            title="${this.t("toolbar.moveUp")}"
                            ${index === 0 ? 'disabled' : ''}>↑</button>
                    <button type="button"
                            data-column-move="1"
                            data-block-id="${block.id}"
                            data-column-id="${column.id}"
                            data-item-id="${item.id}"
                            title="${this.t("toolbar.moveDown")}"
                            ${index === items.length - 1 ? 'disabled' : ''}>↓</button>
                    <button type="button"
                            data-column-remove="${item.id}"
                            data-block-id="${block.id}"
                            data-column-id="${column.id}"
                            title="${this.t("toolbar.delete")}">×</button>
                </div>`;

            if (item.type === 'text') {
                return `
                    <div class="bted-column-item${item.id === this.selectedColumnItemId ? ' is-selected' : ''}" data-column-item-id="${item.id}" data-column-id="${column.id}" style="${item.id === this.selectedColumnItemId ? 'border-color:#0d6efd;' : ''}">
                        ${controls}
                        <div data-inline-edit="column-item-text"
                             data-column-id="${column.id}"
                             data-item-id="${item.id}"
                             contenteditable="true"
                             spellcheck="true"
                             style="text-align:${item.align || 'left'};font-size:${item.fontSize || 12}pt;color:${item.color || '#374151'};background:${item.backgroundColor || block.options?.backgroundColor || '#ffffff'};padding:${Number(item.padding) || 0}px;border:${Number(item.borderWidth) || 0}px solid ${item.borderColor || '#d1d5db'};box-sizing:border-box;">${item.content}</div>
                    </div>`;
            }

            if (item.type === 'image') {
                const width = this.normalizeImageWidth(item.width);
                return `
                    <div class="bted-column-item${item.id === this.selectedColumnItemId ? ' is-selected' : ''}" data-column-item-id="${item.id}" data-column-id="${column.id}" style="${item.id === this.selectedColumnItemId ? 'border-color:#0d6efd;' : ''}">
                        ${controls}
                        <div class="bted-column-image">
                            <div class="bted-resizable-image"
                                 data-image-resize
                                 data-block-id="${block.id}"
                                 data-column-id="${column.id}"
                                 data-item-id="${item.id}"
                                 style="width:${width}%">
                                ${item.href ? `<a href="${this.escapeAttr(item.href)}" target="_blank" rel="noopener">` : ''}
                                <img src="${this.escapeAttr(item.src)}"
                                     alt="${this.escapeAttr(item.alt)}"
                                     draggable="false">
                                ${item.href ? '</a>' : ''}
                                ${this.renderImageResizeHandle(width)}
                            </div>
                        </div>
                    </div>`;
            }

            if (item.type === 'button') {
                return `
                    <div class="bted-column-item${item.id === this.selectedColumnItemId ? ' is-selected' : ''}" data-column-item-id="${item.id}" data-column-id="${column.id}" style="${item.id === this.selectedColumnItemId ? 'border-color:#0d6efd;' : ''}">
                        ${controls}
                        <div style="text-align:${item.align};">
                            <a href="${this.escapeAttr(item.href)}"
                               target="_blank"
                               rel="noopener"
                               class="bted-demo-button"
                               style="background:${item.backgroundColor};color:${item.color};text-decoration:none">${this.escapeHtml(item.content)}</a>
                        </div>
                    </div>`;
            }

            return '';
        }).join('');

        return `${html}
            <div class="bted-column-add">
                <span>${this.t('column.add')}</span>
                <button type="button"
                        data-column-insert="text"
                        data-block-id="${block.id}"
                        data-column-id="${column.id}">${this.t('column.text')}</button>
                <button type="button"
                        data-column-insert="image"
                        data-block-id="${block.id}"
                        data-column-id="${column.id}">${this.t('column.image')}</button>
                <button type="button"
                        data-column-insert="button"
                        data-block-id="${block.id}"
                        data-column-id="${column.id}">${this.t('column.button')}</button>
            </div>`;
    }

    normalizeImageWidth(value) {
        return Math.min(100, Math.max(10, Math.round(Number(value) || 100)));
    }

    renderImageResizeHandle(width) {
        const label = this.t('properties.resizeImage');
        return `<button type="button"
                        class="bted-image-resize-handle"
                        data-image-resize-handle
                        title="${this.escapeAttr(label)}"
                        aria-label="${this.escapeAttr(label)}"
                        aria-valuemin="10"
                        aria-valuemax="100"
                        aria-valuenow="${width}"></button>`;
    }

    startImageResize(handle, event) {
        if (event.pointerType === 'mouse' && event.button !== 0) return;

        const element = handle.closest('[data-image-resize]');
        const block = this.state.blocks.find(item => item.id === element?.dataset.blockId);
        if (!element || !block) return;

        let target = block.options;

        if (element.dataset.itemId) {
            const column = block.columns?.find(item => item.id === element.dataset.columnId);
            target = column?.items?.find(item => item.id === element.dataset.itemId);
            if (!target || target.type !== 'image') return;
            this.selectedColumnId = column.id;
            this.selectedColumnItemId = target.id;
        } else if (block.type !== 'image') {
            return;
        } else {
            this.selectedColumnId = null;
            this.selectedColumnItemId = null;
        }

        const containerWidth = element.parentElement?.getBoundingClientRect().width || 0;
        if (!containerWidth) return;

        event.preventDefault();
        event.stopPropagation();
        this.selectedId = block.id;

        const width = this.normalizeImageWidth(target.width);
        target.width = width;
        this.imageResize = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startWidth: width,
            currentWidth: width,
            containerWidth,
            element,
            handle,
            target
        };

        element.classList.add('is-resizing');
        this.root.querySelector('.bted-app')?.classList.add('is-resizing-image');
        handle.setPointerCapture?.(event.pointerId);
    }

    updateImageResize(event) {
        const resize = this.imageResize;
        if (!resize || event.pointerId !== resize.pointerId) return;

        event.preventDefault();
        const delta = ((event.clientX - resize.startX) / resize.containerWidth) * 100;
        const width = this.normalizeImageWidth(resize.startWidth + delta);
        if (width === resize.currentWidth) return;

        resize.currentWidth = width;
        resize.target.width = width;
        resize.element.style.width = `${width}%`;
        resize.handle.setAttribute('aria-valuenow', String(width));
    }

    finishImageResize(event) {
        const resize = this.imageResize;
        if (!resize || event.pointerId !== resize.pointerId) return;

        if (resize.handle.hasPointerCapture?.(event.pointerId)) {
            resize.handle.releasePointerCapture(event.pointerId);
        }
        resize.element.classList.remove('is-resizing');
        this.root.querySelector('.bted-app')?.classList.remove('is-resizing-image');
        this.imageResize = null;

        if (resize.currentWidth !== resize.startWidth) {
            this.pushHistory();
            this.future = [];
        }

        this.render();
    }

    renderColumnEmailItems(column) {
        return (column.items || []).map(item => {
            if (item.type === 'text') {
                return `<div style="font-family:Arial,sans-serif;font-size:${item.fontSize || 12}pt;line-height:1.5;color:${item.color || '#374151'};background:${item.backgroundColor || '#ffffff'};text-align:${item.align || 'left'};padding:${Number(item.padding) || 0}px;border:${Number(item.borderWidth) || 0}px solid ${item.borderColor || '#d1d5db'};box-sizing:border-box;">${item.content}</div>`;
            }

            if (item.type === 'image') {
                const image = `<img src="${this.escapeAttr(item.src)}" alt="${this.escapeAttr(item.alt)}" style="display:block;width:${item.width}%;max-width:100%;height:auto;border:0;">`;
                return `<div style="padding:8px 0;">${item.href ? `<a href="${this.escapeAttr(item.href)}" target="_blank">${image}</a>` : image}</div>`;
            }

            if (item.type === 'button') {
                return `<div style="padding:8px 0;text-align:${item.align};">
<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="display:inline-table;">
<tr><td bgcolor="${item.backgroundColor}" style="border-radius:5px;">
<a href="${this.escapeAttr(item.href)}" target="_blank" style="display:inline-block;padding:10px 16px;font-family:Arial,sans-serif;font-size:11.25pt;color:${item.color};text-decoration:none;">${this.escapeHtml(item.content)}</a>
</td></tr>
</table>
</div>`;
            }

            return '';
        }).join('');
    }

    footerIconUrl(type) {
        const base = this.options.socialIconBaseUrl.endsWith('/')
            ? this.options.socialIconBaseUrl
            : this.options.socialIconBaseUrl + '/';
        const icons = {
            facebook: 'facebook.png',
            instagram: 'instagram.png',
            linkedin: 'linkedin.png',
            x: 'x.png',
            youtube: 'youtube.png',
            tiktok: 'tiktok.png',
            website: 'website.png'
        };

        return base + (icons[type] || icons.website);
    }

    footerIconLabel(type) {
        const labels = {
            facebook: this.t('social.facebook'),
            instagram: this.t('social.instagram'),
            linkedin: this.t('social.linkedin'),
            x: this.t('social.x'),
            youtube: this.t('social.youtube'),
            tiktok: this.t('social.tiktok'),
            website: this.t('social.website')
        };

        return labels[type] || this.t('social.link');
    }

    addFooterLink() {
        const block = this.state.blocks.find(b => b.id === this.selectedId && b.type === 'footer');
        if (!block) return;

        this.commit(() => {
            block.links.push({
                id: this.uid(),
                type: 'website',
                url: 'https://'
            });
        });

        this.render();
    }

    removeFooterLink(id) {
        const block = this.state.blocks.find(b => b.id === this.selectedId && b.type === 'footer');
        if (!block) return;

        this.commit(() => {
            block.links = block.links.filter(link => link.id !== id);
        });

        this.render();
    }

    moveFooterLink(id, delta) {
        const block = this.state.blocks.find(b => b.id === this.selectedId && b.type === 'footer');
        if (!block) return;

        const from = block.links.findIndex(link => link.id === id);
        const to = from + delta;
        if (from < 0 || to < 0 || to >= block.links.length) return;

        this.commit(() => {
            const [link] = block.links.splice(from, 1);
            block.links.splice(to, 0, link);
        });

        this.render();
    }

    updateFooterLinkProperty(id, prop, value) {
        const block = this.state.blocks.find(b => b.id === this.selectedId && b.type === 'footer');
        const link = block?.links?.find(link => link.id === id);
        if (!block || !link) return;

        link[prop] = value;
        this.renderEmail();
        this.pushHistoryDebounced();
    }

    insertPlainTextAtCursor(editable, text) {
        const selection = window.getSelection();

        if (!selection || !selection.rangeCount) {
            editable.append(document.createTextNode(text));
            return;
        }

        const range = selection.getRangeAt(0);

        // Vérifier que la sélection appartient bien à la zone éditable.
        let container = range.commonAncestorContainer;
        if (container.nodeType === Node.TEXT_NODE) {
            container = container.parentElement;
        }

        if (!container || !editable.contains(container) && container !== editable) {
            editable.append(document.createTextNode(text));
            return;
        }

        range.deleteContents();

        const fragment = document.createDocumentFragment();
        const lines = text.split('\n');

        lines.forEach((line, index) => {
            if (index > 0) {
                fragment.append(document.createElement('br'));
            }

            if (line !== '') {
                fragment.append(document.createTextNode(line));
            }
        });

        const lastNode = fragment.lastChild;
        range.insertNode(fragment);

        if (lastNode) {
            range.setStartAfter(lastNode);
            range.collapse(true);
            selection.removeAllRanges();
            selection.addRange(range);
        }
    }

    getActiveEditable() {
        const selection = window.getSelection();
        if (!selection || !selection.rangeCount) return null;

        let node = selection.anchorNode;
        if (!node) return null;
        if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;

        const editable = node?.closest?.('[data-inline-edit]');
        if (!editable || !this.root.contains(editable)) return null;

        return editable;
    }

    scheduleInlineToolbarUpdate() {
        if (this.inlineToolbarFrame) cancelAnimationFrame(this.inlineToolbarFrame);

        this.inlineToolbarFrame = requestAnimationFrame(() => {
            this.inlineToolbarFrame = null;
            this.updateInlineToolbar();
        });
    }

    updateInlineToolbar() {
        const toolbar = this.root.querySelector('[data-inline-toolbar]');
        if (!toolbar) return;

        const editable = this.getActiveEditable();
        const selection = window.getSelection();

        if (!editable || !selection || selection.isCollapsed) {
            toolbar.classList.remove('is-visible');
            return;
        }

        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();

        if (!rect.width && !rect.height) {
            toolbar.classList.remove('is-visible');
            return;
        }

        const stageWrap = this.root.querySelector('.bted-stage-wrap');
        const wrap = stageWrap.getBoundingClientRect();

        // Ne pas laisser une barre orpheline lorsque la sélection est sortie
        // de la zone visible de l'éditeur.
        if (
            rect.bottom < wrap.top
            || rect.top > wrap.bottom
            || rect.right < wrap.left
            || rect.left > wrap.right
        ) {
            toolbar.classList.remove('is-visible');
            return;
        }

        toolbar.classList.add('is-visible');

        const toolbarWidth = toolbar.offsetWidth;
        const toolbarHeight = toolbar.offsetHeight;
        const edgeGap = 8;
        const selectionCenter = rect.left + rect.width / 2;
        const minimumCenter = wrap.left + edgeGap + toolbarWidth / 2;
        const maximumCenter = wrap.right - edgeGap - toolbarWidth / 2;

        let viewportLeft = selectionCenter;
        if (minimumCenter <= maximumCenter) {
            viewportLeft = Math.min(Math.max(viewportLeft, minimumCenter), maximumCenter);
        } else {
            viewportLeft = wrap.left + wrap.width / 2;
        }

        let viewportTop = rect.top - toolbarHeight - edgeGap;

        if (viewportTop < wrap.top + edgeGap) {
            viewportTop = rect.bottom + edgeGap;
        }

        viewportTop = Math.min(
            Math.max(viewportTop, wrap.top + edgeGap),
            Math.max(wrap.top + edgeGap, wrap.bottom - toolbarHeight - edgeGap)
        );

        // La barre est positionnée dans le contenu scrollable : il faut donc
        // convertir les coordonnées de la fenêtre en coordonnées de contenu.
        toolbar.style.left = `${viewportLeft - wrap.left + stageWrap.scrollLeft}px`;
        toolbar.style.top = `${viewportTop - wrap.top + stageWrap.scrollTop}px`;
    }

    applyTextColor(color) {
        const editable = this.getActiveEditable();
        const selection = window.getSelection();
        if (!editable || !selection || !selection.rangeCount) return;

        editable.focus();

        if (selection.isCollapsed) {
            editable.style.color = color;
        } else {
            document.execCommand('foreColor', false, color);
        }

        const blockElement = editable.closest('[data-block-id]');
        if (!blockElement) return;

        const block = this.state.blocks.find(b => b.id === blockElement.dataset.blockId);
        if (!block) return;

        if (block.type === 'heading') {
            block.content = editable.textContent;
            block.options.color = color;
        } else if (block.type === 'text') {
            block.content = editable.innerHTML;
            if (selection.isCollapsed) block.options.color = color;
        } else if (editable.dataset.inlineEdit === 'column-item-text') {
            const column = block.columns?.find(col => col.id === editable.dataset.columnId);
            const item = column?.items?.find(item => item.id === editable.dataset.itemId);
            if (item) {
                item.content = editable.innerHTML;
                if (selection.isCollapsed) item.color = color;
            }
        }

        this.selectedId = block.id;
        this.renderProperties();
        this.pushHistory();
        this.future = [];
        this.updateInlineToolbar();
    }

    applyTextBackgroundColor(color) {
        const editable = this.getActiveEditable();
        const selection = window.getSelection();

        if (!editable || !selection || !selection.rangeCount || selection.isCollapsed) {
            return;
        }

        editable.focus();

        const applied = document.execCommand('hiliteColor', false, color);

        if (!applied) {
            document.execCommand('backColor', false, color);
        }

        const blockElement = editable.closest('[data-block-id]');
        if (!blockElement) return;

        const block = this.state.blocks.find(b => b.id === blockElement.dataset.blockId);
        if (!block) return;

        if (block.type === 'heading') {
            block.content = editable.textContent;
        } else if (block.type === 'text') {
            block.content = editable.innerHTML;
        } else if (editable.dataset.inlineEdit === 'column-item-text') {
            const column = block.columns?.find(col => col.id === editable.dataset.columnId);
            const item = column?.items?.find(item => item.id === editable.dataset.itemId);

            if (item) {
                item.content = editable.innerHTML;
            }
        }

        this.selectedId = block.id;
        this.renderProperties();
        this.pushHistory();
        this.future = [];
        this.updateEmailSizeIndicator();
        this.updateInlineToolbar();
    }

    applyFontSize(size) {
        const editable = this.getActiveEditable();
        const selection = window.getSelection();
        if (!editable || !selection || !selection.rangeCount) return;

        editable.focus();

        if (selection.isCollapsed) {
            editable.style.fontSize = `${size}pt`;
        } else {
            document.execCommand('fontSize', false, '7');

            editable.querySelectorAll('font[size="7"]').forEach(font => {
                const span = document.createElement('span');
                span.style.fontSize = `${size}pt`;
                span.innerHTML = font.innerHTML;
                font.replaceWith(span);
            });
        }

        const blockElement = editable.closest('[data-block-id]');
        if (!blockElement) return;

        const block = this.state.blocks.find(b => b.id === blockElement.dataset.blockId);
        if (!block) return;

        if (block.type === 'heading') {
            block.content = editable.textContent;
            block.options.fontSize = size;
        } else if (block.type === 'text') {
            block.content = editable.innerHTML;
            if (selection.isCollapsed) block.options.fontSize = size;
        } else if (editable.dataset.inlineEdit === 'column-item-text') {
            const column = block.columns?.find(col => col.id === editable.dataset.columnId);
            const item = column?.items?.find(item => item.id === editable.dataset.itemId);
            if (item) {
                item.content = editable.innerHTML;
                if (selection.isCollapsed) item.fontSize = size;
            }
        }

        this.selectedId = block.id;
        this.renderProperties();
        this.pushHistory();
        this.future = [];
        this.updateInlineToolbar();
    }

    applyTextAlignment(alignment) {
        const editable = this.getActiveEditable();
        if (!editable) return;

        editable.focus();

        const command = {
            left: 'justifyLeft',
            center: 'justifyCenter',
            right: 'justifyRight',
            justify: 'justifyFull'
        }[alignment];

        if (!command) return;

        document.execCommand(command, false, null);

        const blockElement = editable.closest('[data-block-id]');
        if (!blockElement) return;

        const block = this.state.blocks.find(b => b.id === blockElement.dataset.blockId);
        if (!block) return;

        if (block.type === 'heading') {
            block.content = editable.textContent;
            block.options.align = alignment;
            editable.style.textAlign = alignment;
        } else if (block.type === 'text') {
            block.content = editable.innerHTML;
            block.options.align = alignment;
        } else if (editable.dataset.inlineEdit === 'column-item-text') {
            const column = block.columns?.find(col => col.id === editable.dataset.columnId);
            const item = column?.items?.find(item => item.id === editable.dataset.itemId);
            if (item) {
                item.content = editable.innerHTML;
                item.align = alignment;
            }
        }

        this.selectedId = block.id;
        this.renderProperties();
        this.pushHistory();
        this.future = [];
        this.updateInlineToolbar();
    }

    applyInlineFormat(command) {
        const editable = this.getActiveEditable();
        if (!editable) return;

        let value = null;

        if (command === 'createLink') {
            const href = window.prompt(this.t('dialogs.linkPrompt'), 'https://');
            if (!href) return;
            value = href;
        }

        editable.focus();
        document.execCommand(command, false, value);

        if (command === 'createLink') {
            editable.querySelectorAll('a[href]').forEach(link => {
                link.setAttribute('target', '_blank');
                link.setAttribute('rel', 'noopener');
            });
        }

        const blockElement = editable.closest('[data-block-id]');
        if (!blockElement) return;

        const block = this.state.blocks.find(b => b.id === blockElement.dataset.blockId);
        if (!block) return;

        if (block.type === 'heading') {
            block.content = editable.textContent;
        }

        if (block.type === 'text') {
            block.content = editable.innerHTML;
        }

        if (editable.dataset.inlineEdit === 'column-item-text') {
            const columnId = editable.dataset.columnId;
            const itemId = editable.dataset.itemId;
            const column = block.columns?.find(col => col.id === columnId);
            const item = column?.items?.find(item => item.id === itemId);
            if (item) item.content = editable.innerHTML;
        }

        this.selectedId = block.id;
        this.renderProperties();
        this.pushHistory();
        this.future = [];
        this.updateInlineToolbar();
    }

    handleAction(action) {
        if (action === 'undo') this.undo();
        if (action === 'redo') this.redo();
        if (action === 'save-json') this.showDialog('Projet JSON', JSON.stringify(this.getData(), null, 2));
        if (action === 'export-html') this.showDialog(this.t('dialogs.html'), this.getHtml());
        if (action === 'about') this.showAboutDialog();
    }

    showDialog(title, content) {
        const dialog = this.root.querySelector('[data-dialog]:not([data-about-dialog])');
        dialog.querySelector('[data-dialog-title]').textContent = title;
        dialog.querySelector('[data-dialog-content]').value = content;
        dialog.showModal();
    }

    showAboutDialog() {
        const dialog = this.root.querySelector('[data-about-dialog]');
        if (dialog && !dialog.open) dialog.showModal();
    }

    addBlock(type, index = null) {
        if (type === 'footer' && this.state.blocks.some(block => block.type === 'footer')) return;
        if (type === 'header' && this.state.blocks.some(block => block.type === 'header')) return;

        const block = this.createBlock(type);
        if (!block) return;

        this.commit(() => {
            const headerIndex = this.state.blocks.findIndex(block => block.type === 'header');
            const footerIndex = this.state.blocks.findIndex(block => block.type === 'footer');

            if (type === 'header') {
                this.state.blocks.unshift(block);
                return;
            }

            if (type === 'footer') {
                this.state.blocks.push(block);
                return;
            }

            let safeIndex = Number.isInteger(index) ? index : this.state.blocks.length;

            if (headerIndex >= 0) safeIndex = Math.max(safeIndex, 1);
            if (footerIndex >= 0) safeIndex = Math.min(safeIndex, footerIndex);

            this.state.blocks.splice(safeIndex, 0, block);
        });

        this.selectedId = block.id;
        this.render();
    }

    openInsertMenu(button) {
        const menu = button.parentElement.querySelector('.bted-insert-menu');
        const wasOpen = menu.classList.contains('is-open');
        this.closeInsertMenus();
        if (!wasOpen) menu.classList.add('is-open');
    }

    closeInsertMenus() {
        this.root.querySelectorAll('.bted-insert-menu.is-open').forEach(menu => menu.classList.remove('is-open'));
    }

    moveBlock(id, delta) {
        const from = this.state.blocks.findIndex(b => b.id === id);
        if (from < 0) return;

        const block = this.state.blocks[from];
        if (block.type === 'footer' || block.type === 'header') return;

        const headerIndex = this.state.blocks.findIndex(b => b.type === 'header');
        const footerIndex = this.state.blocks.findIndex(b => b.type === 'footer');
        const to = from + delta;

        if (to < 0 || to >= this.state.blocks.length) return;
        if (headerIndex >= 0 && to <= headerIndex) return;
        if (footerIndex >= 0 && to >= footerIndex) return;

        this.commit(() => {
            const [moving] = this.state.blocks.splice(from, 1);
            this.state.blocks.splice(to, 0, moving);
        });

        this.selectedId = id;
        this.render();
    }

    insertControl(index) {
        const types = [
            ['header', this.t('components.header')],
            ['heading', this.t('components.heading')],
            ['text', this.t('components.text')],
            ['image', this.t('components.image')],
            ['button', this.t('components.button')],
            ['divider', this.t('components.divider')],
            ['spacer', this.t('components.spacer')],
            ['one-column', this.t('components.oneColumn')],
            ['two-columns', this.t('components.twoColumns')],
            ['footer', this.t('components.footer')]
        ].filter(([type]) => {
            if (type === 'header') {
                return !this.state.blocks.some(block => block.type === 'header');
            }

            if (type === 'footer') {
                return !this.state.blocks.some(block => block.type === 'footer');
            }

            return true;
        });

        return `<div class="bted-insert">
            <button type="button" class="bted-insert-plus" data-insert-at="${index}" title="${this.t('toolbar.insertComponent')}">+</button>
            <div class="bted-insert-menu">${types.map(([type, label]) => `<button type="button" data-insert-type="${type}" data-index="${index}">${label}</button>`).join('')}</div>
        </div>`;
    }

    duplicateBlock(id) {
        const index = this.state.blocks.findIndex(b => b.id === id);
        if (index < 0) return;

        const source = this.state.blocks[index];
        if (source.type === 'footer' || source.type === 'header') return;

        const clone = structuredClone(source);
        clone.id = this.uid();

        this.commit(() => {
            const footerIndex = this.state.blocks.findIndex(b => b.type === 'footer');
            const insertAt = footerIndex >= 0
                ? Math.min(index + 1, footerIndex)
                : index + 1;

            this.state.blocks.splice(insertAt, 0, clone);
        });

        this.selectedId = clone.id;
        this.render();
    }

    deleteBlock(id) {
        const block = this.state.blocks.find(item => item.id === id);
        if (block?.type === 'footer' && this.options.requiredFooter) return;

        this.commit(() => {
            this.state.blocks = this.state.blocks.filter(b => b.id !== id);
        });
        if (this.selectedId === id) this.selectedId = null;
        this.render();
    }

    selectBlock(id) {
        this.selectedColumnId = null;
        this.selectedColumnItemId = null;
        if (this.selectedId === id) {
            this.renderProperties();
            return;
        }

        this.selectedId = id;
        this.render();
    }

    selectColumnItem(blockId, columnId, itemId, shouldRender = true) {
        const block = this.state.blocks.find(candidate => candidate.id === blockId);
        const column = block?.columns?.find(candidate => candidate.id === columnId);
        const item = column?.items?.find(candidate => candidate.id === itemId);
        if (!block || !column || !item) return;

        this.selectedId = blockId;
        this.selectedColumnId = columnId;
        this.selectedColumnItemId = itemId;
        if (shouldRender) this.render();
    }

    getSelectedColumnItem() {
        if (!this.selectedId || !this.selectedColumnId || !this.selectedColumnItemId) return null;

        const block = this.state.blocks.find(candidate => candidate.id === this.selectedId);
        const column = block?.columns?.find(candidate => candidate.id === this.selectedColumnId);
        const item = column?.items?.find(candidate => candidate.id === this.selectedColumnItemId);

        return block && column && item ? { block, column, item } : null;
    }

    reorderBlock(draggedId, targetId, after) {
        const from = this.state.blocks.findIndex(b => b.id === draggedId);
        let to = this.state.blocks.findIndex(b => b.id === targetId);
        if (from < 0 || to < 0 || from === to) return;

        const dragged = this.state.blocks[from];
        const target = this.state.blocks[to];

        if (dragged.type === 'footer' || dragged.type === 'header') return;
        if (target.type === 'header' && !after) return;
        if (target.type === 'footer' && after) return;

        const [block] = this.state.blocks.splice(from, 1);
        to = this.state.blocks.findIndex(b => b.id === targetId);

        const headerIndex = this.state.blocks.findIndex(b => b.type === 'header');
        const footerIndex = this.state.blocks.findIndex(b => b.type === 'footer');
        let insertAt = after ? to + 1 : to;

        if (headerIndex >= 0) insertAt = Math.max(insertAt, headerIndex + 1);
        if (footerIndex >= 0) insertAt = Math.min(insertAt, footerIndex);

        this.state.blocks.splice(insertAt, 0, block);
        this.renderEmail();
    }

    updateSelectedProperty(path, value, inputType) {
        const block = this.state.blocks.find(b => b.id === this.selectedId);
        if (!block) return;

        if (
            block.type === 'footer'
            && this.options.requiredFooter
            && path === 'onlineEnabled'
        ) return;

        if (
            block.type === 'footer'
            && this.options.requiredFooter
            && ['unsubscribeLabel', 'onlineLabel'].includes(path)
            && !String(value).trim()
        ) return;

        const selectedColumnItem = this.getSelectedColumnItem();
        const target = selectedColumnItem?.item || block;

        let normalized = value;
        if (inputType === 'checkbox') {
            normalized = Boolean(value);
        } else if (inputType === 'number' || ['fontSize', 'padding', 'width', 'thickness', 'height', 'socialIconSize', 'socialGap', 'borderWidth'].some(k => path.endsWith(k))) {
            normalized = Number(value);
        }

        const parts = path.split('.');
        let cursor = target;
        for (let i = 0; i < parts.length - 1; i++) cursor = cursor[parts[i]];
        cursor[parts.at(-1)] = normalized;

        if (path === 'src') {
            target.size = null;
            target.embedded = false;
        }

        if (block.type === 'two-columns' && path === 'options.leftWidth') {
            block.options.rightWidth = 100 - normalized;
        }

        if (block.type === 'two-columns' && path === 'options.rightWidth') {
            block.options.leftWidth = 100 - normalized;
        }

        this.renderEmail();
        this.pushHistoryDebounced();
    }

    commit(mutator) {
        mutator();
        this.pushHistory();
        this.future = [];
    }

    pushHistory() {
        const snapshot = JSON.stringify(this.state);
        if (this.history.at(-1) !== snapshot) this.history.push(snapshot);
        if (this.history.length > 50) this.history.shift();
    }

    pushHistoryDebounced() {
        clearTimeout(this.historyTimer);
        this.historyTimer = setTimeout(() => {
            this.pushHistory();
            this.future = [];
        }, 250);
    }

    undo() {
        if (this.history.length <= 1) return;
        const current = this.history.pop();
        this.future.push(current);
        this.state = JSON.parse(this.history.at(-1));
        this.selectedId = null;
        this.selectedColumnId = null;
        this.selectedColumnItemId = null;
        this.render();
    }

    redo() {
        if (!this.future.length) return;
        const next = this.future.pop();
        this.history.push(next);
        this.state = JSON.parse(next);
        this.selectedId = null;
        this.selectedColumnId = null;
        this.selectedColumnItemId = null;
        this.render();
    }

    render() {
        this.renderEmail();
        this.renderProperties();
        this.renderPaletteState();
        this.updateEmailSizeIndicator();
    }

    renderPaletteState() {
        const footerButton = this.root.querySelector('[data-add="footer"]');
        const headerButton = this.root.querySelector('[data-add="header"]');

        const footerExists = this.state.blocks.some(block => block.type === 'footer');
        const headerExists = this.state.blocks.some(block => block.type === 'header');

        if (footerButton) {
            footerButton.disabled = footerExists;
            footerButton.title = footerExists ? this.t('messages.oneFooter') : '';
        }

        if (headerButton) {
            headerButton.disabled = headerExists;
            headerButton.title = headerExists ? this.t('messages.oneHeader') : '';
        }
    }

    renderEmail() {
        const imageFile = this.root.querySelector('[data-image-file]');
        imageFile.addEventListener('change', async (event) => {
            const file = event.target.files?.[0];
            if (!file || !this.selectedId) return;

            const block = this.state.blocks.find(b => b.id === this.selectedId && b.type === 'image');
            if (!block) return;

            if (!file.type.startsWith('image/')) {
                window.alert(this.t('messages.invalidImage'));
                event.target.value = '';
                return;
            }

            const dataUrl = await this.fileToDataUrl(file);

            this.commit(() => {
                block.src = dataUrl;
                block.fileName = file.name;
                block.size = file.size;
                block.embedded = true;
            });

            this.render();
            event.target.value = '';
        });

        const email = this.root.querySelector('[data-email]');
        email.style.maxWidth = this.state.settings.width + 'px';
        email.style.background = this.state.settings.contentBackgroundColor;
        email.parentElement.style.background = this.state.settings.backgroundColor;

        if (!this.state.blocks.length) {
            email.innerHTML = `<div class="bted-empty">${this.t('app.empty')}</div>`;
            return;
        }

        const hasContentBlock = this.state.blocks.some(block => !['header', 'footer'].includes(block.type));
        const hasFooter = this.state.blocks.some(block => block.type === 'footer');
        const emptyMessage = `<div class="bted-empty">${this.t('app.empty')}</div>`;

        let emailContent = (this.state.blocks[0]?.type === 'header' ? '' : this.insertControl(0)) + this.state.blocks.map((block, index) => {
            const selected = block.id === this.selectedId ? ' is-selected' : '';
            return `
                ${!hasContentBlock && block.type === 'footer' ? emptyMessage : ''}
                <section class="bted-block${selected}${block.type === 'footer' ? ' bted-footer-block' : ''}${block.type === 'header' ? ' bted-header-block' : ''}"
                         draggable="${['footer','header'].includes(block.type) ? 'false' : 'true'}"
                         data-block-id="${block.id}">
                    <div class="bted-block-tools">
                        ${['footer','header'].includes(block.type) ? '' : `
                            <button type="button" data-block-action="up" title="${this.t("toolbar.moveUp")}" ${(index === 0 || this.state.blocks[index - 1]?.type === 'header') ? 'disabled' : ''}>↑</button>
                            <button type="button" data-block-action="down" title="${this.t("toolbar.moveDown")}" ${(index === this.state.blocks.length - 1 || this.state.blocks[index + 1]?.type === 'footer') ? 'disabled' : ''}>↓</button>
                            <button type="button" data-block-action="duplicate" title="${this.t("toolbar.duplicate")}">⧉</button>
                        `}
                        ${block.type === 'footer' && this.options.requiredFooter ? '' : `
                            <button type="button" data-block-action="delete" title="${this.t("toolbar.delete")}">×</button>
                        `}
                    </div>
                    <div class="bted-block-frame" style="${this.blockBorderStyle(block)}">
                        ${this.renderEditorBlock(block)}
                    </div>
                </section>
                ${['footer'].includes(block.type) ? '' : this.insertControl(index + 1)}
            `;
        }).join('');

        if (!hasContentBlock && !hasFooter) emailContent += emptyMessage;

        email.innerHTML = emailContent;
        this.updateEmailSizeIndicator();
    }

    ensureBlockBorderOptions(block) {
        if (!block.options) block.options = {};
        if (['heading', 'text'].includes(block.type) && !block.options.backgroundColor) {
            block.options.backgroundColor = this.state.settings.contentBackgroundColor || '#ffffff';
        }
        if (block.options.borderWidth === undefined) block.options.borderWidth = 0;
        if (!block.options.borderColor) block.options.borderColor = '#d1d5db';
    }

    blockBorderStyle(block) {
        this.ensureBlockBorderOptions(block);

        const width = Number(block.options.borderWidth) || 0;
        const color = block.options.borderColor || '#d1d5db';

        if (width <= 0) return 'border:0;box-sizing:border-box;';

        return `border:${width}px solid ${color};box-sizing:border-box;`;
    }

    renderEditorBlock(block) {
        const o = block.options || {};
        if (block.type === 'heading') {
            return `<div style="padding:${o.padding}px;background:${o.backgroundColor};"><h2 data-inline-edit="heading" contenteditable="true" spellcheck="true" style="margin:0;font-size:${o.fontSize}pt;color:${o.color};text-align:${o.align}">${this.escapeHtml(block.content)}</h2></div>`;
        }
        if (block.type === 'text') {
            return `<div data-inline-edit="text" contenteditable="true" spellcheck="true" style="padding:${o.padding}px;background:${o.backgroundColor};text-align:${o.align};font-size:${o.fontSize}pt;color:${o.color}">${block.content}</div>`;
        }
        if (block.type === 'image') {
            const width = this.normalizeImageWidth(o.width);
            return `<div style="padding:${o.padding}px;text-align:center"><div class="bted-resizable-image" data-image-resize data-block-id="${block.id}" style="width:${width}%">${block.href ? `<a href="${this.escapeAttr(block.href)}" target="_blank" rel="noopener">` : ''}<img src="${this.escapeAttr(block.src)}" alt="${this.escapeAttr(block.alt)}" draggable="false">${block.href ? '</a>' : ''}${this.renderImageResizeHandle(width)}</div></div>`;
        }
        if (block.type === 'button') {
            return `<div style="padding:${o.padding}px;text-align:${o.align}"><a href="${this.escapeAttr(block.href)}" target="_blank" rel="noopener" class="bted-demo-button" style="background:${o.backgroundColor};color:${o.color};text-decoration:none">${this.escapeHtml(block.content)}</a></div>`;
        }
        if (block.type === 'divider') {
            return `<div style="padding:${o.padding}px"><hr style="border:0;border-top:${o.thickness}px solid ${o.color};margin:0"></div>`;
        }
        if (block.type === 'spacer') {
            return `<div style="height:${o.height}px"></div>`;
        }
        if (block.type === 'one-column') {
            const column = block.columns[0];
            return `
                <div class="bted-columns bted-columns-one"
                     style="padding:${o.padding}px;background:${o.backgroundColor};">
                    <div class="bted-column">
                        ${this.renderColumnItems(block, column)}
                    </div>
                </div>
            `;
        }
        if (block.type === 'two-columns') {
            const left = block.columns[0];
            const right = block.columns[1];
            const mobilePreview = this.previewMode === 'mobile';
            return `
                <div class="bted-columns bted-columns-two"
                     style="padding:${o.padding}px;background:${o.backgroundColor};gap:${mobilePreview ? 0 : o.gap}px;${mobilePreview ? 'display:block;' : ''}">
                    <div class="bted-column"
                         style="${mobilePreview ? 'width:100%;margin-bottom:12px;box-sizing:border-box;' : `flex:0 0 calc(${o.leftWidth}% - ${o.gap / 2}px);`}">
                        ${this.renderColumnItems(block, left)}
                    </div>
                    <div class="bted-column"
                         style="${mobilePreview ? 'width:100%;box-sizing:border-box;' : `flex:0 0 calc(${o.rightWidth}% - ${o.gap / 2}px);`}">
                        ${this.renderColumnItems(block, right)}
                    </div>
                </div>
            `;
        }
        if (block.type === 'header') {
            const image = `<img src="${this.escapeAttr(block.src)}"
                                alt="${this.escapeAttr(block.alt)}"
                                style="display:block;width:${o.width}%;max-width:100%;height:auto;${o.align === 'center' ? 'margin:0 auto;' : o.align === 'right' ? 'margin-left:auto;' : 'margin-right:auto;'}">`;

            return `
                <div class="bted-header"
                     style="padding:${o.padding}px;background:${o.backgroundColor};text-align:${o.align};">
                    ${block.href ? `<a href="${this.escapeAttr(block.href)}" target="_blank" rel="noopener">${image}</a>` : image}
                </div>
            `;
        }
        if (block.type === 'header') {
            const alignMargin = o.align === 'center'
                ? 'margin:0 auto;'
                : o.align === 'right'
                    ? 'margin-left:auto;'
                    : 'margin-right:auto;';

            const image = `<img src="${this.escapeAttr(block.src)}"
                                alt="${this.escapeAttr(block.alt)}"
                                width="${Math.round(this.state.settings.width * o.width / 100)}"
                                style="display:block;width:${o.width}%;max-width:100%;height:auto;border:0;${alignMargin}">`;

            return `<tr>
<td style="padding:${o.padding}px;background:${o.backgroundColor};text-align:${o.align};">
${block.href ? `<a href="${this.escapeAttr(block.href)}" target="_blank">${image}</a>` : image}
</td>
</tr>`;
        }
        if (block.type === 'footer') {
            const social = (block.links || []).map(link => `
                <a href="${this.escapeAttr(link.url)}"
                   target="_blank"
                   rel="noopener"
                   class="bted-footer-social-link"
                   title="${this.escapeAttr(this.footerIconLabel(link.type))}">
                    <img src="${this.escapeAttr(this.footerIconUrl(link.type))}"
                         alt="${this.escapeAttr(this.footerIconLabel(link.type))}"
                         width="${block.socialIconSize}"
                         height="${block.socialIconSize}">
                </a>
            `).join('');

            return `
                <div class="bted-footer"
                     style="padding:${o.padding}px;background:${o.backgroundColor};text-align:${o.align};font-size:${o.fontSize}pt;color:${o.color};">
                    <div class="bted-footer-text">${this.escapeHtml(block.text)}</div>
                    <div class="bted-footer-links">
                        <a href="{{unsubscribe_url}}" target="_blank" rel="noopener" style="color:${o.linkColor};">${this.escapeHtml(block.unsubscribeLabel)}</a>
                        ${block.onlineEnabled ? `<span> · </span><a href="{{online_url}}" target="_blank" rel="noopener" style="color:${o.linkColor};">${this.escapeHtml(block.onlineLabel)}</a>` : ''}
                    </div>
                    ${social ? `<div class="bted-footer-socials" style="justify-content:${block.socialAlign};gap:${block.socialGap}px;">${social}</div>` : ''}
                </div>
            `;
        }
        return '';
    }

    renderProperties() {
        const container = this.root.querySelector('[data-properties]');
        const block = this.state.blocks.find(b => b.id === this.selectedId);
        if (!block) {
            container.innerHTML = `<div class="bted-empty-properties">${this.t('app.selectBlock')}</div>`;
            return;
        }

        const fields = [];
        const text = (label, prop, value) => fields.push(this.field(label, `<input data-prop="${prop}" value="${this.escapeAttr(value)}">`));
        const number = (label, prop, value, min = 0, max = 100) => fields.push(this.field(label, `<input type="number" min="${min}" max="${max}" data-prop="${prop}" value="${value}">`));
        const color = (label, prop, value) => fields.push(this.field(label, `<input type="color" data-prop="${prop}" value="${value}">`));
        const select = (label, prop, value, values) => fields.push(this.field(label, `<select data-prop="${prop}">${values.map(v => `<option value="${v}" ${v === value ? 'selected' : ''}>${v}</option>`).join('')}</select>`));
        const backgroundColorLabel = this.t('properties.backgroundColor') === 'properties.backgroundColor'
            ? this.t('toolbar.backgroundColor')
            : this.t('properties.backgroundColor');

        const selectedColumnItem = this.getSelectedColumnItem();
        if (selectedColumnItem) {
            const item = selectedColumnItem.item;

            if (item.type === 'text') {
                fields.push(this.field('HTML du texte', `<textarea data-prop="content" rows="8">${this.escapeHtml(item.content)}</textarea>`));
                number(this.t('properties.size'), 'fontSize', item.fontSize || 12, 6, 54);
                color(this.t('properties.color'), 'color', item.color || '#374151');
                color(backgroundColorLabel, 'backgroundColor', item.backgroundColor || block.options?.backgroundColor || '#ffffff');
                number(this.t('properties.padding'), 'padding', item.padding ?? 0, 0, 80);
                select(this.t('properties.alignment'), 'align', item.align || 'left', ['left', 'center', 'right', 'justify']);
                fields.push(`<div class="bted-properties-section-title">${this.t('properties.border')}</div>`);
                number(this.t('properties.borderWidth'), 'borderWidth', item.borderWidth ?? 0, 0, 20);
                color(this.t('properties.borderColor'), 'borderColor', item.borderColor || '#d1d5db');
            }

            if (item.type === 'image') {
                fields.push(`
                    <div class="bted-image-actions">
                        <button type="button" data-image-action="library">${this.t('properties.chooseMedia')}</button>
                    </div>
                `);
                if (item.src) {
                    fields.push(`
                        <div class="bted-image-preview">
                            <img src="${this.escapeAttr(item.src)}" alt="${this.escapeAttr(item.alt)}">
                        </div>
                    `);
                }
                text(this.t('properties.imageUrl'), 'src', item.src);
                text(this.t('properties.altText'), 'alt', item.alt);
                text(this.t('properties.link'), 'href', item.href);
                number(this.t('properties.widthPercent'), 'width', item.width, 10, 100);
            }

            if (item.type === 'button') {
                text(this.t('properties.text'), 'content', item.content);
                text(this.t('properties.link'), 'href', item.href);
                color(this.t('properties.background'), 'backgroundColor', item.backgroundColor);
                color(this.t('properties.textColor'), 'color', item.color);
                select(this.t('properties.alignment'), 'align', item.align || 'left', ['left', 'center', 'right']);
            }

            container.innerHTML = fields.join('');
            return;
        }

        if (block.type === 'heading') {
            fields.push(`<div class="bted-inline-hint">${this.t('hints.headingInline')}</div>`);
            text(this.t('properties.text'), 'content', block.content);
            number(this.t('properties.size'), 'options.fontSize', block.options.fontSize, 6, 54);
            color(this.t('properties.color'), 'options.color', block.options.color);
            color(backgroundColorLabel, 'options.backgroundColor', block.options.backgroundColor);
            number(this.t('properties.padding'), 'options.padding', block.options.padding, 0, 80);
        }

        if (block.type === 'text') {
            fields.push(`<div class="bted-inline-hint">${this.t('hints.textInline')}</div>`);
            fields.push(this.field('HTML du texte', `<textarea data-prop="content" rows="8">${this.escapeHtml(block.content)}</textarea>`));
            color(backgroundColorLabel, 'options.backgroundColor', block.options.backgroundColor);
            number(this.t('properties.padding'), 'options.padding', block.options.padding, 0, 80);
        }

        if (block.type === 'image') {
            fields.push(`
                <div class="bted-image-actions">
                    <button type="button" data-image-action="library">${this.t('properties.chooseMedia')}</button>
                </div>
            `);

            if (block.src) {
                fields.push(`
                    <div class="bted-image-preview">
                        <img src="${this.escapeAttr(block.src)}" alt="${this.escapeAttr(block.alt)}">
                    </div>
                `);
            }

            text(this.t('properties.imageUrl'), 'src', block.src);
            text(this.t('properties.altText'), 'alt', block.alt);
            text(this.t('properties.link'), 'href', block.href);
            number(this.t('properties.widthPercent'), 'options.width', block.options.width, 10, 100);
            number(this.t('properties.padding'), 'options.padding', block.options.padding, 0, 80);
        }

        if (block.type === 'button') {
            text(this.t('properties.text'), 'content', block.content);
            text(this.t('properties.link'), 'href', block.href);
            color(this.t('properties.background'), 'options.backgroundColor', block.options.backgroundColor);
            color('Texte', 'options.color', block.options.color);
            number(this.t('properties.padding'), 'options.padding', block.options.padding, 0, 80);
        }

        if (block.type === 'divider') {
            color(this.t('properties.color'), 'options.color', block.options.color);
            number(this.t('properties.thickness'), 'options.thickness', block.options.thickness, 1, 10);
            number(this.t('properties.padding'), 'options.padding', block.options.padding, 0, 80);
        }

        if (block.type === 'spacer') {
            number(this.t('properties.height'), 'options.height', block.options.height, 5, 200);
        }

        if (block.type === 'one-column') {
            fields.push(`<div class="bted-inline-hint">${this.t('hints.oneColumn')}</div>`);
            color(this.t('properties.background'), 'options.backgroundColor', block.options.backgroundColor);
            number(this.t('properties.padding'), 'options.padding', block.options.padding, 0, 80);
        }

        if (block.type === 'two-columns') {
            fields.push(`<div class="bted-inline-hint">${this.t('hints.twoColumns')}</div>`);
            color(this.t('properties.background'), 'options.backgroundColor', block.options.backgroundColor);
            number(this.t('properties.padding'), 'options.padding', block.options.padding, 0, 80);
            number(this.t('properties.gap'), 'options.gap', block.options.gap, 0, 40);
            number(this.t('properties.leftWidth'), 'options.leftWidth', block.options.leftWidth, 20, 80);
            number(this.t('properties.rightWidth'), 'options.rightWidth', block.options.rightWidth, 20, 80);
        }

        if (block.type === 'header') {
            fields.push(`<div class="bted-inline-hint">${this.t('hints.headerMedia')}</div>`);
            fields.push(`
                <div class="bted-image-actions">
                    <button type="button" data-image-action="library">${this.t('properties.chooseMedia')}</button>
                </div>
            `);

            if (block.src) {
                fields.push(`
                    <div class="bted-image-preview">
                        <img src="${this.escapeAttr(block.src)}" alt="${this.escapeAttr(block.alt)}">
                    </div>
                `);
            }

            text(this.t('properties.imageUrl'), 'src', block.src);
            text(this.t('properties.altText'), 'alt', block.alt);
            text(this.t('properties.link'), 'href', block.href);
            number(this.t('properties.widthPercent'), 'options.width', block.options.width, 10, 100);
            color(this.t('properties.background'), 'options.backgroundColor', block.options.backgroundColor);
            number(this.t('properties.padding'), 'options.padding', block.options.padding, 0, 80);

            fields.push(this.field(this.t('properties.alignment'), `
                <select data-prop="options.align">
                    ${['left','center','right'].map(v => `<option value="${v}" ${v === block.options.align ? 'selected' : ''}>${v}</option>`).join('')}
                </select>
            `));
        }

        if (block.type === 'footer') {
            text(this.t('properties.text'), 'text', block.text);
            text(this.t('properties.unsubscribeLabel'), 'unsubscribeLabel', block.unsubscribeLabel);

            if (this.options.requiredFooter) {
                fields.push(`<div class="bted-inline-hint">${this.t('hints.requiredFooter')}</div>`);
            } else {
                fields.push(this.field(this.t('properties.onlineVersion'), `
                    <label class="bted-switch-row">
                        <input type="checkbox"
                               data-prop-checkbox="onlineEnabled"
                               ${block.onlineEnabled ? 'checked' : ''}>
                        <span>${this.t('properties.showLink')}</span>
                    </label>
                `));
            }

            if (block.onlineEnabled) {
                text(this.t('properties.onlineLabel'), 'onlineLabel', block.onlineLabel);
            }

            color(this.t('properties.textColor'), 'options.color', block.options.color);
            color(this.t('properties.linkColor'), 'options.linkColor', block.options.linkColor);
            color(this.t('properties.background'), 'options.backgroundColor', block.options.backgroundColor);
            number(this.t('toolbar.fontSize'), 'options.fontSize', block.options.fontSize, 6, 15);
            number(this.t('properties.padding'), 'options.padding', block.options.padding, 0, 80);

            fields.push(this.field(this.t('properties.footerAlignment'), `
                <select data-prop="options.align">
                    ${['left','center','right'].map(v => `<option value="${v}" ${v === block.options.align ? 'selected' : ''}>${v}</option>`).join('')}
                </select>
            `));

            fields.push(`<div class="bted-properties-section-title">${this.t('properties.socialSites')}</div>`);
            fields.push(`<button type="button" class="bted-footer-add-link" data-footer-add-link>${this.t('footer.addLink')}</button>`);

            (block.links || []).forEach((link, index) => {
                fields.push(`
                    <div class="bted-footer-link-editor">
                        <div class="bted-footer-link-head">
                            <strong>${this.t('properties.linkNumber', { number: index + 1 })}</strong>
                            <div class="bted-footer-link-tools">
                                <button type="button"
                                        data-footer-move-link="${link.id}"
                                        data-delta="-1"
                                        ${index === 0 ? 'disabled' : ''}>↑</button>
                                <button type="button"
                                        data-footer-move-link="${link.id}"
                                        data-delta="1"
                                        ${index === block.links.length - 1 ? 'disabled' : ''}>↓</button>
                                <button type="button"
                                        data-footer-remove-link="${link.id}">×</button>
                            </div>
                        </div>
                        <label class="bted-field">
                            <span>${this.t('properties.type')}</span>
                            <select data-footer-link-id="${link.id}" data-footer-link-prop="type">
                                ${['facebook','instagram','linkedin','x','youtube','tiktok','website'].map(type => `<option value="${type}" ${type === link.type ? 'selected' : ''}>${this.footerIconLabel(type)}</option>`).join('')}
                            </select>
                        </label>
                        <label class="bted-field">
                            <span>${this.t('properties.url')}</span>
                            <input value="${this.escapeAttr(link.url)}"
                                   data-footer-link-id="${link.id}"
                                   data-footer-link-prop="url">
                        </label>
                    </div>
                `);
            });

            if ((block.links || []).length) {
                fields.push(this.field(this.t('properties.socialAlignment'), `
                    <select data-prop="socialAlign">
                        ${['left','center','right'].map(v => `<option value="${v}" ${v === block.socialAlign ? 'selected' : ''}>${v}</option>`).join('')}
                    </select>
                `));
                number(this.t('properties.iconSize'), 'socialIconSize', block.socialIconSize, 16, 48);
                number(this.t('properties.spacing'), 'socialGap', block.socialGap, 0, 30);
            }

            fields.push(`<div class="bted-inline-hint">${this.t('hints.footerVariables')}</div>`);
        }

        this.ensureBlockBorderOptions(block);

        fields.push(`<div class="bted-properties-section-title">${this.t('properties.border')}</div>`);
        number(this.t('properties.borderWidth'), 'options.borderWidth', block.options.borderWidth, 0, 20);
        color(this.t('properties.color'), 'options.borderColor', block.options.borderColor);

        container.innerHTML = fields.join('');
    }

    field(label, control) {
        return `<label class="bted-field"><span>${label}</span>${control}</label>`;
    }

    getData() {
        return structuredClone(this.state);
    }

    /**
     * Imports a legacy HTML newsletter as one editable rich-text block.
     * This deliberately does not try to recreate native designer blocks: the
     * original layout is preserved while future saves use the JSON v1 format.
     */
    importHtml(value, options = {}) {
        const content = this.prepareImportedHtml(value, options);

        if (!content) {
            throw new Error(this.t('messages.emptyImportedHtml'));
        }

        const block = this.createBlock('text');
        block.content = this.convertInlineFontSizesToPoints(content);

        const allowedAlignments = ['left', 'center', 'right', 'justify'];
        if (allowedAlignments.includes(options.align)) {
            block.options.align = options.align;
        }

        ['fontSize', 'padding'].forEach(key => {
            const number = Number(options[key]);
            if (Number.isFinite(number) && number >= 0) block.options[key] = number;
        });

        if (typeof options.color === 'string' && options.color.trim()) {
            block.options.color = options.color.trim();
        }

        const settings = structuredClone(this.state.settings);
        if (options.settings && typeof options.settings === 'object') {
            Object.assign(settings, options.settings);
        }

        // The limit is an integration setting, not data controlled by imported HTML.
        settings.maxEmailSizeKb = Math.max(
            1,
            Number(this.options.maxEmailSizeKb) || 1024
        );

        this.load({
            version: 1,
            settings,
            blocks: [block]
        });

        return this.getData();
    }

    prepareImportedHtml(value, options = {}) {
        let html = String(value ?? '').trim();
        if (!html) return '';

        // Legacy PHP/SQL exports may prefix every HTML tag with a backslash
        // (for example \<p> or \</p>). These slashes are storage escaping,
        // not newsletter content.
        if (this.looksLikeBackslashEscapedHtml(html)) {
            html = html.replace(/\\+(?=<\/?[a-z]|<!doctype)/gi, '');
        }

        // Some old applications stored the complete newsletter HTML escaped,
        // sometimes more than once. Decode only when the value resembles tags.
        for (let pass = 0; pass < 2 && this.looksLikeEncodedHtml(html); pass += 1) {
            const decoder = document.createElement('textarea');
            decoder.innerHTML = html;
            const decoded = decoder.value.trim();
            if (!decoded || decoded === html) break;
            html = decoded;
        }

        const parsed = new DOMParser().parseFromString(html, 'text/html');

        parsed.querySelectorAll(
            'script,style,link,meta,title,iframe,object,embed,base,form,input,textarea,select,option'
        ).forEach(node => node.remove());

        const comments = parsed.createTreeWalker(parsed, 128);
        const commentsToRemove = [];
        while (comments.nextNode()) commentsToRemove.push(comments.currentNode);
        commentsToRemove.forEach(comment => comment.remove());

        parsed.querySelectorAll('*').forEach(element => {
            [...element.attributes].forEach(attribute => {
                const name = attribute.name.toLowerCase();
                const attributeValue = attribute.value.trim();
                const normalizedUrl = attributeValue.replace(/[\u0000-\u0020]+/g, '');

                if (name.startsWith('on') || name === 'srcdoc') {
                    element.removeAttribute(attribute.name);
                    return;
                }

                if (
                    ['href', 'src', 'xlink:href', 'action', 'formaction'].includes(name)
                    && /^(?:javascript:|vbscript:|data:(?:text\/html|application\/xhtml\+xml))/i.test(normalizedUrl)
                ) {
                    element.removeAttribute(attribute.name);
                    return;
                }

                if (
                    name === 'style'
                    && /(?:expression\s*\(|url\s*\(\s*['"]?\s*javascript:)/i.test(attributeValue)
                ) {
                    element.removeAttribute(attribute.name);
                }
            });
        });

        let container = null;
        if (typeof options.contentSelector === 'string' && options.contentSelector.trim()) {
            try {
                container = parsed.querySelector(options.contentSelector.trim());
            } catch {
                throw new Error(this.t('messages.invalidImportSelector'));
            }
        }

        container ||= parsed.querySelector('.email-container');
        container ||= parsed.body;

        return (container === parsed.body ? container.innerHTML : container.outerHTML).trim();
    }

    looksLikeEncodedHtml(value) {
        return /&(?:amp;)*lt;(?:!doctype|\/?[a-z][^;]*?)&(?:amp;)*gt;/i.test(value);
    }

    looksLikeBackslashEscapedHtml(value) {
        return /\\+<(?:!doctype|\/?[a-z][^>]*>)/i.test(value);
    }

    migrateLegacyBlockContent(block) {
        if (!block || !['text', 'heading'].includes(block.type)) return;
        if (typeof block.content !== 'string') return;

        if (
            this.looksLikeEncodedHtml(block.content)
            || this.looksLikeBackslashEscapedHtml(block.content)
        ) {
            block.content = this.prepareImportedHtml(block.content);
        }
    }

    pixelsToPoints(value) {
        const pixels = Number(value);
        if (!Number.isFinite(pixels)) return value;
        return Number((pixels * 0.75).toFixed(2));
    }

    convertInlineFontSizesToPoints(value) {
        if (typeof value !== 'string') return value;

        return value.replace(/font-size\s*:\s*(\d*\.?\d+)px\b/gi, (match, pixels) => {
            return `font-size:${this.pixelsToPoints(pixels)}pt`;
        });
    }

    migrateProjectFontSizesToPoints() {
        this.state.blocks.forEach(block => {
            if (['heading', 'text', 'footer'].includes(block.type) && block.options) {
                block.options.fontSize = this.pixelsToPoints(block.options.fontSize);
            }

            if (block.type === 'text') {
                block.content = this.convertInlineFontSizesToPoints(block.content);
            }

            if (!['one-column', 'two-columns'].includes(block.type)) return;

            (block.columns || []).forEach(column => {
                (column.items || []).forEach(item => {
                    if (item.type !== 'text') return;
                    item.fontSize = this.pixelsToPoints(item.fontSize);
                    item.content = this.convertInlineFontSizesToPoints(item.content);
                });
            });
        });
    }

    getEmailSizeEstimate() {
        const htmlBytes = new TextEncoder().encode(this.getHtml()).length;
        const images = [];

        this.state.blocks.forEach(block => {
            if (['image', 'header'].includes(block.type)) images.push(block);
            if (['one-column', 'two-columns'].includes(block.type)) {
                (block.columns || []).forEach(column => {
                    (column.items || []).forEach(item => {
                        if (item.type === 'image') images.push(item);
                    });
                });
            }
        });

        let embeddedBytes = 0;
        let embeddedCount = 0;

        images.forEach(image => {
            const rawBytes = Math.max(0, Math.round(Number(image.size) || 0));
            if (image.embedded !== true || rawBytes === 0) return;

            const base64Bytes = 4 * Math.ceil(rawBytes / 3);
            const lineBreakBytes = 2 * Math.ceil(base64Bytes / 76);
            const mimeHeadersAndBoundary = 320;

            embeddedBytes += base64Bytes + lineBreakBytes + mimeHeadersAndBoundary;
            embeddedCount += 1;
        });

        const mimeEnvelopeBytes = embeddedCount ? 512 : 0;
        const totalBytes = htmlBytes + embeddedBytes + mimeEnvelopeBytes;

        return {
            htmlBytes,
            embeddedBytes,
            mimeEnvelopeBytes,
            embeddedCount,
            totalBytes
        };
    }

    updateEmailSizeIndicator() {
        const container = this.root.querySelector('[data-email-size]');
        if (!container) return;

        const label = container.querySelector('[data-email-size-label]');
        const limitKb = Math.max(1, Number(this.state.settings.maxEmailSizeKb) || 1024);
        const estimate = this.getEmailSizeEstimate();
        const ratio = estimate.totalBytes / (limitKb * 1024);
        const state = ratio > 1 ? 'exceeded' : ratio >= 0.8 ? 'near' : 'normal';
        const estimatedLabel = this.translationOr(
            'emailSize.estimated',
            'Estimated size',
            'Poids estimé'
        );

        label.textContent = `${estimatedLabel}: ${this.formatSize(estimate.totalBytes)} / ${this.formatSize(limitKb * 1024)}`;
        container.classList.remove('is-normal', 'is-near', 'is-exceeded');
        container.classList.add(`is-${state}`);
        container.title = this.translationOr(
            `emailSize.${state}`,
            'Estimated email size',
            'Poids estimé du message'
        );
    }

    formatSize(bytes) {
        const kb = Math.max(0, Number(bytes) || 0) / 1024;

        if (kb >= 1024) {
            return `${(kb / 1024).toFixed(kb >= 10240 ? 0 : 1)} ${this.translationOr('emailSize.megabytes', 'MB', 'Mo')}`;
        }

        return `${Math.ceil(kb)} ${this.translationOr('emailSize.kilobytes', 'KB', 'Ko')}`;
    }

    translationOr(key, fallback, frenchFallback = fallback) {
        const translated = this.t(key);

        if (translated !== key) return translated;

        return this.t('toolbar.desktop') === 'Ordinateur'
            ? frenchFallback
            : fallback;
    }

    load(data) {
        if (!data || data.version !== 1 || !Array.isArray(data.blocks)) {
            throw new Error(this.t('messages.invalidProject'));
        }
        this.state = structuredClone(data);

        if (!this.state.settings || typeof this.state.settings !== 'object') {
            this.state.settings = {};
        }

        if (this.state.settings.fontSizeUnit !== 'pt') {
            this.migrateProjectFontSizesToPoints();
        }

        this.state.settings.fontSizeUnit = 'pt';

        this.state.settings.maxEmailSizeKb = Math.max(
            1,
            Number(this.options.maxEmailSizeKb) || 1024
        );
        this.state.settings.requiredFooter = Boolean(this.options.requiredFooter);

        if (
            this.options.requiredFooter
            && !this.state.blocks.some(block => block.type === 'footer')
        ) {
            this.state.blocks.push(this.createBlock('footer'));
        }

        this.state.blocks.forEach(block => {
            this.migrateLegacyBlockContent(block);

            if (block.type === 'footer') {
                if (!Array.isArray(block.links)) block.links = [];
                if (this.options.requiredFooter || typeof block.onlineEnabled !== 'boolean') {
                    block.onlineEnabled = true;
                }
                if (!block.unsubscribeLabel) block.unsubscribeLabel = this.t('defaults.unsubscribe');
                if (!block.onlineLabel) block.onlineLabel = this.t('defaults.online');
                if (!block.socialAlign) block.socialAlign = 'center';
                if (!block.socialIconSize) block.socialIconSize = 28;
                if (block.socialGap === undefined) block.socialGap = 8;
                return;
            }

            if (!['one-column', 'two-columns'].includes(block.type)) return;

            (block.columns || []).forEach(column => {
                if (!Array.isArray(column.items)) {
                    column.items = [{
                        id: this.uid(),
                        type: 'text',
                        content: column.content || this.t('defaults.column'),
                        backgroundColor: block.options?.backgroundColor || '#ffffff',
                        padding: 0,
                        borderWidth: 0,
                        borderColor: '#d1d5db'
                    }];
                    delete column.content;
                }

                (column.items || []).forEach(item => {
                    this.migrateLegacyBlockContent(item);

                    if (item.type === 'text') {
                        if (!item.align) item.align = 'left';
                        if (!item.fontSize) item.fontSize = 12;
                        if (!item.color) item.color = '#374151';
                        if (!item.backgroundColor) {
                            item.backgroundColor = block.options?.backgroundColor || '#ffffff';
                        }
                        if (item.padding === undefined) item.padding = 0;
                        if (item.borderWidth === undefined) item.borderWidth = 0;
                        if (!item.borderColor) item.borderColor = '#d1d5db';
                    }
                    if (item.type === 'image') {
                        if (typeof item.embedded !== 'boolean') item.embedded = false;
                        if (!Number.isFinite(Number(item.size)) || Number(item.size) < 0) {
                            item.size = null;
                        }
                    }
                });
            });
        });

        this.state.blocks.forEach(block => {
            if (!['image', 'header'].includes(block.type)) return;
            if (typeof block.embedded !== 'boolean') block.embedded = false;
            if (!Number.isFinite(Number(block.size)) || Number(block.size) < 0) {
                block.size = null;
            }
        });

        this.state.blocks.forEach(block => {
            this.ensureBlockBorderOptions(block);
        });

        const headers = this.state.blocks.filter(block => block.type === 'header');
        const footers = this.state.blocks.filter(block => block.type === 'footer');

        if (headers.length || footers.length) {
            const header = headers[0] || null;
            const footer = footers[0] || null;

            this.state.blocks = this.state.blocks.filter(block => !['header', 'footer'].includes(block.type));

            if (header) this.state.blocks.unshift(header);
            if (footer) this.state.blocks.push(footer);
        }

        this.selectedId = null;
        this.selectedColumnId = null;
        this.selectedColumnItemId = null;
        this.history = [];
        this.future = [];
        this.pushHistory();
        this.render();
    }

    getHtml() {
        const s = this.state.settings;
        const blocks = this.state.blocks.map(block => this.renderEmailBlockWithBorder(block)).join('');
        return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Newsletter</title>
<style>
@media only screen and (max-width:620px){
    .email-container{width:100%!important}
    .email-pad{padding-left:16px!important;padding-right:16px!important}
    .email-column{display:block!important;width:100%!important;box-sizing:border-box!important;padding-left:0!important;padding-right:0!important;padding-bottom:16px!important}
}
</style>
</head>
<body style="margin:0;padding:0;background:${s.backgroundColor};">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;background:${s.backgroundColor};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" class="email-container" width="${s.width}" cellspacing="0" cellpadding="0" border="0" style="width:${s.width}px;max-width:100%;background:${s.contentBackgroundColor};">
${blocks}
</table>
</td></tr>
</table>
</body>
</html>`;
    }

    renderEmailBlockWithBorder(block) {
        const html = this.renderEmailBlock(block);
        if (!html) return '';

        this.ensureBlockBorderOptions(block);

        const width = Number(block.options.borderWidth) || 0;
        if (width <= 0) return html;

        const color = block.options.borderColor || '#d1d5db';
        const borderStyle = `border:${width}px solid ${color};box-sizing:border-box;`;

        if (/<td\b[^>]*\bstyle="/i.test(html)) {
            return html.replace(
                /<td\b([^>]*)\bstyle="([^"]*)"/i,
                `<td$1style="${borderStyle}$2"`
            );
        }

        return html.replace(
            /<td\b/i,
            `<td style="${borderStyle}"`
        );
    }

    renderEmailBlock(block) {
        const o = block.options || {};
        if (block.type === 'heading') {
            return `<tr><td class="email-pad" bgcolor="${this.escapeAttr(o.backgroundColor)}" style="padding:${o.padding}px;background:${o.backgroundColor};text-align:${o.align};"><h2 style="margin:0;font-family:Arial,sans-serif;font-size:${o.fontSize}pt;line-height:1.25;color:${o.color};">${this.escapeHtml(block.content)}</h2></td></tr>`;
        }
        if (block.type === 'text') {
            return `<tr><td class="email-pad" bgcolor="${this.escapeAttr(o.backgroundColor)}" style="padding:${o.padding}px;background:${o.backgroundColor};text-align:${o.align};font-family:Arial,sans-serif;font-size:${o.fontSize}pt;line-height:1.5;color:${o.color};">${block.content}</td></tr>`;
        }
        if (block.type === 'image') {
            const img = `<img src="${this.escapeAttr(block.src)}" alt="${this.escapeAttr(block.alt)}" width="${Math.round(this.state.settings.width * o.width / 100)}" style="display:block;width:${o.width}%;max-width:100%;height:auto;border:0;margin:0 auto;">`;
            return `<tr><td style="padding:${o.padding}px;text-align:center;">${block.href ? `<a href="${this.escapeAttr(block.href)}" target="_blank">${img}</a>` : img}</td></tr>`;
        }
        if (block.type === 'button') {
            return `<tr><td class="email-pad" style="padding:${o.padding}px;text-align:${o.align};"><table role="presentation" cellspacing="0" cellpadding="0" border="0" style="display:inline-table;"><tr><td bgcolor="${o.backgroundColor}" style="border-radius:5px;"><a href="${this.escapeAttr(block.href)}" target="_blank" style="display:inline-block;padding:12px 20px;font-family:Arial,sans-serif;font-size:12pt;color:${o.color};text-decoration:none;">${this.escapeHtml(block.content)}</a></td></tr></table></td></tr>`;
        }
        if (block.type === 'divider') {
            return `<tr><td class="email-pad" style="padding:${o.padding}px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td style="border-top:${o.thickness}px solid ${o.color};font-size:0;line-height:0;">&nbsp;</td></tr></table></td></tr>`;
        }
        if (block.type === 'spacer') {
            return `<tr><td height="${o.height}" style="height:${o.height}px;font-size:0;line-height:0;">&nbsp;</td></tr>`;
        }
        if (block.type === 'one-column') {
            const column = block.columns[0];
            return `<tr>
<td style="padding:${o.padding}px;background:${o.backgroundColor};">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
<tr>
<td style="font-family:Arial,sans-serif;font-size:12pt;line-height:1.5;color:#374151;">${this.renderColumnEmailItems(column)}</td>
</tr>
</table>
</td>
</tr>`;
        }
        if (block.type === 'two-columns') {
            const left = block.columns[0];
            const right = block.columns[1];
            return `<tr>
<td style="padding:${o.padding}px;background:${o.backgroundColor};">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
<tr>
<td class="email-column" width="${o.leftWidth}%" valign="top" style="width:${o.leftWidth}%;font-family:Arial,sans-serif;font-size:12pt;line-height:1.5;color:#374151;padding-right:${o.gap / 2}px;">${this.renderColumnEmailItems(left)}</td>
<td class="email-column" width="${o.rightWidth}%" valign="top" style="width:${o.rightWidth}%;font-family:Arial,sans-serif;font-size:12pt;line-height:1.5;color:#374151;padding-left:${o.gap / 2}px;">${this.renderColumnEmailItems(right)}</td>
</tr>
</table>
</td>
</tr>`;
        }
        if (block.type === 'header') {
            const alignMargin = o.align === 'center'
                ? 'margin:0 auto;'
                : o.align === 'right'
                    ? 'margin-left:auto;'
                    : 'margin-right:auto;';

            const img = `<img src="${this.escapeAttr(block.src)}"
                              alt="${this.escapeAttr(block.alt)}"
                              width="${Math.round(this.state.settings.width * o.width / 100)}"
                              style="display:block;width:${o.width}%;max-width:100%;height:auto;border:0;${alignMargin}">`;

            return `<tr>
<td style="padding:${o.padding}px;background:${o.backgroundColor};text-align:${o.align};">
${block.href ? `<a href="${this.escapeAttr(block.href)}" target="_blank" rel="noopener">${img}</a>` : img}
</td>
</tr>`;
        }

        if (block.type === 'footer') {
            const social = (block.links || []).map(link => `
<a href="${this.escapeAttr(link.url)}" target="_blank" style="display:inline-block;text-decoration:none;margin:0 ${block.socialGap / 2}px;">
<img src="${this.escapeAttr(this.footerIconUrl(link.type))}" alt="${this.escapeAttr(this.footerIconLabel(link.type))}" width="${block.socialIconSize}" height="${block.socialIconSize}" style="display:block;border:0;width:${block.socialIconSize}px;height:${block.socialIconSize}px;">
</a>`).join('');

            return `<tr>
<td style="padding:${o.padding}px;background:${o.backgroundColor};text-align:${o.align};font-family:Arial,sans-serif;font-size:${o.fontSize}pt;line-height:1.5;color:${o.color};">
<div style="margin-bottom:8px;">${this.escapeHtml(block.text)}</div>
<div>
<a href="{{unsubscribe_url}}" style="color:${o.linkColor};text-decoration:underline;">${this.escapeHtml(block.unsubscribeLabel)}</a>
${block.onlineEnabled ? ` <span style="color:${o.color};">·</span> <a href="{{online_url}}" style="color:${o.linkColor};text-decoration:underline;">${this.escapeHtml(block.onlineLabel)}</a>` : ''}
</div>
${social ? `<div style="padding-top:14px;text-align:${block.socialAlign};">${social}</div>` : ''}
</td>
</tr>`;
        }
        return '';
    }

    escapeHtml(value = '') {
        return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[ch]));
    }

    escapeAttr(value = '') {
        return this.escapeHtml(value);
    }
}
