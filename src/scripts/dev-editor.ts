import Sortable from 'sortablejs';
import { isItemVisibleInLocale, type Locale } from '../lib/i18n';
import type { Category, Item, SiteConfig, Status } from '../lib/schema';

interface CatalogPayload {
  ok: boolean;
  hash: string;
  site: SiteConfig;
  tags: string[];
  categories: Category[];
  items: Item[];
  icons: string[];
  message?: string;
}

const EDIT_MODE_KEY = 'llmindex_dev_edit_mode';
const SHOW_HIDDEN_KEY = 'llmindex_dev_show_hidden';

const EDITOR_STYLES = `
  /* Dev Editor Floating Bar & Overlays */
  body.dev-edit-mode {
    padding-bottom: 84px;
  }
  .dev-fab {
    position: fixed;
    right: 20px;
    bottom: 20px;
    z-index: 60;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 9px 14px;
    border-radius: 999px;
    border: 1px solid rgba(23, 23, 23, 0.14);
    background: #171717;
    color: #ffffff;
    font-size: 13px;
    font-weight: 500;
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.18);
    cursor: pointer;
    transition: transform .15s, opacity .15s;
  }
  .dev-fab:hover { transform: translateY(-1px); opacity: 0.94; }
  html.dark .dev-fab {
    background: #f5f5f5;
    color: #171717;
    border-color: rgba(255, 255, 255, 0.16);
  }
  .dev-dock {
    position: fixed;
    left: 50%;
    bottom: 16px;
    transform: translateX(-50%);
    z-index: 60;
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    max-width: calc(100vw - 24px);
    padding: 7px 10px;
    border-radius: 14px;
    border: 1px solid rgba(23, 23, 23, 0.12);
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(14px);
    box-shadow: 0 12px 36px rgba(0, 0, 0, 0.14);
    font-size: 12px;
    color: #171717;
  }
  html.dark .dev-dock {
    background: rgba(23, 23, 23, 0.92);
    border-color: rgba(255, 255, 255, 0.12);
    color: #f5f5f5;
  }
  .dev-dock[hidden], .dev-fab[hidden] { display: none !important; }
  .dev-dock-btn, .dev-dock-link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 10px;
    border-radius: 9px;
    border: 1px solid transparent;
    background: transparent;
    color: inherit;
    font: inherit;
    font-weight: 500;
    cursor: pointer;
    text-decoration: none;
    white-space: nowrap;
    transition: background .15s, border-color .15s;
  }
  .dev-dock-btn:hover, .dev-dock-link:hover {
    background: rgba(115, 115, 115, 0.12);
  }
  .dev-dock-btn.primary {
    background: #171717;
    color: #fff;
  }
  html.dark .dev-dock-btn.primary {
    background: #f5f5f5;
    color: #171717;
  }
  .dev-dock-btn.active {
    background: rgba(22, 163, 74, 0.14);
    color: #15803d;
    border-color: rgba(22, 163, 74, 0.25);
  }
  html.dark .dev-dock-btn.active {
    color: #4ade80;
  }
  .dev-dock-sep {
    width: 1px;
    height: 18px;
    background: rgba(115, 115, 115, 0.25);
    margin: 0 2px;
  }
  .dev-save-status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 8px;
    border-radius: 999px;
    font-size: 11px;
    color: #737373;
    white-space: nowrap;
  }
  .dev-save-status .dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: #16a34a;
  }
  .dev-save-status.saving .dot { background: #d97706; }
  .dev-save-status.error { color: #dc2626; cursor: pointer; }
  .dev-save-status.error .dot { background: #dc2626; }
  html.dark .dev-save-status { color: #a3a3a3; }
  html.dark .dev-save-status.error { color: #f87171; }

  /* Card edit overlays (compact 4-col horizontal tile layout) */
  body.dev-edit-mode [data-tool-card] {
    position: relative;
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    cursor: grab;
    user-select: none;
    padding-bottom: 9px;
  }
  .dev-card-row {
    position: relative;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-width: 0;
  }
  body.dev-edit-mode [data-tool-card]:active {
    cursor: grabbing;
  }
  body.dev-edit-mode [data-tool-card]:hover {
    border-color: #737373;
  }
  body.dev-edit-mode [data-tool-card].dev-item-hidden {
    opacity: 0.56;
    border-style: dashed !important;
  }
  body.dev-edit-mode [data-tool-card].dev-sortable-ghost {
    opacity: 0.3;
    border-style: dashed !important;
    border-color: #171717 !important;
  }
  html.dark body.dev-edit-mode [data-tool-card].dev-sortable-ghost {
    border-color: #f5f5f5 !important;
  }
  .dev-card-bar {
    position: relative;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    width: 100%;
    padding-top: 6px;
    border-top: 1px dashed rgba(115, 115, 115, 0.22);
  }
  .dev-card-drag-hint {
    font-size: 11px;
    color: #a3a3a3;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .dev-card-actions {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .dev-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 2px;
    height: 22px;
    padding: 0 6px;
    border-radius: 6px;
    border: 1px solid transparent;
    background: transparent;
    color: #525252;
    cursor: pointer;
    font-size: 11px;
    text-decoration: none;
    transition: background .15s, color .15s, border-color .15s;
  }
  .dev-icon-btn:hover {
    background: rgba(115, 115, 115, 0.14);
    border-color: rgba(115, 115, 115, 0.22);
    color: #171717;
  }
  html.dark .dev-icon-btn { color: #a3a3a3; }
  html.dark .dev-icon-btn:hover { color: #fff; }
  .dev-hidden-badge {
    font-size: 10px;
    padding: 1px 5px;
    border-radius: 999px;
    background: rgba(220, 38, 38, 0.12);
    color: #dc2626;
    font-weight: 500;
  }
  html.dark .dev-hidden-badge {
    color: #f87171;
  }
  .dev-locale-badge {
    font-size: 10px;
    padding: 1px 5px;
    border-radius: 999px;
    background: rgba(2, 132, 199, 0.12);
    color: #0369a1;
    font-weight: 500;
  }
  html.dark .dev-locale-badge {
    color: #38bdf8;
  }

  /* Add tool tile in each category */
  .dev-add-card {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 92px;
    border-radius: 12px;
    border: 1.5px dashed #d4d4d4;
    background: transparent;
    color: #737373;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: all .15s;
  }
  .dev-add-card:hover {
    border-color: #737373;
    color: #171717;
    background: rgba(115, 115, 115, 0.05);
  }
  html.dark .dev-add-card {
    border-color: #404040;
    color: #a3a3a3;
  }
  html.dark .dev-add-card:hover {
    border-color: #737373;
    color: #f5f5f5;
  }

  /* Category edit controls */
  body.dev-edit-mode [data-category-section].dev-cat-hidden {
    opacity: 0.62;
  }
  body.dev-edit-mode [data-category-link] {
    cursor: grab;
  }
  body.dev-edit-mode [data-category-link].dev-cat-hidden {
    opacity: 0.55;
    border-style: dashed !important;
  }
  .dev-cat-actions {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-left: 8px;
  }
  .dev-cat-btn {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 2px 7px;
    border-radius: 6px;
    border: 1px solid #e5e5e5;
    background: #fff;
    color: #525252;
    font-size: 11px;
    cursor: pointer;
  }
  .dev-cat-btn:hover {
    border-color: #a3a3a3;
    color: #171717;
  }
  html.dark .dev-cat-btn {
    background: #171717;
    border-color: #262626;
    color: #a3a3a3;
  }
  html.dark .dev-cat-btn:hover {
    border-color: #525252;
    color: #f5f5f5;
  }

  /* Right Drawer & Modal */
  .dev-backdrop {
    position: fixed;
    inset: 0;
    z-index: 80;
    background: rgba(10, 10, 10, 0.42);
    backdrop-filter: blur(2px);
    display: flex;
    justify-content: flex-end;
  }
  .dev-backdrop[hidden] { display: none !important; }
  .dev-backdrop.centered {
    justify-content: center;
    align-items: center;
    padding: 16px;
  }
  .dev-drawer {
    width: min(460px, 100vw);
    height: 100vh;
    background: #ffffff;
    color: #171717;
    border-left: 1px solid #e5e5e5;
    box-shadow: -12px 0 40px rgba(0, 0, 0, 0.16);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  html.dark .dev-drawer {
    background: #171717;
    color: #f5f5f5;
    border-left-color: #262626;
  }
  .dev-modal {
    width: min(460px, 100%);
    background: #ffffff;
    color: #171717;
    border: 1px solid #e5e5e5;
    border-radius: 16px;
    box-shadow: 0 20px 56px rgba(0, 0, 0, 0.22);
    overflow: hidden;
  }
  html.dark .dev-modal {
    background: #171717;
    color: #f5f5f5;
    border-color: #262626;
  }
  .dev-panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 14px 18px;
    border-bottom: 1px solid #e5e5e5;
  }
  html.dark .dev-panel-head { border-bottom-color: #262626; }
  .dev-panel-head h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
  }
  .dev-panel-body {
    flex: 1;
    overflow-y: auto;
    padding: 18px;
  }
  .dev-panel-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 12px 18px;
    border-top: 1px solid #e5e5e5;
    background: #fafafa;
  }
  html.dark .dev-panel-foot {
    border-top-color: #262626;
    background: #111111;
  }
  .dev-field {
    display: flex;
    flex-direction: column;
    gap: 5px;
    margin-bottom: 14px;
  }
  .dev-field-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .dev-field label {
    font-size: 12px;
    font-weight: 500;
    color: #737373;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  html.dark .dev-field label { color: #a3a3a3; }
  .dev-input, .dev-select, .dev-textarea {
    width: 100%;
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid #e5e5e5;
    background: #fafafa;
    color: #171717;
    font: inherit;
    font-size: 13px;
  }
  html.dark .dev-input, html.dark .dev-select, html.dark .dev-textarea {
    border-color: #262626;
    background: #0a0a0a;
    color: #f5f5f5;
  }
  .dev-input:focus, .dev-select:focus, .dev-textarea:focus {
    outline: none;
    border-color: #737373;
  }
  .dev-input[readonly] {
    opacity: 0.65;
    cursor: not-allowed;
  }
  .dev-textarea { resize: vertical; min-height: 76px; }
  .dev-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 7px 12px;
    border-radius: 8px;
    border: 1px solid #e5e5e5;
    background: #ffffff;
    color: #171717;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
  }
  .dev-btn:hover { border-color: #a3a3a3; }
  .dev-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  html.dark .dev-btn {
    border-color: #333333;
    background: #262626;
    color: #f5f5f5;
  }
  .dev-btn.primary {
    background: #171717;
    color: #ffffff;
    border-color: #171717;
  }
  html.dark .dev-btn.primary {
    background: #f5f5f5;
    color: #171717;
    border-color: #f5f5f5;
  }
  .dev-btn.danger {
    color: #dc2626;
    border-color: rgba(220, 38, 38, 0.3);
    background: transparent;
  }
  .dev-btn.danger:hover { background: rgba(220, 38, 38, 0.08); }
  html.dark .dev-btn.danger { color: #f87171; }

  .dev-tag-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .dev-tag-chip {
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid #e5e5e5;
    background: #fafafa;
    color: #525252;
    font-size: 12px;
    cursor: pointer;
    transition: all .12s;
  }
  html.dark .dev-tag-chip {
    border-color: #262626;
    background: #0a0a0a;
    color: #a3a3a3;
  }
  .dev-tag-chip.selected {
    background: #171717;
    color: #ffffff;
    border-color: #171717;
  }
  html.dark .dev-tag-chip.selected {
    background: #f5f5f5;
    color: #171717;
    border-color: #f5f5f5;
  }

  .dev-icon-box {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px;
    border-radius: 10px;
    border: 1px solid #e5e5e5;
    background: #fafafa;
  }
  html.dark .dev-icon-box {
    border-color: #262626;
    background: #0a0a0a;
  }
  .dev-icon-preview {
    width: 48px;
    height: 48px;
    border-radius: 10px;
    border: 1px solid #e5e5e5;
    background: #ffffff;
    object-fit: contain;
    padding: 4px;
    flex-shrink: 0;
  }
  html.dark .dev-icon-preview {
    border-color: #262626;
    background: #171717;
  }
  .dev-icon-picker {
    margin-top: 8px;
    padding: 10px;
    border-radius: 10px;
    border: 1px solid #e5e5e5;
    background: #fafafa;
  }
  html.dark .dev-icon-picker {
    border-color: #262626;
    background: #0a0a0a;
  }
  .dev-icon-picker[hidden] { display: none !important; }
  .dev-icon-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(66px, 1fr));
    gap: 6px;
    max-height: 180px;
    overflow-y: auto;
    margin-top: 8px;
  }
  .dev-icon-opt {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 6px 4px;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    cursor: pointer;
    color: inherit;
    font-size: 10px;
  }
  .dev-icon-opt:hover, .dev-icon-opt.active {
    border-color: #737373;
    background: rgba(115, 115, 115, 0.1);
  }
  .dev-icon-opt img {
    width: 28px;
    height: 28px;
    object-fit: contain;
  }
  .dev-icon-opt span {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dev-err-box {
    margin-bottom: 12px;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 12px;
    color: #dc2626;
    background: rgba(220, 38, 38, 0.08);
    border: 1px solid rgba(220, 38, 38, 0.25);
  }
  .dev-err-box[hidden] { display: none !important; }
  html.dark .dev-err-box { color: #f87171; }
  .dev-desc-count { font-size: 11px; color: #737373; }
  .dev-desc-count.good { color: #16a34a; }
  .dev-desc-count.warn { color: #d97706; }
`;

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugifyKebab(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function slugifySnake(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function deriveIconBaseName(url: string, fallbackId: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    const main = host.split('.')[0];
    if (main && /^[a-z0-9-]+$/i.test(main)) return main.toLowerCase();
  } catch {
    // ignore invalid url
  }
  return slugifyKebab(fallbackId) || `icon-${Date.now()}`;
}

export function initDevEditor(): void {
  if ((window as unknown as { __LLMINDEX_DEV_EDITOR__?: boolean }).__LLMINDEX_DEV_EDITOR__) return;
  (window as unknown as { __LLMINDEX_DEV_EDITOR__: boolean }).__LLMINDEX_DEV_EDITOR__ = true;

  const sectionsEl = document.getElementById('catalog-sections');
  const navListEl = document.getElementById('category-nav-list');
  if (!sectionsEl || !navListEl) return;
  const sectionsContainer: HTMLElement = sectionsEl;
  const navList: HTMLElement = navListEl;
  const currentLocale: Locale = document.documentElement.dataset.locale === 'en' ? 'en' : 'zh';
  const isEnPage = currentLocale === 'en';

  // Inject styles
  const styleEl = document.createElement('style');
  styleEl.id = 'dev-editor-styles';
  styleEl.textContent = EDITOR_STYLES;
  document.head.appendChild(styleEl);

  // State
  let editMode = sessionStorage.getItem(EDIT_MODE_KEY) === 'true';
  let showHidden = sessionStorage.getItem(SHOW_HIDDEN_KEY) === 'true';
  let catalogHash = '';
  let site: SiteConfig | null = null;
  let tags: string[] = [];
  let categories: Category[] = [];
  let items: Item[] = [];
  let icons: string[] = [];
  let iconBust = Date.now();
  let gridSortables: Sortable[] = [];
  let navSortable: Sortable | null = null;
  let saveQueue = Promise.resolve();

  // Build floating controls
  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'dev-fab';
  fab.title = '进入可视化编辑模式（Shift + E）';
  fab.innerHTML = '<span>✎</span><span>编辑目录</span>';
  document.body.appendChild(fab);

  const dock = document.createElement('div');
  dock.className = 'dev-dock';
  dock.hidden = true;
  dock.innerHTML = `
    <button type="button" class="dev-dock-btn primary" data-act="exit">完成编辑</button>
    <button type="button" class="dev-dock-btn" data-act="toggle-hidden">显示隐藏项</button>
    <button type="button" class="dev-dock-btn" data-act="add-item">+ 工具</button>
    <button type="button" class="dev-dock-btn" data-act="add-cat">+ 分类</button>
    <span class="dev-dock-sep"></span>
    <a class="dev-dock-link" href="/__admin/tags">标签管理 ↗</a>
    <a class="dev-dock-link" href="/__admin/site">站点设置 ↗</a>
    <span class="dev-dock-sep"></span>
    <span class="dev-save-status" id="dev-dock-status">
      <span class="dot"></span>
      <span id="dev-dock-status-text">已自动保存</span>
    </span>
  `;
  document.body.appendChild(dock);

  const dockStatus = dock.querySelector('#dev-dock-status') as HTMLElement;
  const dockStatusText = dock.querySelector('#dev-dock-status-text') as HTMLElement;
  const toggleHiddenBtn = dock.querySelector('[data-act="toggle-hidden"]') as HTMLButtonElement;

  function setDockStatus(state: 'ok' | 'saving' | 'error', text: string) {
    dockStatus.classList.remove('saving', 'error');
    if (state === 'saving') dockStatus.classList.add('saving');
    if (state === 'error') dockStatus.classList.add('error');
    dockStatusText.textContent = text;
  }

  // Right Drawer for Item editing / creating
  const itemBackdrop = document.createElement('div');
  itemBackdrop.className = 'dev-backdrop';
  itemBackdrop.hidden = true;
  itemBackdrop.innerHTML = `
    <div class="dev-drawer" role="dialog" aria-modal="true" aria-label="工具详情">
      <div class="dev-panel-head">
        <div style="display:flex;align-items:center;gap:10px;min-width:0">
          <h3 id="dev-item-title">编辑工具</h3>
          <span class="dev-save-status" id="dev-item-status">
            <span class="dot"></span>
            <span id="dev-item-status-text">自动保存</span>
          </span>
        </div>
        <button type="button" class="dev-icon-btn" id="dev-item-close" aria-label="关闭">✕</button>
      </div>
      <div class="dev-panel-body">
        <div id="dev-item-err" class="dev-err-box" hidden></div>
        <div class="dev-field-row">
          <div class="dev-field">
            <label for="di-name">工具名称（中文 / 默认）*</label>
            <input id="di-name" class="dev-input" type="text" placeholder="如 ChatGPT / 千问" />
          </div>
          <div class="dev-field">
            <label for="di-name-en">英文名称（可选）</label>
            <input id="di-name-en" class="dev-input" type="text" placeholder="如 Qwen（默认同名可留空）" />
          </div>
        </div>
        <div class="dev-field-row">
          <div class="dev-field">
            <label for="di-company">厂商（中文 / 默认）</label>
            <input id="di-company" class="dev-input" type="text" placeholder="如 OpenAI / 阿里巴巴" />
          </div>
          <div class="dev-field">
            <label for="di-company-en">英文厂商（可选）</label>
            <input id="di-company-en" class="dev-input" type="text" placeholder="如 Alibaba（默认同名可留空）" />
          </div>
        </div>
        <div class="dev-field-row">
          <div class="dev-field">
            <label for="di-id">工具 ID（kebab-case）</label>
            <input id="di-id" class="dev-input" type="text" placeholder="openai-chatgpt" />
          </div>
          <div class="dev-field">
            <label for="di-category">所属分类 *</label>
            <select id="di-category" class="dev-select"></select>
          </div>
        </div>
        <div class="dev-field">
          <label for="di-url">官网链接 *</label>
          <input id="di-url" class="dev-input" type="url" placeholder="https://example.com/" />
        </div>
        <div class="dev-field">
          <label for="di-url-en">官网链接（英文，可选）</label>
          <input id="di-url-en" class="dev-input" type="url" placeholder="留空则沿用上方链接，如 https://example.com/" />
        </div>
        <div class="dev-field">
          <label for="di-desc">
            <span>中文简介（悬停提示与搜索）</span>
            <span id="di-desc-count" class="dev-desc-count">0 字（建议 25~45 字）</span>
          </label>
          <textarea id="di-desc" class="dev-textarea" placeholder="25~45 字客观介绍核心功能与适用场景…"></textarea>
        </div>
        <div class="dev-field">
          <label for="di-desc-en">英文简介（英文页悬停提示与搜索，可选）</label>
          <textarea id="di-desc-en" class="dev-textarea" placeholder="One concise English sentence describing the tool…"></textarea>
        </div>
        <div class="dev-field">
          <label>图标（96×96 WebP，支持抓图 / 上传 / 粘贴图片 / 复用已有）</label>
          <div class="dev-icon-box" id="di-icon-dropzone">
            <img id="di-icon-preview" class="dev-icon-preview" src="" alt="" />
            <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px">
              <input id="di-icon" class="dev-input" type="text" placeholder="example.webp" />
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="dev-btn" id="di-icon-fetch">从 URL 抓图</button>
                <button type="button" class="dev-btn" id="di-icon-upload-btn">上传图片</button>
                <button type="button" class="dev-btn" id="di-icon-pick-btn">图标库</button>
                <input id="di-icon-file" type="file" accept="image/*" hidden />
              </div>
            </div>
          </div>
          <div id="di-icon-picker" class="dev-icon-picker" hidden>
            <input id="di-icon-search" class="dev-input" type="search" placeholder="搜索已有图标文件名…" />
            <div id="di-icon-grid" class="dev-icon-grid"></div>
          </div>
        </div>
        <div class="dev-field">
          <label>功能标签（点击切换）</label>
          <div id="di-tags" class="dev-tag-grid"></div>
        </div>
        <div class="dev-field-row">
          <div class="dev-field">
            <label for="di-status">展示状态</label>
            <select id="di-status" class="dev-select">
              <option value="active">active（前台展示）</option>
              <option value="hidden">hidden（隐藏不展示）</option>
            </select>
          </div>
          <div class="dev-field">
            <label for="di-locales">可见语言页</label>
            <select id="di-locales" class="dev-select">
              <option value="">中英文页均展示（默认）</option>
              <option value="zh">仅中文页（/）</option>
              <option value="en">仅英文页（/en/）</option>
            </select>
          </div>
        </div>
      </div>
      <div class="dev-panel-foot">
        <button type="button" class="dev-btn danger" id="di-delete">删除此工具</button>
        <div style="display:flex;gap:8px;margin-left:auto">
          <button type="button" class="dev-btn primary" id="di-create" hidden>创建工具</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(itemBackdrop);

  // Modal for Category editing / creating
  const catBackdrop = document.createElement('div');
  catBackdrop.className = 'dev-backdrop centered';
  catBackdrop.hidden = true;
  catBackdrop.innerHTML = `
    <div class="dev-modal" role="dialog" aria-modal="true" aria-label="分类详情">
      <div class="dev-panel-head">
        <div style="display:flex;align-items:center;gap:10px">
          <h3 id="dev-cat-title">编辑分类</h3>
          <span class="dev-save-status" id="dev-cat-status">
            <span class="dot"></span>
            <span id="dev-cat-status-text">自动保存</span>
          </span>
        </div>
        <button type="button" class="dev-icon-btn" id="dev-cat-close" aria-label="关闭">✕</button>
      </div>
      <div class="dev-panel-body">
        <div id="dev-cat-err" class="dev-err-box" hidden></div>
        <div class="dev-field-row">
          <div class="dev-field">
            <label for="dc-name">分类名称（中文）*</label>
            <input id="dc-name" class="dev-input" type="text" placeholder="如 AI效率工具" />
          </div>
          <div class="dev-field">
            <label for="dc-name-en">英文名称（可选）</label>
            <input id="dc-name-en" class="dev-input" type="text" placeholder="如 Productivity & Agents" />
          </div>
        </div>
        <div class="dev-field">
          <label for="dc-id">分类 ID（snake_case）</label>
          <input id="dc-id" class="dev-input" type="text" placeholder="efficiency_suite" />
        </div>
        <div class="dev-field">
          <label for="dc-desc">分类简介（中文）*</label>
          <textarea id="dc-desc" class="dev-textarea" placeholder="一句话说明该分类覆盖的工具类型…"></textarea>
        </div>
        <div class="dev-field">
          <label for="dc-desc-en">英文简介（可选）</label>
          <textarea id="dc-desc-en" class="dev-textarea" placeholder="Short English description…"></textarea>
        </div>
        <div class="dev-field">
          <label for="dc-status">展示状态</label>
          <select id="dc-status" class="dev-select">
            <option value="active">active（前台展示）</option>
            <option value="hidden">hidden（隐藏不展示）</option>
          </select>
        </div>
      </div>
      <div class="dev-panel-foot">
        <span style="font-size:12px;color:#737373" id="dc-hint">修改后自动保存</span>
        <button type="button" class="dev-btn primary" id="dc-create" hidden>创建分类</button>
      </div>
    </div>
  `;
  document.body.appendChild(catBackdrop);

  // API helpers
  async function fetchCatalog(): Promise<boolean> {
    setDockStatus('saving', '同步中…');
    try {
      const res = await fetch('/__admin/api/catalog', { cache: 'no-store' });
      const data = (await res.json()) as CatalogPayload;
      if (!res.ok || !data.ok) {
        setDockStatus('error', data.message || '加载失败');
        return false;
      }
      catalogHash = data.hash;
      site = data.site;
      tags = data.tags;
      categories = data.categories;
      items = data.items;
      icons = data.icons;
      setDockStatus('ok', '已自动保存');
      return true;
    } catch (err) {
      setDockStatus('error', err instanceof Error ? err.message : '网络错误');
      return false;
    }
  }

  function persistItems(
    nextItems: Item[],
    onStatus?: (state: 'ok' | 'saving' | 'error', msg: string) => void,
  ): Promise<boolean> {
    const task = saveQueue.then(async () => {
      setDockStatus('saving', '保存中…');
      onStatus?.('saving', '保存中…');
      try {
        const res = await fetch('/__admin/api/items', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-catalog-hash': catalogHash,
          },
          body: JSON.stringify({ items: nextItems }),
        });
        const data = (await res.json()) as { ok: boolean; hash?: string; items?: Item[]; message?: string };
        if (res.status === 409) {
          const msg = '文件已被外部修改，点此刷新';
          setDockStatus('error', msg);
          onStatus?.('error', data.message || msg);
          return false;
        }
        if (!res.ok || !data.ok) {
          const msg = data.message || '保存失败';
          setDockStatus('error', msg);
          onStatus?.('error', msg);
          return false;
        }
        catalogHash = data.hash || catalogHash;
        if (data.items) items = data.items;
        setDockStatus('ok', '已自动保存');
        onStatus?.('ok', '已自动保存');
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : '网络错误';
        setDockStatus('error', msg);
        onStatus?.('error', msg);
        return false;
      }
    });
    saveQueue = task.then(() => undefined);
    return task;
  }

  function persistCategories(
    nextCategories: Category[],
    onStatus?: (state: 'ok' | 'saving' | 'error', msg: string) => void,
  ): Promise<boolean> {
    const task = saveQueue.then(async () => {
      setDockStatus('saving', '保存中…');
      onStatus?.('saving', '保存中…');
      try {
        const res = await fetch('/__admin/api/categories', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-catalog-hash': catalogHash,
          },
          body: JSON.stringify({ categories: nextCategories }),
        });
        const data = (await res.json()) as { ok: boolean; hash?: string; categories?: Category[]; message?: string };
        if (res.status === 409) {
          const msg = '文件已被外部修改，点此刷新';
          setDockStatus('error', msg);
          onStatus?.('error', data.message || msg);
          return false;
        }
        if (!res.ok || !data.ok) {
          const msg = data.message || '保存失败';
          setDockStatus('error', msg);
          onStatus?.('error', msg);
          return false;
        }
        catalogHash = data.hash || catalogHash;
        if (data.categories) categories = data.categories;
        setDockStatus('ok', '已自动保存');
        onStatus?.('ok', '已自动保存');
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : '网络错误';
        setDockStatus('error', msg);
        onStatus?.('error', msg);
        return false;
      }
    });
    saveQueue = task.then(() => undefined);
    return task;
  }

  // Rendering helpers for live DOM sync in Edit Mode
  function iconUrlFor(filename: string): string {
    return `/__admin/api/icons/${encodeURIComponent(filename)}?v=${iconBust}`;
  }

  function buildOutboundUrl(rawUrl: string): string {
    if (!site?.utm?.enabled || !site.utm.source) return rawUrl;
    try {
      const u = new URL(rawUrl);
      u.searchParams.set('utm_source', site.utm.source);
      return u.toString();
    } catch {
      return rawUrl;
    }
  }

  const COMPANY_LOGO_MAP: Record<string, string> = {
    anthropic: 'anthropic.webp',
    openai: 'openai.webp',
    google: 'google.webp',
    meta: 'meta.webp',
    阿里巴巴: 'aliyun.webp',
    alibaba: 'aliyun.webp',
    阿里云: 'aliyun.webp',
    'alibaba cloud': 'aliyun.webp',
    百度: 'baidu.webp',
    baidu: 'baidu.webp',
    百度智能云: 'baidu.webp',
    'baidu cloud': 'baidu.webp',
    腾讯: 'tencent.webp',
    tencent: 'tencent.webp',
    字节跳动: 'volcengine.webp',
    bytedance: 'volcengine.webp',
    智谱华章: 'zhipu.webp',
    '智谱 ai': 'zhipu.webp',
    'zhipu ai': 'zhipu.webp',
    月之暗面: 'moonshot.webp',
    'moonshot ai': 'moonshot.webp',
    稀宇科技: 'minimaxi.webp',
    minimax: 'minimaxi.webp',
    x: 'xai.webp',
    xai: 'xai.webp',
    'github, inc.': 'github.webp',
    github: 'github.webp',
    microsoft: 'azure.webp',
    amazon: 'aws.webp',
    nvidia: 'nvidia.webp',
    科大讯飞: 'iflytek.webp',
    iflytek: 'iflytek.webp',
    阶跃星辰: 'stepfun.webp',
    stepfun: 'stepfun.webp',
    百川智能: 'baichuan.webp',
    'baichuan ai': 'baichuan.webp',
    零一万物: '01ai.webp',
    '01.ai': '01ai.webp',
    'mistral ai': 'mistral.webp',
  };

  function watermarkIconFor(item: Item): string {
    const iconSet = new Set(icons);
    for (const c of [item.company, item.companyEn]) {
      if (!c) continue;
      const mapped = COMPANY_LOGO_MAP[c.trim().toLowerCase()];
      if (mapped && iconSet.has(mapped)) return mapped;
    }
    return item.icon;
  }

  function createCardElement(item: Item): HTMLAnchorElement {
    const displayName = isEnPage && item.nameEn ? item.nameEn : item.name;
    const displayCompany = isEnPage && item.companyEn ? item.companyEn : item.company;
    const displayDesc = isEnPage && item.descriptionEn ? item.descriptionEn : item.description;
    const displayUrl = isEnPage && item.urlEn ? item.urlEn : item.url;
    const searchIndex = [
      item.name,
      item.nameEn,
      item.company,
      item.companyEn,
      item.description,
      item.descriptionEn,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const a = document.createElement('a');
    a.href = buildOutboundUrl(displayUrl);
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('data-tool-card', '');
    a.dataset.id = item.id;
    a.dataset.category = item.categoryId;
    a.dataset.search = searchIndex;
    a.dataset.tooltip = displayDesc || '';
    a.className =
      'tool-card group relative flex overflow-hidden rounded-xl border border-neutral-200/85 bg-white px-3.5 pt-3 transition-all duration-200 hover:border-neutral-300 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-800/85 dark:bg-neutral-900/75 dark:hover:border-neutral-700 dark:hover:bg-neutral-900 dark:focus-visible:outline-neutral-100';
    const visibleInCurrentLocale = isItemVisibleInLocale(item.locales, currentLocale);
    const localeBadge =
      item.locales?.length === 1
        ? `<span class="dev-locale-badge">${item.locales[0] === 'zh' ? '仅中文' : '仅英文'}</span>`
        : '';

    if (item.status === 'hidden' || !visibleInCurrentLocale) {
      a.classList.add('dev-item-hidden');
    }

    const initial = Array.from(displayName.trim())[0]?.toUpperCase() || 'A';
    const wmIcon = watermarkIconFor(item);

    a.innerHTML = `
      <img src="${iconUrlFor(wmIcon)}" alt="" width="72" height="72" loading="lazy" decoding="async" aria-hidden="true" class="tool-watermark pointer-events-none absolute -bottom-2.5 -right-2 h-[68px] w-[68px] -rotate-12 select-none object-contain opacity-[0.08] transition-all duration-300 dark:opacity-[0.1]" />
      <div class="dev-card-row">
        <div class="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-neutral-100 bg-neutral-50/95 dark:border-neutral-800 dark:bg-neutral-800/80">
          <img src="${iconUrlFor(item.icon)}" alt="" width="40" height="40" loading="lazy" decoding="async" class="tool-icon-img h-7 w-7 object-contain" />
          <span aria-hidden="true" class="tool-icon-fallback hidden h-full w-full items-center justify-center text-sm font-semibold text-neutral-600 dark:text-neutral-300">${escapeHtml(initial)}</span>
        </div>
        <div class="min-w-0 flex-1">
          <h3 class="truncate text-[13.5px] font-semibold leading-snug text-neutral-900 group-hover:text-neutral-700 dark:text-neutral-100 dark:group-hover:text-white">${escapeHtml(displayName)}</h3>
          <p class="mt-0.5 truncate text-[11.5px] leading-snug text-neutral-500 dark:text-neutral-400">${escapeHtml(displayDesc || displayCompany)}</p>
        </div>
      </div>
      <div class="dev-card-bar">
        <span class="dev-card-drag-hint">
          <span>⋮⋮</span>
          ${item.status === 'hidden' ? '<span class="dev-hidden-badge">已隐藏</span>' : ''}
          ${localeBadge}
        </span>
        <div class="dev-card-actions">
          <button type="button" class="dev-icon-btn" data-card-act="edit" title="编辑详情">✎ 编辑</button>
          <button type="button" class="dev-icon-btn" data-card-act="toggle-status" title="${item.status === 'active' ? '点击隐藏' : '点击恢复展示'}">${item.status === 'active' ? '隐藏' : '显示'}</button>
          <a class="dev-icon-btn" data-card-act="open" href="${escapeHtml(displayUrl)}" target="_blank" rel="noopener" title="打开原链接">↗</a>
        </div>
      </div>
    `;

    return a;
  }

  function destroySortables() {
    for (const s of gridSortables) s.destroy();
    gridSortables = [];
    if (navSortable) {
      navSortable.destroy();
      navSortable = null;
    }
  }

  function updateHiddenCounter() {
    const hiddenItemsCount = items.filter(
      (i) => i.status === 'hidden' || !isItemVisibleInLocale(i.locales, currentLocale),
    ).length;
    const hiddenCatsCount = categories.filter((c) => c.status === 'hidden').length;
    const totalHidden = hiddenItemsCount + hiddenCatsCount;
    toggleHiddenBtn.textContent = showHidden
      ? `收起隐藏项 (${totalHidden})`
      : `显示隐藏项 (${totalHidden})`;
    toggleHiddenBtn.classList.toggle('active', showHidden);
  }

  function renderCatalogForEditMode() {
    if (!editMode) return;
    destroySortables();
    updateHiddenCounter();

    const visibleCats = showHidden ? categories : categories.filter((c) => c.status === 'active');
    const itemsByCat = new Map<string, Item[]>();
    for (const item of items) {
      if (!showHidden && (item.status !== 'active' || !isItemVisibleInLocale(item.locales, currentLocale))) {
        continue;
      }
      const list = itemsByCat.get(item.categoryId);
      if (list) list.push(item);
      else itemsByCat.set(item.categoryId, [item]);
    }

    // Re-render category nav pills
    navList.innerHTML = '';
    for (const cat of visibleCats) {
      const catItems = itemsByCat.get(cat.id) ?? [];
      const catLabel = isEnPage && cat.nameEn ? cat.nameEn : cat.name;
      const pill = document.createElement('a');
      pill.href = `#${cat.id}`;
      pill.dataset.categoryLink = cat.id;
      pill.className =
        'category-pill inline-flex shrink-0 items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700 transition-colors hover:border-neutral-400 hover:text-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-600 dark:hover:text-white';
      if (cat.status === 'hidden') pill.classList.add('dev-cat-hidden');
      pill.innerHTML = `<span>⋮⋮ ${escapeHtml(catLabel)}</span><span class="text-[11px] opacity-60">${catItems.length}</span>`;
      navList.appendChild(pill);
    }

    // Re-render category sections
    sectionsContainer.innerHTML = '';
    visibleCats.forEach((cat, idx) => {
      const catItems = itemsByCat.get(cat.id) ?? [];
      const catLabel = isEnPage && cat.nameEn ? cat.nameEn : cat.name;
      const sec = document.createElement('section');
      sec.id = cat.id;
      sec.dataset.categorySection = cat.id;
      sec.setAttribute('aria-labelledby', `heading-${cat.id}`);
      sec.className = 'scroll-mt-32';
      if (cat.status === 'hidden') sec.classList.add('dev-cat-hidden');

      const header = document.createElement('div');
      header.className = 'mb-3.5 flex flex-wrap items-center gap-2';
      header.innerHTML = `
        <h2 id="heading-${escapeHtml(cat.id)}" class="text-base font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">${escapeHtml(catLabel)}</h2>
        <span data-category-count="${escapeHtml(cat.id)}" class="text-xs font-medium text-neutral-400 dark:text-neutral-500">${catItems.length}</span>
        ${cat.status === 'hidden' ? '<span class="rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] font-medium text-red-600 dark:text-red-400">已隐藏分类</span>' : ''}
        <span class="dev-cat-actions">
          <button type="button" class="dev-cat-btn" data-cat-act="up" data-cat-id="${escapeHtml(cat.id)}" ${idx === 0 ? 'disabled' : ''} title="上移分类">↑</button>
          <button type="button" class="dev-cat-btn" data-cat-act="down" data-cat-id="${escapeHtml(cat.id)}" ${idx === visibleCats.length - 1 ? 'disabled' : ''} title="下移分类">↓</button>
          <button type="button" class="dev-cat-btn" data-cat-act="edit" data-cat-id="${escapeHtml(cat.id)}">✎ 编辑分类</button>
          <button type="button" class="dev-cat-btn" data-cat-act="toggle" data-cat-id="${escapeHtml(cat.id)}">${cat.status === 'active' ? '隐藏' : '显示'}</button>
        </span>
      `;

      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4';
      grid.dataset.categoryGrid = cat.id;

      for (const item of catItems) {
        grid.appendChild(createCardElement(item));
      }

      const addCard = document.createElement('button');
      addCard.type = 'button';
      addCard.className = 'dev-add-card';
      addCard.dataset.addToCat = cat.id;
      addCard.innerHTML = '<span>+ 添加工具到此分类</span>';
      grid.appendChild(addCard);

      sec.append(header, grid);
      sectionsContainer.appendChild(sec);

      // Attach SortableJS to each category grid
      const sortable = Sortable.create(grid, {
        group: 'llmindex-tools',
        animation: 160,
        draggable: '[data-tool-card]',
        filter: '.dev-card-actions, .dev-add-card',
        preventOnFilter: false,
        ghostClass: 'dev-sortable-ghost',
        onEnd: () => {
          syncItemsOrderFromDom();
        },
      });
      gridSortables.push(sortable);
    });

    // Attach SortableJS to category nav pills for category reordering
    navSortable = Sortable.create(navList, {
      animation: 150,
      draggable: '[data-category-link]',
      onEnd: () => {
        const visibleOrder = Array.from(navList.querySelectorAll<HTMLElement>('[data-category-link]'))
          .map((el) => el.dataset.categoryLink || '')
          .filter(Boolean);
        reorderCategoriesByVisibleIds(visibleOrder);
      },
    });

    // Update top search placeholder count
    const activeCatIds = new Set(categories.filter((c) => c.status === 'active').map((c) => c.id));
    const frontActiveCount = items.filter(
      (i) => i.status === 'active' && activeCatIds.has(i.categoryId) && isItemVisibleInLocale(i.locales, currentLocale),
    ).length;
    const searchInputEl = document.getElementById('catalog-search') as HTMLInputElement | null;
    if (searchInputEl) {
      searchInputEl.placeholder = isEnPage
        ? `Search ${frontActiveCount} AI tools, companies, or descriptions…`
        : `搜索 ${frontActiveCount} 个 AI 工具、厂商或简介…`;
    }
    applyCurrentSearchHighlight();
  }

  function applyCurrentSearchHighlight() {
    const searchInput = document.getElementById('catalog-search') as HTMLInputElement | null;
    const query = (searchInput?.value || '').trim().toLowerCase();
    const cards = Array.from(sectionsContainer.querySelectorAll<HTMLElement>('[data-tool-card]'));
    for (const card of cards) {
      const hay = card.dataset.search || '';
      card.hidden = Boolean(query) && !hay.includes(query);
    }
  }

  function syncItemsOrderFromDom() {
    const itemById = new Map(items.map((i) => [i.id, i]));
    const placedIds = new Set<string>();
    const domByCat = new Map<string, Item[]>();

    const grids = Array.from(sectionsContainer.querySelectorAll<HTMLElement>('[data-category-grid]'));
    for (const grid of grids) {
      const catId = grid.dataset.categoryGrid || '';
      if (!catId) continue;
      // Ensure add-card always stays at the end of the grid
      const addCard = grid.querySelector('.dev-add-card');
      if (addCard && grid.lastElementChild !== addCard) {
        grid.appendChild(addCard);
      }
      const cardEls = Array.from(grid.querySelectorAll<HTMLElement>('[data-tool-card]'));
      const catList: Item[] = [];
      for (const el of cardEls) {
        const id = el.dataset.id || '';
        const original = itemById.get(id);
        if (!original) continue;
        placedIds.add(id);
        el.dataset.category = catId;
        const updated: Item =
          original.categoryId === catId
            ? original
            : { ...original, categoryId: catId, updatedAt: todayIso() };
        catList.push(updated);
      }
      domByCat.set(catId, catList);

      // Update count label immediately
      const countEl = sectionsContainer.querySelector(`[data-category-count="${catId}"]`);
      if (countEl) countEl.textContent = String(catList.length);
      const navPillCount = navList.querySelector(`[data-category-link="${catId}"] span:last-child`);
      if (navPillCount) navPillCount.textContent = String(catList.length);
    }

    // Reconstruct full items array while preserving hidden and other-locale items
    // in their original slots so sorting on one locale never drops or scrambles another.
    const nextItems: Item[] = [];
    const emittedIds = new Set<string>();
    for (const cat of categories) {
      const visibleInCat = domByCat.get(cat.id) ?? [];
      const originalInCat = items.filter((i) => i.categoryId === cat.id);
      let cursor = 0;

      for (const orig of originalInCat) {
        if (!placedIds.has(orig.id)) {
          if (!emittedIds.has(orig.id)) {
            emittedIds.add(orig.id);
            nextItems.push(orig);
          }
        } else if (cursor < visibleInCat.length) {
          const next = visibleInCat[cursor++];
          if (!emittedIds.has(next.id)) {
            emittedIds.add(next.id);
            nextItems.push(next);
          }
        }
      }

      while (cursor < visibleInCat.length) {
        const next = visibleInCat[cursor++];
        if (!emittedIds.has(next.id)) {
          emittedIds.add(next.id);
          nextItems.push(next);
        }
      }
    }
    // Safety fallback for any item whose category wasn't in categories
    for (const item of items) {
      if (!emittedIds.has(item.id)) {
        emittedIds.add(item.id);
        nextItems.push(item);
      }
    }

    items = nextItems;
    persistItems(nextItems);
  }

  function reorderCategoriesByVisibleIds(visibleIds: string[]) {
    const catById = new Map(categories.map((c) => [c.id, c]));
    const seen = new Set<string>();
    const nextCategories: Category[] = [];
    for (const id of visibleIds) {
      const c = catById.get(id);
      if (c) {
        nextCategories.push(c);
        seen.add(id);
      }
    }
    for (const c of categories) {
      if (!seen.has(c.id)) nextCategories.push(c);
    }
    categories = nextCategories;
    renderCatalogForEditMode();
    persistCategories(nextCategories);
  }

  function moveCategory(catId: string, delta: -1 | 1) {
    const visibleCats = showHidden ? categories : categories.filter((c) => c.status === 'active');
    const idx = visibleCats.findIndex((c) => c.id === catId);
    const targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= visibleCats.length) return;
    const ids = visibleCats.map((c) => c.id);
    [ids[idx], ids[targetIdx]] = [ids[targetIdx], ids[idx]];
    reorderCategoriesByVisibleIds(ids);
  }

  // ---- Item Drawer logic (Auto-save on edit, Create on new) ----
  const di = {
    title: itemBackdrop.querySelector('#dev-item-title') as HTMLElement,
    status: itemBackdrop.querySelector('#dev-item-status') as HTMLElement,
    statusText: itemBackdrop.querySelector('#dev-item-status-text') as HTMLElement,
    err: itemBackdrop.querySelector('#dev-item-err') as HTMLElement,
    close: itemBackdrop.querySelector('#dev-item-close') as HTMLButtonElement,
    name: itemBackdrop.querySelector('#di-name') as HTMLInputElement,
    nameEn: itemBackdrop.querySelector('#di-name-en') as HTMLInputElement,
    company: itemBackdrop.querySelector('#di-company') as HTMLInputElement,
    companyEn: itemBackdrop.querySelector('#di-company-en') as HTMLInputElement,
    id: itemBackdrop.querySelector('#di-id') as HTMLInputElement,
    category: itemBackdrop.querySelector('#di-category') as HTMLSelectElement,
    url: itemBackdrop.querySelector('#di-url') as HTMLInputElement,
    urlEn: itemBackdrop.querySelector('#di-url-en') as HTMLInputElement,
    desc: itemBackdrop.querySelector('#di-desc') as HTMLTextAreaElement,
    descEn: itemBackdrop.querySelector('#di-desc-en') as HTMLTextAreaElement,
    descCount: itemBackdrop.querySelector('#di-desc-count') as HTMLElement,
    icon: itemBackdrop.querySelector('#di-icon') as HTMLInputElement,
    iconPreview: itemBackdrop.querySelector('#di-icon-preview') as HTMLImageElement,
    iconDropzone: itemBackdrop.querySelector('#di-icon-dropzone') as HTMLElement,
    iconFetch: itemBackdrop.querySelector('#di-icon-fetch') as HTMLButtonElement,
    iconUploadBtn: itemBackdrop.querySelector('#di-icon-upload-btn') as HTMLButtonElement,
    iconFile: itemBackdrop.querySelector('#di-icon-file') as HTMLInputElement,
    iconPickBtn: itemBackdrop.querySelector('#di-icon-pick-btn') as HTMLButtonElement,
    iconPicker: itemBackdrop.querySelector('#di-icon-picker') as HTMLElement,
    iconSearch: itemBackdrop.querySelector('#di-icon-search') as HTMLInputElement,
    iconGrid: itemBackdrop.querySelector('#di-icon-grid') as HTMLElement,
    tagsBox: itemBackdrop.querySelector('#di-tags') as HTMLElement,
    itemStatus: itemBackdrop.querySelector('#di-status') as HTMLSelectElement,
    locales: itemBackdrop.querySelector('#di-locales') as HTMLSelectElement,
    deleteBtn: itemBackdrop.querySelector('#di-delete') as HTMLButtonElement,
    createBtn: itemBackdrop.querySelector('#di-create') as HTMLButtonElement,
  };

  let editingItemId: string | null = null; // null = create mode
  let editingItemTags = new Set<string>();
  let itemAutoSaveTimer: ReturnType<typeof setTimeout> | null = null;
  let idTouchedInCreate = false;

  function setItemDrawerStatus(state: 'ok' | 'saving' | 'error', text: string) {
    di.status.classList.remove('saving', 'error');
    if (state === 'saving') di.status.classList.add('saving');
    if (state === 'error') di.status.classList.add('error');
    di.statusText.textContent = text;
  }

  function showItemError(msg: string | null) {
    if (!msg) {
      di.err.hidden = true;
      di.err.textContent = '';
    } else {
      di.err.hidden = false;
      di.err.textContent = msg;
    }
  }

  function updateDescCounter() {
    const len = di.desc.value.trim().length;
    di.descCount.classList.remove('good', 'warn');
    if (len >= 25 && len <= 45) {
      di.descCount.classList.add('good');
      di.descCount.textContent = `${len} 字（长度合适）`;
    } else if (len > 0) {
      di.descCount.classList.add('warn');
      di.descCount.textContent = `${len} 字（建议 25~45 字）`;
    } else {
      di.descCount.textContent = '0 字（建议 25~45 字）';
    }
  }

  function updateIconPreview() {
    const val = di.icon.value.trim();
    if (val && val.endsWith('.webp')) {
      di.iconPreview.src = iconUrlFor(val);
      di.iconPreview.style.opacity = '1';
    } else {
      di.iconPreview.removeAttribute('src');
      di.iconPreview.style.opacity = '0.2';
    }
  }

  function renderIconPicker(filter = '') {
    const q = filter.trim().toLowerCase();
    const list = icons.filter((f) => !q || f.toLowerCase().includes(q));
    di.iconGrid.innerHTML = '';
    for (const file of list) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dev-icon-opt';
      if (di.icon.value.trim() === file) btn.classList.add('active');
      btn.title = file;
      btn.innerHTML = `<img src="${iconUrlFor(file)}" alt="" loading="lazy" /><span>${escapeHtml(file.replace(/\.webp$/, ''))}</span>`;
      btn.addEventListener('click', () => {
        di.icon.value = file;
        updateIconPreview();
        di.iconPicker.hidden = true;
        if (editingItemId) saveEditedItemNow();
      });
      di.iconGrid.appendChild(btn);
    }
  }

  function renderTagChips() {
    di.tagsBox.innerHTML = '';
    const allTags = Array.from(new Set([...tags, ...editingItemTags]));
    for (const tag of allTags) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dev-tag-chip';
      if (editingItemTags.has(tag)) btn.classList.add('selected');
      btn.textContent = tag;
      btn.addEventListener('click', () => {
        if (editingItemTags.has(tag)) editingItemTags.delete(tag);
        else editingItemTags.add(tag);
        btn.classList.toggle('selected', editingItemTags.has(tag));
        if (editingItemId) saveEditedItemNow();
      });
      di.tagsBox.appendChild(btn);
    }
  }

  function populateCategorySelect(selectedId: string) {
    di.category.innerHTML = '';
    for (const cat of categories) {
      const opt = document.createElement('option');
      opt.value = cat.id;
      opt.textContent = cat.status === 'hidden' ? `${cat.name}（已隐藏）` : cat.name;
      if (cat.id === selectedId) opt.selected = true;
      di.category.appendChild(opt);
    }
  }

  function openItemDrawer(item: Item | null, defaultCategoryId?: string) {
    if (itemAutoSaveTimer) {
      clearTimeout(itemAutoSaveTimer);
      itemAutoSaveTimer = null;
    }
    showItemError(null);
    di.iconPicker.hidden = true;
    di.iconSearch.value = '';

    if (item) {
      editingItemId = item.id;
      idTouchedInCreate = true;
      di.title.textContent = `编辑 · ${item.name}`;
      di.status.hidden = false;
      setItemDrawerStatus('ok', '已自动保存');
      di.name.value = item.name;
      di.nameEn.value = item.nameEn || '';
      di.company.value = item.company || '';
      di.companyEn.value = item.companyEn || '';
      di.id.value = item.id;
      di.id.readOnly = true;
      populateCategorySelect(item.categoryId);
      di.url.value = item.url;
      di.urlEn.value = item.urlEn || '';
      di.desc.value = item.description || '';
      di.descEn.value = item.descriptionEn || '';
      di.icon.value = item.icon;
      di.itemStatus.value = item.status;
      di.locales.value = item.locales?.length === 1 ? item.locales[0] : '';
      editingItemTags = new Set(item.features || []);
      di.deleteBtn.hidden = false;
      di.createBtn.hidden = true;
    } else {
      editingItemId = null;
      idTouchedInCreate = false;
      di.title.textContent = '新增工具';
      di.status.hidden = true;
      di.name.value = '';
      di.nameEn.value = '';
      di.company.value = '';
      di.companyEn.value = '';
      di.id.value = '';
      di.id.readOnly = false;
      populateCategorySelect(defaultCategoryId || categories[0]?.id || '');
      di.url.value = '';
      di.urlEn.value = '';
      di.desc.value = '';
      di.descEn.value = '';
      di.icon.value = '';
      di.itemStatus.value = 'active';
      di.locales.value = '';
      editingItemTags = new Set();
      di.deleteBtn.hidden = true;
      di.createBtn.hidden = false;
    }

    updateDescCounter();
    updateIconPreview();
    renderTagChips();
    itemBackdrop.hidden = false;
    di.name.focus();
  }

  function closeItemDrawer() {
    if (editingItemId && itemAutoSaveTimer) {
      clearTimeout(itemAutoSaveTimer);
      itemAutoSaveTimer = null;
      saveEditedItemNow();
    }
    itemBackdrop.hidden = true;
  }

  function readItemDraft(existing?: Item): { item?: Item; error?: string } {
    const id = di.id.value.trim();
    const name = di.name.value.trim();
    const nameEn = di.nameEn.value.trim();
    const company = di.company.value.trim();
    const companyEn = di.companyEn.value.trim();
    const categoryId = di.category.value;
    const url = di.url.value.trim();
    const urlEn = di.urlEn.value.trim();
    const description = di.desc.value.trim();
    const descriptionEn = di.descEn.value.trim();
    const icon = di.icon.value.trim().toLowerCase();
    const status = (di.itemStatus.value === 'hidden' ? 'hidden' : 'active') as Status;
    const rawLocale = di.locales.value;
    const locales: Locale[] | undefined = rawLocale === 'zh' || rawLocale === 'en' ? [rawLocale] : undefined;

    if (!name) return { error: '请填写工具名称' };
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
      return { error: '工具 ID 必须为 kebab-case（小写字母、数字、连字符）' };
    }
    if (!existing && items.some((i) => i.id === id)) {
      return { error: `工具 ID "${id}" 已存在` };
    }
    if (!/^https?:\/\/.+/.test(url)) {
      return { error: '官网链接必须以 http:// 或 https:// 开头' };
    }
    try {
      new URL(url);
    } catch {
      return { error: '官网链接格式不合法' };
    }
    if (urlEn) {
      if (!/^https?:\/\/.+/.test(urlEn)) {
        return { error: '英文官网链接必须以 http:// 或 https:// 开头' };
      }
      try {
        new URL(urlEn);
      } catch {
        return { error: '英文官网链接格式不合法' };
      }
    }
    if (!/^[a-z0-9][a-z0-9._-]*\.webp$/.test(icon)) {
      return { error: '请先抓取、上传或选择一个 .webp 图标' };
    }

    const item: Item = {
      id,
      categoryId,
      name,
      ...(nameEn ? { nameEn } : {}),
      company,
      ...(companyEn ? { companyEn } : {}),
      description,
      ...(descriptionEn ? { descriptionEn } : {}),
      url,
      ...(urlEn ? { urlEn } : {}),
      icon,
      features: Array.from(editingItemTags),
      ...(locales ? { locales } : {}),
      status,
      addedAt: existing?.addedAt || todayIso(),
      ...(existing ? { updatedAt: todayIso() } : {}),
    };
    return { item };
  }

  async function saveEditedItemNow() {
    if (!editingItemId) return;
    if (itemAutoSaveTimer) {
      clearTimeout(itemAutoSaveTimer);
      itemAutoSaveTimer = null;
    }
    const idx = items.findIndex((i) => i.id === editingItemId);
    if (idx === -1) return;

    const { item, error } = readItemDraft(items[idx]);
    if (error || !item) {
      showItemError(error || '字段不合法');
      setItemDrawerStatus('error', '待修正');
      return;
    }

    showItemError(null);
    di.title.textContent = `编辑 · ${item.name}`;
    const nextItems = [...items];
    nextItems[idx] = item;
    items = nextItems;
    renderCatalogForEditMode();

    const ok = await persistItems(nextItems, (s, m) => setItemDrawerStatus(s, m));
    if (ok) {
      const fresh = items.find((i) => i.id === editingItemId);
      if (fresh && fresh.url !== di.url.value.trim()) {
        di.url.value = fresh.url; // reflect stripped UTM params if any
      }
      if (fresh && (fresh.urlEn || '') !== di.urlEn.value.trim()) {
        di.urlEn.value = fresh.urlEn || '';
      }
    }
  }

  function scheduleItemAutoSave() {
    if (!editingItemId) return;
    setItemDrawerStatus('saving', '待保存…');
    if (itemAutoSaveTimer) clearTimeout(itemAutoSaveTimer);
    itemAutoSaveTimer = setTimeout(() => {
      itemAutoSaveTimer = null;
      saveEditedItemNow();
    }, 400);
  }

  // Bind Item Drawer inputs
  di.name.addEventListener('input', () => {
    if (!editingItemId && !idTouchedInCreate) {
      di.id.value = slugifyKebab(di.name.value);
    }
    scheduleItemAutoSave();
  });
  di.id.addEventListener('input', () => {
    idTouchedInCreate = true;
  });
  di.nameEn.addEventListener('input', scheduleItemAutoSave);
  di.company.addEventListener('input', scheduleItemAutoSave);
  di.companyEn.addEventListener('input', scheduleItemAutoSave);
  di.url.addEventListener('input', scheduleItemAutoSave);
  di.urlEn.addEventListener('input', scheduleItemAutoSave);
  di.desc.addEventListener('input', () => {
    updateDescCounter();
    scheduleItemAutoSave();
  });
  di.descEn.addEventListener('input', scheduleItemAutoSave);
  di.icon.addEventListener('input', () => {
    updateIconPreview();
    scheduleItemAutoSave();
  });

  for (const field of [di.name, di.nameEn, di.company, di.companyEn, di.url, di.urlEn, di.desc, di.descEn, di.icon]) {
    field.addEventListener('blur', () => {
      if (editingItemId) saveEditedItemNow();
    });
  }
  di.category.addEventListener('change', () => {
    if (editingItemId) saveEditedItemNow();
  });
  di.itemStatus.addEventListener('change', () => {
    if (editingItemId) saveEditedItemNow();
  });
  di.locales.addEventListener('change', () => {
    if (editingItemId) saveEditedItemNow();
  });

  // Icon upload helper (supports file select, drop, paste)
  async function uploadIconFile(file: File) {
    const baseName =
      di.icon.value.trim().replace(/\.webp$/i, '') ||
      di.id.value.trim() ||
      slugifyKebab(file.name.replace(/\.[^.]+$/, '')) ||
      `icon-${Date.now()}`;
    setItemDrawerStatus('saving', '处理图标…');
    showItemError(null);

    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('读取图片失败'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/__admin/api/icons/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: baseName, dataBase64 }),
      });
      const data = (await res.json()) as { ok: boolean; filename?: string; icons?: string[]; message?: string };
      if (!res.ok || !data.ok || !data.filename) {
        showItemError(data.message || '图标上传失败');
        setItemDrawerStatus('error', '上传失败');
        return;
      }
      if (data.icons) icons = data.icons;
      iconBust = Date.now();
      di.icon.value = data.filename;
      updateIconPreview();
      if (editingItemId) {
        await saveEditedItemNow();
      } else {
        setItemDrawerStatus('ok', '图标已就绪');
      }
    } catch (err) {
      showItemError(err instanceof Error ? err.message : '图标上传失败');
      setItemDrawerStatus('error', '上传失败');
    }
  }

  di.iconFetch.addEventListener('click', async () => {
    const url = di.url.value.trim();
    if (!url || !/^https?:\/\//.test(url)) {
      showItemError('请先填写有效的官网链接再抓取图标');
      return;
    }
    const name = di.icon.value.trim().replace(/\.webp$/i, '') || deriveIconBaseName(url, di.id.value);
    di.iconFetch.disabled = true;
    di.iconFetch.textContent = '抓取中…';
    showItemError(null);
    try {
      const res = await fetch('/__admin/api/icons/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, name }),
      });
      const data = (await res.json()) as { ok: boolean; filename?: string; icons?: string[]; message?: string };
      if (!res.ok || !data.ok || !data.filename) {
        showItemError(data.message || '抓图失败，请改用本地上传或图标库');
        return;
      }
      if (data.icons) icons = data.icons;
      iconBust = Date.now();
      di.icon.value = data.filename;
      updateIconPreview();
      if (editingItemId) await saveEditedItemNow();
    } catch (err) {
      showItemError(err instanceof Error ? err.message : '抓图失败');
    } finally {
      di.iconFetch.disabled = false;
      di.iconFetch.textContent = '从 URL 抓图';
    }
  });

  di.iconUploadBtn.addEventListener('click', () => di.iconFile.click());
  di.iconFile.addEventListener('change', () => {
    const file = di.iconFile.files?.[0];
    if (file) uploadIconFile(file);
    di.iconFile.value = '';
  });

  di.iconDropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
  });
  di.iconDropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) uploadIconFile(file);
  });

  itemBackdrop.addEventListener('paste', (e) => {
    const itemsList = e.clipboardData?.items;
    if (!itemsList) return;
    for (const entry of Array.from(itemsList)) {
      if (entry.type.startsWith('image/')) {
        const file = entry.getAsFile();
        if (file) {
          e.preventDefault();
          uploadIconFile(file);
          break;
        }
      }
    }
  });

  di.iconPickBtn.addEventListener('click', () => {
    di.iconPicker.hidden = !di.iconPicker.hidden;
    if (!di.iconPicker.hidden) {
      renderIconPicker(di.iconSearch.value);
      di.iconSearch.focus();
    }
  });
  di.iconSearch.addEventListener('input', () => renderIconPicker(di.iconSearch.value));

  di.createBtn.addEventListener('click', async () => {
    const { item, error } = readItemDraft();
    if (error || !item) {
      showItemError(error || '请完善必填项');
      return;
    }
    showItemError(null);
    di.createBtn.disabled = true;
    const nextItems = [...items, item];
    const ok = await persistItems(nextItems);
    di.createBtn.disabled = false;
    if (ok) {
      items = nextItems;
      renderCatalogForEditMode();
      itemBackdrop.hidden = true;
    }
  });

  di.deleteBtn.addEventListener('click', async () => {
    if (!editingItemId) return;
    const target = items.find((i) => i.id === editingItemId);
    if (!target) return;
    if (!confirm(`确定彻底删除「${target.name}」吗？（通常建议改为 hidden 保留记录）`)) return;
    const nextItems = items.filter((i) => i.id !== editingItemId);
    items = nextItems;
    editingItemId = null;
    itemBackdrop.hidden = true;
    renderCatalogForEditMode();
    await persistItems(nextItems);
  });

  di.close.addEventListener('click', closeItemDrawer);
  itemBackdrop.addEventListener('click', (e) => {
    if (e.target === itemBackdrop) closeItemDrawer();
  });

  // ---- Category Modal logic (Auto-save on edit, Create on new) ----
  const dc = {
    title: catBackdrop.querySelector('#dev-cat-title') as HTMLElement,
    status: catBackdrop.querySelector('#dev-cat-status') as HTMLElement,
    statusText: catBackdrop.querySelector('#dev-cat-status-text') as HTMLElement,
    err: catBackdrop.querySelector('#dev-cat-err') as HTMLElement,
    close: catBackdrop.querySelector('#dev-cat-close') as HTMLButtonElement,
    name: catBackdrop.querySelector('#dc-name') as HTMLInputElement,
    nameEn: catBackdrop.querySelector('#dc-name-en') as HTMLInputElement,
    id: catBackdrop.querySelector('#dc-id') as HTMLInputElement,
    desc: catBackdrop.querySelector('#dc-desc') as HTMLTextAreaElement,
    descEn: catBackdrop.querySelector('#dc-desc-en') as HTMLTextAreaElement,
    catStatus: catBackdrop.querySelector('#dc-status') as HTMLSelectElement,
    hint: catBackdrop.querySelector('#dc-hint') as HTMLElement,
    createBtn: catBackdrop.querySelector('#dc-create') as HTMLButtonElement,
  };

  let editingCatId: string | null = null;
  let catAutoSaveTimer: ReturnType<typeof setTimeout> | null = null;
  let catIdTouched = false;

  function setCatModalStatus(state: 'ok' | 'saving' | 'error', text: string) {
    dc.status.classList.remove('saving', 'error');
    if (state === 'saving') dc.status.classList.add('saving');
    if (state === 'error') dc.status.classList.add('error');
    dc.statusText.textContent = text;
  }

  function showCatError(msg: string | null) {
    dc.err.hidden = !msg;
    dc.err.textContent = msg || '';
  }

  function openCategoryModal(cat: Category | null) {
    if (catAutoSaveTimer) {
      clearTimeout(catAutoSaveTimer);
      catAutoSaveTimer = null;
    }
    showCatError(null);
    if (cat) {
      editingCatId = cat.id;
      catIdTouched = true;
      dc.title.textContent = `编辑分类 · ${cat.name}`;
      dc.status.hidden = false;
      setCatModalStatus('ok', '已自动保存');
      dc.name.value = cat.name;
      dc.nameEn.value = cat.nameEn || '';
      dc.id.value = cat.id;
      dc.id.readOnly = true;
      dc.desc.value = cat.description;
      dc.descEn.value = cat.descriptionEn || '';
      dc.catStatus.value = cat.status;
      dc.hint.textContent = '任意修改后自动保存';
      dc.createBtn.hidden = true;
    } else {
      editingCatId = null;
      catIdTouched = false;
      dc.title.textContent = '新增分类';
      dc.status.hidden = true;
      dc.name.value = '';
      dc.nameEn.value = '';
      dc.id.value = '';
      dc.id.readOnly = false;
      dc.desc.value = '';
      dc.descEn.value = '';
      dc.catStatus.value = 'active';
      dc.hint.textContent = 'ID 需使用 snake_case（如 ai_agents）';
      dc.createBtn.hidden = false;
    }
    catBackdrop.hidden = false;
    dc.name.focus();
  }

  function readCategoryDraft(isCreate: boolean): { category?: Category; error?: string } {
    const id = dc.id.value.trim();
    const name = dc.name.value.trim();
    const nameEn = dc.nameEn.value.trim();
    const description = dc.desc.value.trim();
    const descriptionEn = dc.descEn.value.trim();
    const status = (dc.catStatus.value === 'hidden' ? 'hidden' : 'active') as Status;

    if (!name) return { error: '请填写分类名称' };
    if (!/^[a-z0-9]+(_[a-z0-9]+)*$/.test(id)) {
      return { error: '分类 ID 必须为 snake_case（小写字母、数字、下划线）' };
    }
    if (isCreate && categories.some((c) => c.id === id)) {
      return { error: `分类 ID "${id}" 已存在` };
    }
    if (!description) return { error: '请填写分类简介' };

    return {
      category: {
        id,
        name,
        ...(nameEn ? { nameEn } : {}),
        description,
        ...(descriptionEn ? { descriptionEn } : {}),
        status,
      },
    };
  }

  async function saveEditedCategoryNow() {
    if (!editingCatId) return;
    if (catAutoSaveTimer) {
      clearTimeout(catAutoSaveTimer);
      catAutoSaveTimer = null;
    }
    const idx = categories.findIndex((c) => c.id === editingCatId);
    if (idx === -1) return;

    const { category, error } = readCategoryDraft(false);
    if (error || !category) {
      showCatError(error || '字段不合法');
      setCatModalStatus('error', '待修正');
      return;
    }
    showCatError(null);
    dc.title.textContent = `编辑分类 · ${category.name}`;
    const nextCats = [...categories];
    nextCats[idx] = category;
    categories = nextCats;
    renderCatalogForEditMode();
    await persistCategories(nextCats, (s, m) => setCatModalStatus(s, m));
  }

  function scheduleCatAutoSave() {
    if (!editingCatId) return;
    setCatModalStatus('saving', '待保存…');
    if (catAutoSaveTimer) clearTimeout(catAutoSaveTimer);
    catAutoSaveTimer = setTimeout(() => {
      catAutoSaveTimer = null;
      saveEditedCategoryNow();
    }, 400);
  }

  dc.name.addEventListener('input', () => {
    if (!editingCatId && !catIdTouched) {
      dc.id.value = slugifySnake(dc.name.value);
    }
    scheduleCatAutoSave();
  });
  dc.nameEn.addEventListener('input', scheduleCatAutoSave);
  dc.id.addEventListener('input', () => {
    catIdTouched = true;
  });
  dc.desc.addEventListener('input', scheduleCatAutoSave);
  dc.descEn.addEventListener('input', scheduleCatAutoSave);
  dc.name.addEventListener('blur', () => editingCatId && saveEditedCategoryNow());
  dc.nameEn.addEventListener('blur', () => editingCatId && saveEditedCategoryNow());
  dc.desc.addEventListener('blur', () => editingCatId && saveEditedCategoryNow());
  dc.descEn.addEventListener('blur', () => editingCatId && saveEditedCategoryNow());
  dc.catStatus.addEventListener('change', () => editingCatId && saveEditedCategoryNow());

  dc.createBtn.addEventListener('click', async () => {
    const { category, error } = readCategoryDraft(true);
    if (error || !category) {
      showCatError(error || '请完善必填项');
      return;
    }
    showCatError(null);
    dc.createBtn.disabled = true;
    const nextCats = [...categories, category];
    const ok = await persistCategories(nextCats);
    dc.createBtn.disabled = false;
    if (ok) {
      categories = nextCats;
      renderCatalogForEditMode();
      catBackdrop.hidden = true;
    }
  });

  function closeCategoryModal() {
    if (editingCatId && catAutoSaveTimer) {
      clearTimeout(catAutoSaveTimer);
      catAutoSaveTimer = null;
      saveEditedCategoryNow();
    }
    catBackdrop.hidden = true;
  }

  dc.close.addEventListener('click', closeCategoryModal);
  catBackdrop.addEventListener('click', (e) => {
    if (e.target === catBackdrop) closeCategoryModal();
  });

  // ---- Delegated Clicks inside Catalog Sections in Edit Mode ----
  sectionsContainer.addEventListener('click', async (e) => {
    if (!editMode) return;
    const target = e.target as HTMLElement;

    // 1. Add tool to category button
    const addBtn = target.closest<HTMLElement>('[data-add-to-cat]');
    if (addBtn) {
      e.preventDefault();
      openItemDrawer(null, addBtn.dataset.addToCat);
      return;
    }

    // 2. Category header buttons
    const catBtn = target.closest<HTMLButtonElement>('[data-cat-act]');
    if (catBtn) {
      e.preventDefault();
      const act = catBtn.dataset.catAct;
      const catId = catBtn.dataset.catId || '';
      const cat = categories.find((c) => c.id === catId);
      if (!cat) return;
      if (act === 'up') moveCategory(catId, -1);
      else if (act === 'down') moveCategory(catId, 1);
      else if (act === 'edit') openCategoryModal(cat);
      else if (act === 'toggle') {
        const nextStatus: Status = cat.status === 'active' ? 'hidden' : 'active';
        const nextCats = categories.map((c) => (c.id === catId ? { ...c, status: nextStatus } : c));
        categories = nextCats;
        renderCatalogForEditMode();
        await persistCategories(nextCats);
      }
      return;
    }

    // 3. Card action buttons
    const cardAct = target.closest<HTMLElement>('[data-card-act]');
    if (cardAct) {
      const act = cardAct.dataset.cardAct;
      if (act === 'open') {
        // Allow external link click cleanly
        e.stopPropagation();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      const cardEl = cardAct.closest<HTMLElement>('[data-tool-card]');
      const itemId = cardEl?.dataset.id || '';
      const item = items.find((i) => i.id === itemId);
      if (!item) return;

      if (act === 'edit') {
        openItemDrawer(item);
      } else if (act === 'toggle-status') {
        const nextStatus: Status = item.status === 'active' ? 'hidden' : 'active';
        const nextItems = items.map((i) =>
          i.id === itemId ? { ...i, status: nextStatus, updatedAt: todayIso() } : i,
        );
        items = nextItems;
        renderCatalogForEditMode();
        await persistItems(nextItems);
      }
      return;
    }

    // 4. Prevent accidental external navigation on card click in edit mode
    const card = target.closest<HTMLAnchorElement>('[data-tool-card]');
    if (card) {
      e.preventDefault();
    }
  });

  // Double-click any card in edit mode to quickly open its editor drawer
  sectionsContainer.addEventListener('dblclick', (e) => {
    if (!editMode) return;
    const card = (e.target as HTMLElement).closest<HTMLElement>('[data-tool-card]');
    if (!card) return;
    const item = items.find((i) => i.id === card.dataset.id);
    if (item) openItemDrawer(item);
  });

  // Keep search & tag filter working cleanly while in edit mode
  const searchInput = document.getElementById('catalog-search');
  searchInput?.addEventListener('input', () => {
    if (editMode) applyCurrentSearchHighlight();
  });
  document.addEventListener('click', (e) => {
    if (!editMode) return;
    if ((e.target as HTMLElement).closest('[data-tag-btn], #reset-filters-btn, #empty-reset-btn')) {
      setTimeout(applyCurrentSearchHighlight, 0);
    }
  });

  // ---- Mode Toggle ----
  async function enterEditMode() {
    editMode = true;
    sessionStorage.setItem(EDIT_MODE_KEY, 'true');
    document.body.classList.add('dev-edit-mode');
    fab.hidden = true;
    dock.hidden = false;
    const ok = await fetchCatalog();
    if (ok) renderCatalogForEditMode();
  }

  function exitEditMode() {
    editMode = false;
    sessionStorage.setItem(EDIT_MODE_KEY, 'false');
    // Reload to restore the clean static Astro render reflecting all saved JSON changes
    window.location.reload();
  }

  fab.addEventListener('click', enterEditMode);

  dock.addEventListener('click', async (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'exit') {
      exitEditMode();
    } else if (act === 'toggle-hidden') {
      showHidden = !showHidden;
      sessionStorage.setItem(SHOW_HIDDEN_KEY, String(showHidden));
      renderCatalogForEditMode();
    } else if (act === 'add-item') {
      openItemDrawer(null);
    } else if (act === 'add-cat') {
      openCategoryModal(null);
    }
  });

  dockStatus.addEventListener('click', async () => {
    if (dockStatus.classList.contains('error')) {
      const ok = await fetchCatalog();
      if (ok) renderCatalogForEditMode();
    }
  });

  // Keyboard shortcuts: Shift + E toggles edit mode, Escape closes active drawer/modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!itemBackdrop.hidden) {
        closeItemDrawer();
        return;
      }
      if (!catBackdrop.hidden) {
        closeCategoryModal();
        return;
      }
    }
    const active = document.activeElement;
    const isTyping =
      active instanceof HTMLInputElement ||
      active instanceof HTMLTextAreaElement ||
      active instanceof HTMLSelectElement;
    if (!isTyping && e.shiftKey && !e.metaKey && !e.ctrlKey && e.key.toLowerCase() === 'e') {
      e.preventDefault();
      if (editMode) exitEditMode();
      else enterEditMode();
    }
  });

  if (editMode) {
    enterEditMode();
  }
}
