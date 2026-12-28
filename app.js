(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const els = {
    dropZone: $('drop-zone'), fileInput: $('file-input'), sampleBtn: $('sample-btn'),
    status: $('status'), results: $('results'), sampleBadge: $('sample-badge'),
    sourceLine: $('source-line'), statTotal: $('stat-total'), statCode: $('stat-code'),
    statDb: $('stat-db'), statAssets: $('stat-assets'), statSecrets: $('stat-secrets'),
    statSize: $('stat-size'), warnings: $('warnings'), listCode: $('list-code'),
    listDb: $('list-db'), listAssets: $('list-assets'), listSecrets: $('list-secrets'),
    listOther: $('list-other'), checklistSection: $('checklist-section'), checklist: $('checklist'),
    reportSection: $('report-section'), downloadBtn: $('download-btn'), copyBtn: $('copy-btn'),
    copyStatus: $('copy-status'), reportPreview: $('report-preview')
  };

  const CHECKLIST_ITEMS = [
    'Start domain transfer today, 28 Dec 2026 (deadline day)',
    'Export and save all DNS records',
    'Screenshot every page of the live app before 4 Jan 2027',
    'Note auth providers, client IDs, and redirect URLs',
    'List all webhooks and third-party integrations',
    'Download the full export ZIP before 4 Mar 2027',
    'Rotate all secrets after moving to the new host',
    'Test a full restore on the new host before going live'
  ];

  const CODE_EXTS = new Set(['js','jsx','ts','tsx','mjs','cjs','html','htm','css','scss','json','py','rb','php','go','java','md','yml','yaml','toml','xml','sh','vue','svelte','sqlx']);
  const DB_EXTS = new Set(['sql','db','sqlite','sqlite3','dump','bak','mdb','accdb']);
  const ASSET_EXTS = new Set(['png','jpg','jpeg','gif','svg','webp','avif','ico','bmp','tiff','woff','woff2','ttf','otf','eot','mp3','wav','ogg','mp4','webm','mov','pdf']);

  const state = { data: null, checklistState: CHECKLIST_ITEMS.map(() => false) };

  function setStatus(msg, type) {
    if (!els.status) return;
    els.status.textContent = msg || '';
    els.status.className = 'status' + (type ? ' ' + type : '');
  }

  function formatSize(bytes) {
    if (!bytes || bytes <= 0) return '0 KB';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function getExt(path) {
    const base = path.split('/').pop().toLowerCase();
    const i = base.lastIndexOf('.');
    return i >= 0 ? base.slice(i + 1) : '';
  }

  function isSecretFile(path) {
    const base = path.split('/').pop().toLowerCase();
    return base === '.env' || base.startsWith('.env.') || base.includes('secret') ||
      base.includes('credential') || base.endsWith('.pem') || base.endsWith('.key');
  }

  function isBinarySecret(path) {
    const base = path.split('/').pop().toLowerCase();
    return base.endsWith('.pem') || base.endsWith('.key');
  }

  function classify(path) {
    const lower = path.toLowerCase();
    const base = lower.split('/').pop();
    const ext = getExt(path);
    if (isSecretFile(path)) return 'secrets';
    if (DB_EXTS.has(ext) || lower.includes('database/') || lower.includes('/db/') ||
        lower.includes('db-dump') || lower.includes('db_dump') || lower.includes('backup')) return 'db';
    if (ASSET_EXTS.has(ext)) return 'assets';
    if (CODE_EXTS.has(ext) || base === 'package.json' || base === 'dockerfile' || base === 'makefile') return 'code';
    return 'other';
  }

  function extractKeyNames(text) {
    const keys = [];
    const re = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/gm;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (!keys.includes(m[1])) keys.push(m[1]);
    }
    return keys;
  }

  function computeWarnings(data) {
    const warnings = [];
    const allPaths = [...data.code, ...data.db, ...data.assets, ...data.other,
      ...data.secrets.map((s) => s.path)].map((p) => p.toLowerCase());
    const hasEntry = allPaths.some((p) => p.endsWith('package.json') || p.endsWith('index.html'));
    if (data.db.length === 0) warnings.push({ type: 'warning', text: 'No database dump found. If your app stored data, check whether the database was included in the export before 4 Mar 2027.' });
    else warnings.push({ type: 'ok', text: 'Database dump present (' + data.db.length + ' file' + (data.db.length > 1 ? 's' : '') + ').' });
    if (!hasEntry) warnings.push({ type: 'warning', text: 'No package.json or index.html entry point found. The code may be incomplete or use a different structure.' });
    else warnings.push({ type: 'ok', text: 'Code entry point found (package.json or index.html).' });
    if (data.assets.length === 0) warnings.push({ type: 'warning', text: 'No asset files (images, fonts, media) found. Screenshot and download media from the live app before 4 Jan 2027 if needed.' });
    else warnings.push({ type: 'ok', text: 'Assets present (' + data.assets.length + ' file' + (data.assets.length > 1 ? 's' : '') + ').' });
    if (data.secrets.length === 0) warnings.push({ type: 'warning', text: 'No .env or secrets file found. You will need to recreate environment variables and API keys on the new host.' });
    else warnings.push({ type: 'ok', text: 'Secrets file present. Key names listed below; rotate values after moving.' });
    return warnings;
  }

  function renderList(ul, items, emptyText) {
    if (!ul) return;
    ul.textContent = '';
    if (!items.length) {
      const li = document.createElement('li');
      li.className = 'empty-note';
      li.textContent = emptyText;
      ul.appendChild(li);
      return;
    }
    items.forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      ul.appendChild(li);
    });
  }

  function renderSecretsList(container, secrets) {
    if (!container) return;
    container.textContent = '';
    if (!secrets.length) {
      const p = document.createElement('p');
      p.className = 'empty-note';
      p.textContent = 'No secret files found.';
      container.appendChild(p);
      return;
    }
    secrets.forEach((secret) => {
      const wrap = document.createElement('div');
      const title = document.createElement('p');
      title.className = 'secret-file';
      title.textContent = secret.path;
      wrap.appendChild(title);
      if (secret.keys && secret.keys.length) {
        const ul = document.createElement('ul');
        ul.className = 'secret-keys';
        secret.keys.forEach((k) => {
          const li = document.createElement('li');
          li.textContent = k;
          ul.appendChild(li);
        });
        wrap.appendChild(ul);
      } else {
        const note = document.createElement('p');
        note.className = 'empty-note';
        note.textContent = secret.note || 'No key names extracted (values never shown).';
        wrap.appendChild(note);
      }
      container.appendChild(wrap);
    });
  }

  function renderWarnings(warnings) {
    if (!els.warnings) return;
    els.warnings.textContent = '';
    warnings.forEach((w) => {
      const p = document.createElement('p');
      p.className = w.type === 'ok' ? 'ok-item' : 'warning-item';
      p.textContent = w.text;
      els.warnings.appendChild(p);
    });
  }

  function renderChecklist() {
    if (!els.checklist) return;
    els.checklist.textContent = '';
    CHECKLIST_ITEMS.forEach((item, idx) => {
      const li = document.createElement('li');
      const label = document.createElement('label');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!state.checklistState[idx];
      cb.addEventListener('change', () => {
        state.checklistState[idx] = cb.checked;
        updateReportPreview();
      });
      const span = document.createElement('span');
      span.textContent = item;
      label.appendChild(cb);
      label.appendChild(span);
      li.appendChild(label);
      els.checklist.appendChild(li);
    });
  }

  function buildMarkdown(data) {
    const lines = [];
    lines.push('# Anything Export Check Report');
    lines.push('');
    lines.push('- Date: ' + new Date().toISOString().slice(0, 10));
    lines.push('- Source: ' + data.sourceName + (data.isSample ? ' (SAMPLE DATA)' : ''));
    lines.push('- Total files: ' + data.totalFiles);
    lines.push('- Uncompressed size: ' + formatSize(data.totalSize));
    lines.push('');
    lines.push('## Deadlines');
    lines.push('- 28 Dec 2026: domain transfers must start today.');
    lines.push('- 4 Jan 2027: Anything hosted apps go offline.');
    lines.push('- 4 Mar 2027: export ZIP no longer available, then deleted.');
    lines.push('');
    lines.push('## Warnings');
    data.warnings.forEach((w) => lines.push('- ' + (w.type === 'ok' ? 'OK: ' : 'WARNING: ') + w.text));
    lines.push('');
    const section = (title, items) => {
      lines.push('## ' + title + ' (' + items.length + ')');
      if (!items.length) lines.push('- (none)');
      else items.forEach((i) => lines.push('- ' + i));
      lines.push('');
    };
    section('Code files', data.code);
    section('Database', data.db);
    section('Assets', data.assets);
    lines.push('## Secrets (key names only, values never shown)');
    if (!data.secrets.length) lines.push('- (none)');
    else data.secrets.forEach((s) => {
      lines.push('- ' + s.path + (s.keys && s.keys.length ? ': ' + s.keys.join(', ') : ' (no key names extracted)'));
    });
    lines.push('');
    section('Other files', data.other);
    lines.push('## Migration checklist');
    CHECKLIST_ITEMS.forEach((item, i) => {
      lines.push('- [' + (state.checklistState[i] ? 'x' : ' ') + '] ' + item);
    });
    lines.push('');
    lines.push('## Honest limit');
    lines.push('This report checks the export ZIP structure only. It cannot redeploy your app or recover unexported data.');
    return lines.join('\n');
  }

  function updateReportPreview() {
    if (!els.reportPreview) return;
    if (!state.data) {
      els.reportPreview.value = 'Load an export ZIP or click SAMPLE to generate your Markdown report.';
      return;
    }
    els.reportPreview.value = buildMarkdown(state.data);
  }

  function renderResults(data) {
    state.data = data;
    data.warnings = computeWarnings(data);
    if (els.results) els.results.hidden = false;
    if (els.checklistSection) els.checklistSection.hidden = false;
    if (els.reportSection) els.reportSection.hidden = false;
    if (els.sampleBadge) els.sampleBadge.hidden = !data.isSample;
    if (els.sourceLine) els.sourceLine.textContent = (data.isSample ? 'SAMPLE DATA - ' : '') + data.sourceName;
    if (els.statTotal) els.statTotal.textContent = String(data.totalFiles);
    if (els.statCode) els.statCode.textContent = String(data.code.length);
    if (els.statDb) els.statDb.textContent = data.db.length ? 'Yes' : 'No';
    if (els.statAssets) els.statAssets.textContent = String(data.assets.length);
    if (els.statSecrets) els.statSecrets.textContent = String(data.secrets.length);
    if (els.statSize) els.statSize.textContent = formatSize(data.totalSize);
    renderWarnings(data.warnings);
    renderList(els.listCode, data.code, 'No code files found.');
    renderList(els.listDb, data.db, 'No database dump found.');
    renderList(els.listAssets, data.assets, 'No assets found.');
    renderSecretsList(els.listSecrets, data.secrets);
    renderList(els.listOther, data.other, 'No other files.');
    renderChecklist();
    updateReportPreview();
  }

  async function handleZipFile(file) {
    if (!file) return;
    if (!/\.zip$/i.test(file.name)) {
      setStatus('Please choose a .zip export file.', 'error');
      return;
    }
    if (typeof JSZip === 'undefined') {
      setStatus('JSZip failed to load. Check your connection and reload the page.', 'error');
      return;
    }
    setStatus('Reading ' + file.name + ' locally in your browser...');
    try {
      const zip = await JSZip.loadAsync(file);
      const data = { sourceName: file.name, isSample: false, code: [], db: [], assets: [], secrets: [], other: [], totalFiles: 0, totalSize: 0 };
      const entries = [];
      zip.forEach((relativePath, entry) => {
        if (entry.dir) return;
        if (relativePath.startsWith('__MACOSX/') || relativePath.includes('/__MACOSX/')) return;
        entries.push({ path: relativePath, entry });
      });
      for (const { path, entry } of entries) {
        data.totalFiles += 1;
        const size = entry && entry._data && typeof entry._data.uncompressedSize === 'number' ? entry._data.uncompressedSize : 0;
        data.totalSize += size;
        const cat = classify(path);
        if (cat === 'secrets') {
          let keys = [];
          let note = '';
          if (isBinarySecret(path)) {
            note = 'Key/certificate file flagged by name only; contents not read.';
          } else if (size > 0 && size < 200 * 1024) {
            try {
              const text = await entry.async('string');
              keys = extractKeyNames(text);
            } catch (e) {
              note = 'Could not read key names.';
            }
          } else if (size >= 200 * 1024) {
            note = 'File too large to scan for key names; values never shown.';
          }
          data.secrets.push({ path, keys, note });
        } else {
          data[cat].push(path);
        }
      }
      ['code', 'db', 'assets', 'other'].forEach((k) => data[k].sort());
      data.secrets.sort((a, b) => a.path.localeCompare(b.path));
      renderResults(data);
      setStatus('Done. Checked ' + data.totalFiles + ' files locally. Nothing was uploaded.', 'success');
    } catch (err) {
      setStatus('Could not read that ZIP. Make sure it is a valid Anything export ZIP.', 'error');
    }
  }

  function loadSample() {
    const data = {
      sourceName: 'SAMPLE-anything-export.zip', isSample: true,
      code: ['package.json', 'src/index.html', 'src/app.js', 'src/styles.css', 'src/components/Header.jsx', 'README.md'],
      db: [],
      assets: ['public/logo.png', 'public/hero.jpg', 'public/favicon.ico'],
      secrets: [{ path: '.env', keys: ['DATABASE_URL', 'API_KEY', 'SESSION_SECRET'], note: '' }],
      other: ['notes.txt'], totalFiles: 11, totalSize: 482344
    };
    renderResults(data);
    setStatus('SAMPLE mode: fake filenames and fake key names only. No real files or secrets.', 'success');
  }

  function downloadReport() {
    if (!state.data) { setStatus('Load a ZIP or sample first.', 'error'); return; }
    const md = buildMarkdown(state.data);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'anything-export-report.md';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function copyReport() {
    if (!state.data) { setStatus('Load a ZIP or sample first.', 'error'); return; }
    const md = buildMarkdown(state.data);
    try {
      await navigator.clipboard.writeText(md);
      if (els.copyStatus) els.copyStatus.textContent = 'Report copied to clipboard.';
    } catch (e) {
      if (els.copyStatus) els.copyStatus.textContent = 'Copy failed. Select the preview text and copy manually.';
      if (els.reportPreview) { els.reportPreview.focus(); els.reportPreview.select(); }
    }
  }

  if (els.dropZone && els.fileInput) {
    els.dropZone.addEventListener('click', (e) => {
      if (e.target !== els.fileInput) els.fileInput.click();
    });
    els.dropZone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); els.fileInput.click(); }
    });
    ['dragenter', 'dragover'].forEach((evt) => els.dropZone.addEventListener(evt, (e) => {
      e.preventDefault(); els.dropZone.classList.add('dragover');
    }));
    ['dragleave', 'drop'].forEach((evt) => els.dropZone.addEventListener(evt, (e) => {
      e.preventDefault(); els.dropZone.classList.remove('dragover');
    }));
    els.dropZone.addEventListener('drop', (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      handleZipFile(file);
    });
    els.fileInput.addEventListener('change', () => {
      handleZipFile(els.fileInput.files && els.fileInput.files[0]);
      els.fileInput.value = '';
    });
  }
  if (els.sampleBtn) els.sampleBtn.addEventListener('click', loadSample);
  if (els.downloadBtn) els.downloadBtn.addEventListener('click', downloadReport);
  if (els.copyBtn) els.copyBtn.addEventListener('click', copyReport);
  updateReportPreview();
})();
