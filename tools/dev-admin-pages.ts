const SHARED_STYLES = `
  :root {
    --bg: #fafafa;
    --surface: #ffffff;
    --surface-2: #f5f5f5;
    --text: #171717;
    --muted: #737373;
    --border: #e5e5e5;
    --border-hover: #a3a3a3;
    --primary: #171717;
    --primary-text: #ffffff;
    --danger: #dc2626;
    --danger-bg: #fef2f2;
    --danger-border: #fecaca;
    --ok: #16a34a;
    --ok-bg: #f0fdf4;
    --warn: #d97706;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  }
  html.dark {
    --bg: #0a0a0a;
    --surface: #171717;
    --surface-2: #262626;
    --text: #f5f5f5;
    --muted: #a3a3a3;
    --border: #262626;
    --border-hover: #525252;
    --primary: #f5f5f5;
    --primary-text: #171717;
    --danger: #f87171;
    --danger-bg: rgba(220, 38, 38, 0.14);
    --danger-border: rgba(248, 113, 113, 0.35);
    --ok: #4ade80;
    --ok-bg: rgba(22, 163, 74, 0.14);
    --warn: #fbbf24;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-size: 14px;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
  }
  a { color: inherit; text-decoration: none; }
  .topbar {
    position: sticky;
    top: 0;
    z-index: 30;
    border-bottom: 1px solid var(--border);
    background: color-mix(in srgb, var(--bg) 90%, transparent);
    backdrop-filter: blur(12px);
  }
  .topbar-inner {
    max-width: 960px;
    margin: 0 auto;
    padding: 12px 20px;
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  .back-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--surface);
    font-size: 13px;
    font-weight: 500;
    transition: border-color .15s;
  }
  .back-link:hover { border-color: var(--border-hover); }
  .nav-tabs {
    display: inline-flex;
    gap: 4px;
    padding: 3px;
    border-radius: 10px;
    background: var(--surface-2);
    border: 1px solid var(--border);
  }
  .nav-tab {
    padding: 5px 12px;
    border-radius: 7px;
    font-size: 13px;
    font-weight: 500;
    color: var(--muted);
    transition: all .15s;
  }
  .nav-tab:hover { color: var(--text); }
  .nav-tab.active {
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 1px 2px rgba(0,0,0,0.06);
  }
  .save-pill {
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 12px;
    color: var(--muted);
    border: 1px solid var(--border);
    background: var(--surface);
  }
  .save-pill .dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: var(--ok);
  }
  .save-pill.saving .dot { background: var(--warn); }
  .save-pill.error {
    color: var(--danger);
    border-color: var(--danger-border);
    background: var(--danger-bg);
  }
  .save-pill.error .dot { background: var(--danger); }
  main {
    max-width: 960px;
    margin: 0 auto;
    padding: 28px 20px 64px;
  }
  .page-header {
    margin-bottom: 24px;
  }
  .page-header h1 {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
    letter-spacing: -0.02em;
  }
  .page-header p {
    margin: 4px 0 0;
    font-size: 13px;
    color: var(--muted);
  }
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 20px;
    margin-bottom: 16px;
  }
  .card-title {
    margin: 0 0 14px;
    font-size: 14px;
    font-weight: 600;
  }
  .grid-2 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 14px;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 14px;
  }
  .field:last-child { margin-bottom: 0; }
  .field label {
    font-size: 12px;
    font-weight: 500;
    color: var(--muted);
  }
  input[type="text"],
  input[type="url"],
  input[type="email"],
  textarea {
    width: 100%;
    padding: 8px 11px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--bg);
    color: var(--text);
    font: inherit;
    font-size: 13px;
    transition: border-color .15s;
  }
  input:focus, textarea:focus {
    outline: none;
    border-color: var(--border-hover);
  }
  input.invalid, textarea.invalid {
    border-color: var(--danger);
  }
  textarea { resize: vertical; min-height: 76px; }
  .hint { font-size: 12px; color: var(--muted); }
  .err-msg { font-size: 12px; color: var(--danger); margin-top: 2px; }
  button {
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    border-radius: 8px;
    padding: 7px 12px;
    font: inherit;
    font-size: 13px;
    cursor: pointer;
    transition: all .15s;
  }
  button:hover { border-color: var(--border-hover); }
  button.primary {
    background: var(--primary);
    color: var(--primary-text);
    border-color: var(--primary);
  }
  button.primary:hover { opacity: 0.9; }
  button.danger {
    color: var(--danger);
    border-color: var(--danger-border);
    background: transparent;
  }
  button.danger:hover { background: var(--danger-bg); }
  .switch-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--bg);
    margin-bottom: 14px;
  }
  .switch-row .title { font-size: 13px; font-weight: 500; }
  .switch-row .desc { font-size: 12px; color: var(--muted); }
  .toggle {
    position: relative;
    width: 40px;
    height: 22px;
    flex-shrink: 0;
  }
  .toggle input {
    opacity: 0;
    width: 0;
    height: 0;
  }
  .toggle-slider {
    position: absolute;
    inset: 0;
    border-radius: 999px;
    background: var(--border-hover);
    cursor: pointer;
    transition: background .15s;
  }
  .toggle-slider::before {
    content: "";
    position: absolute;
    left: 3px;
    top: 3px;
    width: 16px;
    height: 16px;
    border-radius: 999px;
    background: var(--surface);
    transition: transform .15s;
  }
  .toggle input:checked + .toggle-slider {
    background: var(--ok);
  }
  .toggle input:checked + .toggle-slider::before {
    transform: translateX(18px);
  }
  .conflict-bar {
    display: none;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 14px;
    margin-bottom: 16px;
    border-radius: 10px;
    border: 1px solid var(--danger-border);
    background: var(--danger-bg);
    color: var(--danger);
    font-size: 13px;
  }
  .conflict-bar.show { display: flex; }
`;

const THEME_INIT_SCRIPT = `
  <script>
    (function () {
      var pref = 'system';
      try { pref = localStorage.getItem('theme') || 'system'; } catch (e) {}
      var dark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      if (dark) document.documentElement.classList.add('dark');
    })();
  </script>
`;

function renderShell(activeTab: 'tags' | 'site', title: string, extraStyles: string, body: string, script: string): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} · 大模型导航</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  ${THEME_INIT_SCRIPT}
  <style>${SHARED_STYLES}${extraStyles}</style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="back-link" href="/">← 返回前台</a>
      <nav class="nav-tabs" aria-label="本地管理导航">
        <a class="nav-tab ${activeTab === 'tags' ? 'active' : ''}" href="/__admin/tags">标签管理</a>
        <a class="nav-tab ${activeTab === 'site' ? 'active' : ''}" href="/__admin/site">站点设置</a>
      </nav>
      <div id="save-pill" class="save-pill">
        <span class="dot"></span>
        <span id="save-text">已同步</span>
      </div>
    </div>
  </header>
  <main>
    <div id="conflict-bar" class="conflict-bar">
      <span id="conflict-msg">数据已被外部修改，请重新加载最新数据。</span>
      <button type="button" id="conflict-reload">重新加载</button>
    </div>
    ${body}
  </main>
  <script type="module">${script}</script>
</body>
</html>`;
}

export function renderTagsPage(): string {
  const extraStyles = `
    .add-row {
      display: flex;
      gap: 8px;
    }
    .tag-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 14px;
    }
    .tag-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--bg);
      transition: border-color .15s, background .15s;
    }
    .tag-row:hover { border-color: var(--border-hover); }
    .tag-row.sortable-ghost { opacity: 0.4; }
    .drag-handle {
      cursor: grab;
      color: var(--muted);
      padding: 4px 2px;
      user-select: none;
      font-size: 15px;
      line-height: 1;
    }
    .drag-handle:active { cursor: grabbing; }
    .tag-input {
      flex: 1;
      min-width: 120px;
      border-color: transparent !important;
      background: transparent !important;
      padding: 5px 8px !important;
      font-weight: 500;
    }
    .tag-input:hover, .tag-input:focus {
      border-color: var(--border) !important;
      background: var(--surface) !important;
    }
    .usage-badge {
      font-size: 12px;
      color: var(--muted);
      white-space: nowrap;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--surface-2);
    }
    .empty-hint {
      text-align: center;
      padding: 28px;
      color: var(--muted);
      font-size: 13px;
    }
  `;

  const body = `
    <div class="page-header">
      <h1>标签管理</h1>
      <p>管理受控标签词表（src/data/tags.json）。拖拽调整展示顺序、直接编辑重命名，所有更改自动保存。</p>
    </div>

    <section class="card">
      <div class="add-row">
        <input id="new-tag-input" type="text" placeholder="输入新标签名称，按回车添加…" autocomplete="off" />
        <button id="add-tag-btn" type="button" class="primary" style="white-space:nowrap">+ 添加标签</button>
      </div>
      <div id="tag-list" class="tag-list"></div>
      <div id="empty-hint" class="empty-hint" hidden>暂无标签，请在上方添加</div>
    </section>
  `;

  const script = `
    import Sortable from 'sortablejs';

    const pill = document.getElementById('save-pill');
    const pillText = document.getElementById('save-text');
    const conflictBar = document.getElementById('conflict-bar');
    const conflictMsg = document.getElementById('conflict-msg');
    const conflictReload = document.getElementById('conflict-reload');
    const newTagInput = document.getElementById('new-tag-input');
    const addTagBtn = document.getElementById('add-tag-btn');
    const tagListEl = document.getElementById('tag-list');
    const emptyHintEl = document.getElementById('empty-hint');

    let catalogHash = '';
    let tags = [];
    let items = [];
    let sortable = null;
    let saveQueue = Promise.resolve();

    function setStatus(state, text) {
      pill.classList.remove('saving', 'error');
      if (state === 'saving') pill.classList.add('saving');
      if (state === 'error') pill.classList.add('error');
      pillText.textContent = text;
    }

    function showConflict(msg) {
      conflictMsg.textContent = msg || '数据已被外部修改，请重新加载。';
      conflictBar.classList.add('show');
    }

    function countUsage(tag) {
      let active = 0;
      let total = 0;
      for (const item of items) {
        if (Array.isArray(item.features) && item.features.includes(tag)) {
          total++;
          if (item.status === 'active') active++;
        }
      }
      return { active, total };
    }

    async function loadData() {
      setStatus('saving', '加载中…');
      conflictBar.classList.remove('show');
      const res = await fetch('/__admin/api/catalog', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatus('error', data.message || '加载失败');
        return;
      }
      catalogHash = data.hash;
      tags = Array.isArray(data.tags) ? data.tags : [];
      items = Array.isArray(data.items) ? data.items : [];
      render();
      setStatus('ok', '已自动保存');
    }

    function persistTags(nextTags, extra = {}) {
      saveQueue = saveQueue.then(async () => {
        setStatus('saving', '保存中…');
        try {
          const res = await fetch('/__admin/api/tags', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'x-catalog-hash': catalogHash,
            },
            body: JSON.stringify({ tags: nextTags, ...extra }),
          });
          const data = await res.json();
          if (res.status === 409) {
            showConflict(data.message);
            setStatus('error', '存在并发冲突');
            return;
          }
          if (!res.ok || !data.ok) {
            setStatus('error', data.message || '保存失败');
            return;
          }
          catalogHash = data.hash;
          tags = data.tags;
          if (Array.isArray(data.items)) items = data.items;
          render();
          setStatus('ok', '已自动保存');
        } catch (err) {
          setStatus('error', err instanceof Error ? err.message : '网络错误');
        }
      });
      return saveQueue;
    }

    function render() {
      tagListEl.innerHTML = '';
      emptyHintEl.hidden = tags.length > 0;

      for (const tag of tags) {
        const usage = countUsage(tag);
        const row = document.createElement('div');
        row.className = 'tag-row';
        row.dataset.tag = tag;

        const handle = document.createElement('span');
        handle.className = 'drag-handle';
        handle.title = '拖拽调整顺序';
        handle.textContent = '⋮⋮';

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'tag-input';
        input.value = tag;
        input.setAttribute('aria-label', '标签名称');

        const commitRename = () => {
          const next = input.value.trim();
          if (!next) {
            input.value = tag;
            return;
          }
          if (next === tag) return;
          if (tags.includes(next)) {
            setStatus('error', '标签「' + next + '」已存在');
            input.value = tag;
            return;
          }
          const nextTags = tags.map((t) => (t === tag ? next : t));
          persistTags(nextTags, { rename: { from: tag, to: next } });
        };

        input.addEventListener('blur', commitRename);
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            input.blur();
          } else if (e.key === 'Escape') {
            input.value = tag;
            input.blur();
          }
        });

        const badge = document.createElement('span');
        badge.className = 'usage-badge';
        badge.textContent = usage.total > 0 ? usage.total + ' 个工具使用' : '未使用';

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'danger';
        delBtn.style.padding = '4px 9px';
        delBtn.style.fontSize = '12px';
        delBtn.textContent = '删除';
        delBtn.addEventListener('click', () => {
          if (usage.total > 0 && !confirm('标签「' + tag + '」正被 ' + usage.total + ' 个工具使用，删除后将自动从这些工具中移除该标签，确定继续？')) {
            return;
          }
          const nextTags = tags.filter((t) => t !== tag);
          persistTags(nextTags, { remove: tag });
        });

        row.append(handle, input, badge, delBtn);
        tagListEl.appendChild(row);
      }

      if (sortable) sortable.destroy();
      sortable = Sortable.create(tagListEl, {
        handle: '.drag-handle',
        animation: 150,
        ghostClass: 'sortable-ghost',
        onEnd: () => {
          const ordered = Array.from(tagListEl.querySelectorAll('.tag-row')).map((el) => el.dataset.tag).filter(Boolean);
          if (ordered.join('\\0') === tags.join('\\0')) return;
          tags = ordered;
          persistTags(ordered);
        },
      });
    }

    function addTag() {
      const value = newTagInput.value.trim();
      if (!value) return;
      if (tags.includes(value)) {
        setStatus('error', '标签「' + value + '」已存在');
        newTagInput.select();
        return;
      }
      newTagInput.value = '';
      const nextTags = [...tags, value];
      tags = nextTags;
      render();
      persistTags(nextTags);
    }

    addTagBtn.addEventListener('click', addTag);
    newTagInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addTag();
      }
    });
    conflictReload.addEventListener('click', loadData);

    loadData();
  `;

  return renderShell('tags', '标签管理', extraStyles, body, script);
}

export function renderSitePage(): string {
  const extraStyles = `
    .kw-box {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 8px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--bg);
      min-height: 42px;
      align-items: center;
    }
    .kw-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 8px;
      border-radius: 6px;
      background: var(--surface);
      border: 1px solid var(--border);
      font-size: 12px;
    }
    .kw-pill button {
      border: none;
      background: transparent;
      padding: 0 2px;
      font-size: 13px;
      line-height: 1;
      color: var(--muted);
    }
    .kw-pill button:hover { color: var(--danger); }
    .kw-input {
      border: none !important;
      background: transparent !important;
      padding: 3px 4px !important;
      flex: 1;
      min-width: 140px;
    }
  `;

  const body = `
    <div class="page-header">
      <h1>站点设置</h1>
      <p>编辑站点元信息、SEO、外链 UTM、Google AdSense 与统计配置（src/data/site.json）。任意修改自动保存。</p>
    </div>

    <form id="site-form" novalidate>
      <section class="card">
        <h2 class="card-title">基础与 SEO 信息（中文 / 英文）</h2>
        <div class="grid-2">
          <div class="field">
            <label for="f-title">站点标题（中文）</label>
            <input id="f-title" name="title" type="text" required />
          </div>
          <div class="field">
            <label for="f-titleEn">Site Title (EN)</label>
            <input id="f-titleEn" name="titleEn" type="text" placeholder="LLM Index" />
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label for="f-subtitle">首页主标语（中文）</label>
            <input id="f-subtitle" name="subtitle" type="text" required />
          </div>
          <div class="field">
            <label for="f-subtitleEn">Homepage Subtitle (EN)</label>
            <input id="f-subtitleEn" name="subtitleEn" type="text" placeholder="Curated Directory of LLMs & AI Tools" />
          </div>
        </div>
        <div class="field">
          <label for="f-description">站点描述（中文 SEO）</label>
          <textarea id="f-description" name="description" required></textarea>
        </div>
        <div class="field">
          <label for="f-descriptionEn">Site Description (EN SEO)</label>
          <textarea id="f-descriptionEn" name="descriptionEn" placeholder="English meta description…"></textarea>
        </div>
        <div class="field">
          <label>SEO 关键词（中文，按回车添加）</label>
          <div id="kw-box" class="kw-box">
            <input id="kw-input" class="kw-input" type="text" placeholder="输入关键词后按回车…" />
          </div>
        </div>
        <div class="field">
          <label>SEO Keywords (EN, press Enter to add)</label>
          <div id="kw-en-box" class="kw-box">
            <input id="kw-en-input" class="kw-input" type="text" placeholder="Type keyword and press Enter…" />
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label for="f-author">作者 / 维护者（中文）</label>
            <input id="f-author" name="author" type="text" required />
          </div>
          <div class="field">
            <label for="f-authorEn">Author (EN)</label>
            <input id="f-authorEn" name="authorEn" type="text" placeholder="LLM Index" />
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label for="f-siteUrl">站点正式域名（siteUrl）</label>
            <input id="f-siteUrl" name="siteUrl" type="url" placeholder="https://example.com" required />
          </div>
          <div class="field">
            <label for="f-githubUrl">GitHub 仓库链接</label>
            <input id="f-githubUrl" name="githubUrl" type="url" placeholder="https://github.com/..." required />
          </div>
        </div>
        <div class="field">
          <label for="f-contactEmail">联系邮箱（可选）</label>
          <input id="f-contactEmail" name="contactEmail" type="email" placeholder="name@example.com" />
        </div>
      </section>

      <section class="card">
        <h2 class="card-title">外链 UTM 追踪</h2>
        <div class="switch-row">
          <div>
            <div class="title">自动追加 UTM 来源参数</div>
            <div class="desc">开启后前台外链渲染自动追加 utm_source，原始 items.json 仍保持干净 URL。</div>
          </div>
          <label class="toggle">
            <input id="f-utm-enabled" type="checkbox" />
            <span class="toggle-slider"></span>
          </label>
        </div>
        <div class="field">
          <label for="f-utm-source">UTM Source 标识</label>
          <input id="f-utm-source" type="text" placeholder="llmindex" required />
        </div>
      </section>

      <section class="card">
        <h2 class="card-title">Google AdSense</h2>
        <div class="switch-row">
          <div>
            <div class="title">启用 AdSense 广告位</div>
            <div class="desc">开启时请确保下方 Client ID 以 ca-pub- 开头。</div>
          </div>
          <label class="toggle">
            <input id="f-ads-enabled" type="checkbox" />
            <span class="toggle-slider"></span>
          </label>
        </div>
        <div class="field">
          <label for="f-ads-client">AdSense Client ID</label>
          <input id="f-ads-client" type="text" placeholder="ca-pub-xxxxxxxxxxxxxxxx" />
        </div>
        <div class="grid-2">
          <div class="field">
            <label for="f-ads-top">顶部横幅广告位 ID（topBanner）</label>
            <input id="f-ads-top" type="text" placeholder="可选" />
          </div>
          <div class="field">
            <label for="f-ads-mid">列表中段广告位 ID（midList）</label>
            <input id="f-ads-mid" type="text" placeholder="可选" />
          </div>
        </div>
      </section>

      <section class="card">
        <h2 class="card-title">访问统计</h2>
        <div class="grid-2">
          <div class="field">
            <label for="f-ga4">Google Analytics 4 ID（ga4Id）</label>
            <input id="f-ga4" type="text" placeholder="G-XXXXXXXXXX" />
          </div>
          <div class="field">
            <label for="f-baidu">百度统计 ID（baiduId）</label>
            <input id="f-baidu" type="text" placeholder="可选" />
          </div>
        </div>
      </section>
    </form>
  `;

  const script = `
    const pill = document.getElementById('save-pill');
    const pillText = document.getElementById('save-text');
    const conflictBar = document.getElementById('conflict-bar');
    const conflictMsg = document.getElementById('conflict-msg');
    const conflictReload = document.getElementById('conflict-reload');
    const form = document.getElementById('site-form');
    const kwBox = document.getElementById('kw-box');
    const kwInput = document.getElementById('kw-input');
    const kwEnBox = document.getElementById('kw-en-box');
    const kwEnInput = document.getElementById('kw-en-input');

    const el = {
      title: document.getElementById('f-title'),
      titleEn: document.getElementById('f-titleEn'),
      author: document.getElementById('f-author'),
      authorEn: document.getElementById('f-authorEn'),
      subtitle: document.getElementById('f-subtitle'),
      subtitleEn: document.getElementById('f-subtitleEn'),
      description: document.getElementById('f-description'),
      descriptionEn: document.getElementById('f-descriptionEn'),
      siteUrl: document.getElementById('f-siteUrl'),
      githubUrl: document.getElementById('f-githubUrl'),
      contactEmail: document.getElementById('f-contactEmail'),
      utmEnabled: document.getElementById('f-utm-enabled'),
      utmSource: document.getElementById('f-utm-source'),
      adsEnabled: document.getElementById('f-ads-enabled'),
      adsClient: document.getElementById('f-ads-client'),
      adsTop: document.getElementById('f-ads-top'),
      adsMid: document.getElementById('f-ads-mid'),
      ga4: document.getElementById('f-ga4'),
      baidu: document.getElementById('f-baidu'),
    };

    let catalogHash = '';
    let keywords = [];
    let keywordsEn = [];
    let debounceTimer = null;
    let saveQueue = Promise.resolve();

    function setStatus(state, text) {
      pill.classList.remove('saving', 'error');
      if (state === 'saving') pill.classList.add('saving');
      if (state === 'error') pill.classList.add('error');
      pillText.textContent = text;
    }

    function showConflict(msg) {
      conflictMsg.textContent = msg || '数据已被外部修改，请重新加载。';
      conflictBar.classList.add('show');
    }

    function renderKeywordList(box, input, list, onUpdate) {
      box.querySelectorAll('.kw-pill').forEach((n) => n.remove());
      for (const kw of list) {
        const span = document.createElement('span');
        span.className = 'kw-pill';
        span.textContent = kw;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', '移除关键词 ' + kw);
        btn.textContent = '×';
        btn.addEventListener('click', () => {
          onUpdate(list.filter((k) => k !== kw));
          saveNow();
        });
        span.appendChild(btn);
        box.insertBefore(span, input);
      }
    }

    function renderKeywords() {
      renderKeywordList(kwBox, kwInput, keywords, (next) => {
        keywords = next;
        renderKeywords();
      });
      renderKeywordList(kwEnBox, kwEnInput, keywordsEn, (next) => {
        keywordsEn = next;
        renderKeywords();
      });
    }

    function readSitePayload() {
      const titleEn = el.titleEn.value.trim();
      const subtitleEn = el.subtitleEn.value.trim();
      const descriptionEn = el.descriptionEn.value.trim();
      const authorEn = el.authorEn.value.trim();
      const cleanKwEn = keywordsEn.filter(Boolean);
      return {
        title: el.title.value.trim(),
        ...(titleEn ? { titleEn } : {}),
        subtitle: el.subtitle.value.trim(),
        ...(subtitleEn ? { subtitleEn } : {}),
        description: el.description.value.trim(),
        ...(descriptionEn ? { descriptionEn } : {}),
        keywords: keywords.filter(Boolean),
        ...(cleanKwEn.length > 0 ? { keywordsEn: cleanKwEn } : {}),
        siteUrl: el.siteUrl.value.trim(),
        author: el.author.value.trim(),
        ...(authorEn ? { authorEn } : {}),
        githubUrl: el.githubUrl.value.trim(),
        contactEmail: el.contactEmail.value.trim(),
        utm: {
          enabled: el.utmEnabled.checked,
          source: el.utmSource.value.trim(),
        },
        adsense: {
          enabled: el.adsEnabled.checked,
          clientId: el.adsClient.value.trim(),
          slots: {
            topBanner: el.adsTop.value.trim(),
            midList: el.adsMid.value.trim(),
          },
        },
        analytics: {
          ga4Id: el.ga4.value.trim(),
          baiduId: el.baidu.value.trim(),
        },
      };
    }

    function fillForm(site) {
      el.title.value = site.title ?? '';
      el.titleEn.value = site.titleEn ?? '';
      el.author.value = site.author ?? '';
      el.authorEn.value = site.authorEn ?? '';
      el.subtitle.value = site.subtitle ?? '';
      el.subtitleEn.value = site.subtitleEn ?? '';
      el.description.value = site.description ?? '';
      el.descriptionEn.value = site.descriptionEn ?? '';
      el.siteUrl.value = site.siteUrl ?? '';
      el.githubUrl.value = site.githubUrl ?? '';
      el.contactEmail.value = site.contactEmail ?? '';
      el.utmEnabled.checked = Boolean(site.utm?.enabled);
      el.utmSource.value = site.utm?.source ?? '';
      el.adsEnabled.checked = Boolean(site.adsense?.enabled);
      el.adsClient.value = site.adsense?.clientId ?? '';
      el.adsTop.value = site.adsense?.slots?.topBanner ?? '';
      el.adsMid.value = site.adsense?.slots?.midList ?? '';
      el.ga4.value = site.analytics?.ga4Id ?? '';
      el.baidu.value = site.analytics?.baiduId ?? '';
      keywords = Array.isArray(site.keywords) ? [...site.keywords] : [];
      keywordsEn = Array.isArray(site.keywordsEn) ? [...site.keywordsEn] : [];
      renderKeywords();
    }

    function saveNow() {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      const payload = readSitePayload();
      saveQueue = saveQueue.then(async () => {
        setStatus('saving', '保存中…');
        try {
          const res = await fetch('/__admin/api/site', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'x-catalog-hash': catalogHash,
            },
            body: JSON.stringify({ site: payload }),
          });
          const data = await res.json();
          if (res.status === 409) {
            showConflict(data.message);
            setStatus('error', '存在并发冲突');
            return;
          }
          if (!res.ok || !data.ok) {
            setStatus('error', data.message || '格式有误，暂未保存');
            return;
          }
          catalogHash = data.hash;
          setStatus('ok', '已自动保存');
        } catch (err) {
          setStatus('error', err instanceof Error ? err.message : '网络错误');
        }
      });
      return saveQueue;
    }

    function scheduleSave() {
      setStatus('saving', '待保存…');
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(saveNow, 450);
    }

    async function loadData() {
      setStatus('saving', '加载中…');
      conflictBar.classList.remove('show');
      const res = await fetch('/__admin/api/catalog', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatus('error', data.message || '加载失败');
        return;
      }
      catalogHash = data.hash;
      fillForm(data.site);
      setStatus('ok', '已自动保存');
    }

    form.addEventListener('input', (e) => {
      if (e.target === kwInput || e.target === kwEnInput) return;
      if (e.target instanceof HTMLInputElement && e.target.type === 'checkbox') {
        saveNow();
      } else {
        scheduleSave();
      }
    });

    form.addEventListener('change', (e) => {
      if (e.target === kwInput || e.target === kwEnInput) return;
      saveNow();
    });

    function bindKeywordInput(box, input, getList, setList) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ',') {
          e.preventDefault();
          const val = input.value.trim().replace(/,$/, '');
          const list = getList();
          if (val && !list.includes(val)) {
            setList([...list, val]);
            renderKeywords();
            saveNow();
          }
          input.value = '';
        } else if (e.key === 'Backspace' && !input.value && getList().length > 0) {
          setList(getList().slice(0, -1));
          renderKeywords();
          saveNow();
        }
      });
      box.addEventListener('click', () => input.focus());
    }

    bindKeywordInput(kwBox, kwInput, () => keywords, (next) => { keywords = next; });
    bindKeywordInput(kwEnBox, kwEnInput, () => keywordsEn, (next) => { keywordsEn = next; });
    conflictReload.addEventListener('click', loadData);

    loadData();
  `;

  return renderShell('site', '站点设置', extraStyles, body, script);
}
