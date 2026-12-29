import type { FullConfig, FullResult, Reporter, TestCase, TestResult, TestStep } from '@playwright/test/reporter';
import * as fs from 'node:fs';
import * as path from 'node:path';

interface StepData {
  title: string;
  duration: number;
  status: 'passed' | 'failed';
}

interface TestData {
  title: string;
  file: string;
  line: number;
  suite: string;
  startedAt: string;
  duration: number;
  status: TestResult['status'];
  retry: number;
  tags: string[];
  priority: string;
  error?: string;
  traceFile?: string;
  steps: StepData[];
}

class CustomReporter implements Reporter {
  private readonly tests: TestData[] = [];
  private readonly stepsByTest = new Map<string, StepData[]>();
  private readonly outputFile = path.join(process.cwd(), 'tta-report', 'index.html');
  private environment = process.env.TEST_ENV || 'UAT';
  private workers = 1;
  private startedAt = new Date();
  private duration = 0;
  private runId = '';

  onBegin(config: FullConfig): void {
    this.workers = config.workers;
    this.startedAt = new Date();
    this.runId = this.formatRunId(this.startedAt);
  }

  onTestBegin(test: TestCase): void {
    this.stepsByTest.set(test.id, []);
  }

  onStepEnd(test: TestCase, _result: TestResult, step: TestStep): void {
    if (step.category !== 'test.step') {
      return;
    }

    this.stepsByTest.get(test.id)?.push({
      title: step.title,
      duration: step.duration,
      status: step.error ? 'failed' : 'passed',
    });
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const tags = test.tags;
    const priority = tags.find(tag => /^@(p0|p1|smoke)$/i.test(tag)) ?? '';
    const trace = result.attachments.find(attachment => attachment.name === 'trace');
    let traceFile: string | undefined;

    if (trace?.path || trace?.body) {
      const tracesDirectory = path.join(path.dirname(this.outputFile), 'traces');
      fs.mkdirSync(tracesDirectory, { recursive: true });
      traceFile = `test-${this.tests.length + 1}-retry-${result.retry}.zip`;
      const destination = path.join(tracesDirectory, traceFile);

      if (trace.path) {
        fs.copyFileSync(trace.path, destination);
      } else if (trace.body) {
        fs.writeFileSync(destination, trace.body);
      }
    }

    this.tests.push({
      title: test.title,
      file: path.relative(process.cwd(), test.location.file).split(path.sep).join('/'),
      line: test.location.line,
      suite: test.parent.project()?.name ?? 'Playwright',
      startedAt: result.startTime.toLocaleTimeString(),
      duration: result.duration,
      status: result.status,
      retry: result.retry,
      tags,
      priority,
      error: result.error?.message,
      traceFile,
      steps: this.stepsByTest.get(test.id) ?? [],
    });
    this.stepsByTest.delete(test.id);
  }

  onEnd(result: FullResult): void {
    this.duration = result.duration;
    fs.mkdirSync(path.dirname(this.outputFile), { recursive: true });
    fs.writeFileSync(this.outputFile, this.generateHtml(), 'utf8');
    console.log(`Custom HTML report generated: ${this.outputFile}`);
  }

  private generateHtml(): string {
    const passed = this.tests.filter(test => test.status === 'passed').length;
    const failed = this.tests.filter(test => test.status === 'failed' || test.status === 'timedOut').length;
    const skipped = this.tests.length - passed - failed;
    const passRate = this.tests.length ? ((passed / this.tests.length) * 100).toFixed(1) : '0.0';
    const browsers = [...new Set(this.tests.map(test => test.suite))].join(', ') || '—';
    const platform = process.platform === 'win32' ? 'Windows' : process.platform === 'darwin' ? 'macOS' : 'Linux';
    const rows = this.tests.map((test, index) => {
      const priorityKey = test.priority.slice(1).toLowerCase();
      const tags = test.tags.length
        ? test.tags.map(tag => `<span class="tag">${this.escapeHtml(tag)}</span>`).join('')
        : '<span class="muted">—</span>';
      const details = test.error || test.steps.length
        ? `<details class="test-details"><summary>View details</summary>
            ${test.error ? `<pre class="error">${this.escapeHtml(test.error)}</pre>` : ''}
            ${test.steps.length ? `<ol>${test.steps.map(step =>
              `<li class="${step.status}">${this.escapeHtml(step.title)} <span>${step.duration} ms</span></li>`,
            ).join('')}</ol>` : ''}
          </details>`
        : '';
      const traceLink = test.traceFile
        ? `<a class="trace-link" href="traces/${encodeURIComponent(test.traceFile)}">Trace ZIP</a>`
        : '';
      const searchable = `${test.title} ${test.file} ${test.tags.join(' ')}`.toLowerCase();

      return `<tr class="test-row status-${this.escapeHtml(test.status)}"
          data-status="${this.escapeHtml(test.status)}"
          data-priority="${this.escapeHtml(priorityKey)}"
          data-search="${this.escapeHtml(searchable)}">
        <td>${index + 1}</td>
        <td class="suite">${this.escapeHtml(test.suite)}</td>
        <td class="test-name">${this.escapeHtml(test.title)}${details}${traceLink}</td>
        <td>TTA-QA</td>
        <td>${this.escapeHtml(test.priority || '—')}</td>
        <td>${tags}</td>
        <td class="file">${this.escapeHtml(test.file)}:${test.line}</td>
        <td>${this.escapeHtml(test.startedAt)}</td>
        <td><span class="status-pill">${this.escapeHtml(test.status)}</span>${test.retry ? ` <small>retry ${test.retry}</small>` : ''}</td>
      </tr>`;
    }).join('\n');

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>TTA Automation Report</title>
  <style>
    :root { color-scheme: light; font-family: "Segoe UI", Arial, sans-serif; color: #233044; background: #eef8f7; }
    * { box-sizing: border-box; }
    body { margin: 0; min-width: 760px; }
    .hero { height: 132px; display: grid; place-content: center; text-align: center; color: white; background: linear-gradient(110deg, #079976, #138776 55%, #08734f); }
    .hero h1 { margin: 0 0 10px; font-size: 25px; letter-spacing: .2px; }
    .hero p { margin: 0; font-size: 13px; opacity: .9; }
    main { width: min(1240px, calc(100% - 48px)); margin: 24px auto 40px; }
    .summary { display: grid; grid-template-columns: repeat(6, minmax(110px, 1fr)); gap: 14px; margin-bottom: 22px; }
    .metric { min-height: 90px; padding: 16px 18px; border: 1px solid #e4e9ef; border-left: 3px solid #079976; border-radius: 10px; background: #fff; box-shadow: 0 3px 6px #17203312; }
    .metric.passed { border-left-color: #16c47f; }
    .metric.failed { border-left-color: #ff5261; }
    .metric.skipped { border-left-color: #98a8bb; }
    .metric strong { display: block; font-size: 27px; line-height: 1.15; }
    .metric span, .meta-label { color: #8492a8; font-size: 10px; font-weight: 700; letter-spacing: .4px; text-transform: uppercase; }
    .meta-bar, .tabs, .filters { display: flex; align-items: center; gap: 12px; border-radius: 9px; background: white; box-shadow: 0 3px 6px #17203312; }
    .meta-bar { min-height: 60px; flex-wrap: wrap; padding: 12px 18px; margin-bottom: 18px; }
    .meta-item { display: flex; align-items: center; gap: 8px; white-space: nowrap; font-size: 11px; }
    .meta-value { font-weight: 600; }
    .env-badge, .browser-badge { padding: 6px 12px; border-radius: 18px; color: #1762a1; background: #edf4fb; font-weight: 700; text-transform: uppercase; }
    .env-badge { color: #fff; background: #0eaa7c; }
    .tabs { gap: 7px; padding: 0; margin-bottom: 13px; background: transparent; box-shadow: none; }
    .tab { padding: 9px 14px; border: 1px solid #d5dfe8; border-radius: 7px; color: #34445a; background: white; cursor: pointer; font-size: 12px; font-weight: 650; }
    .tab.active { border-color: #09a77a; color: white; background: #09a77a; }
    .filters { min-height: 62px; flex-wrap: wrap; gap: 18px; padding: 12px 18px; margin-bottom: 18px; }
    .filter-group { display: flex; align-items: center; gap: 8px; }
    .filter-title { color: #65748b; font-size: 11px; font-weight: 700; text-transform: uppercase; }
    .filter-option { display: inline-flex; align-items: center; gap: 5px; padding: 6px 10px; border: 1px solid #e0e7ef; border-radius: 18px; color: #627087; background: #f8fafc; font-size: 11px; white-space: nowrap; cursor: pointer; }
    .filter-option input { accent-color: #09a77a; margin: 0; }
    .table-wrap { overflow-x: auto; border-radius: 10px; background: white; box-shadow: 0 4px 8px #17203317; }
    table { width: 100%; min-width: 1120px; border-collapse: collapse; text-align: left; }
    thead { color: #f6f8fb; background: #253348; }
    th { padding: 14px 12px; font-size: 10px; font-weight: 700; text-transform: uppercase; white-space: nowrap; }
    td { padding: 16px 12px; border-bottom: 1px solid #edf0f4; color: #47556a; font-size: 11px; white-space: nowrap; }
    tbody tr:last-child td { border-bottom: 0; }
    tbody tr:hover { background: #f8fbfc; }
    .suite { text-transform: lowercase; }
    .file { color: #8190a6; font-family: Consolas, monospace; font-size: 10px; }
    .tag { display: inline-block; padding: 4px 8px; border: 1px solid #18c894; border-radius: 13px; color: #07966f; background: #effcf7; font-size: 10px; font-weight: 700; }
    .muted { color: #9aa5b4; }
    .status-pill { padding: 4px 8px; border-radius: 14px; color: #128351; background: #e7f8ee; font-weight: 700; text-transform: uppercase; }
    .status-failed .status-pill, .status-timedOut .status-pill { color: #bc2635; background: #fff0f1; }
    .status-skipped .status-pill, .status-interrupted .status-pill { color: #96620d; background: #fff7e5; }
    .test-name { min-width: 230px; color: #28374d; font-weight: 600; }
    .test-details { margin-top: 7px; white-space: normal; font-weight: 400; }
    .test-details summary { color: #078b68; cursor: pointer; font-size: 10px; }
    .test-details ol { padding-left: 18px; }
    .test-details li { padding: 3px 0; }
    .test-details li.failed, .error { color: #bc2635; }
    .test-details li span { color: #8492a8; }
    .trace-link { display: inline-block; margin: 7px 8px 0 0; color: #078b68; font-size: 10px; }
    .error { max-width: 520px; padding: 8px; border-radius: 5px; background: #fff1f2; overflow-wrap: anywhere; white-space: pre-wrap; }
    .empty { padding: 28px; color: #79869a; text-align: center; font-size: 13px; }
    .panel[hidden], .test-row[hidden] { display: none; }
    .info-panel { min-height: 220px; padding: 34px; border-radius: 9px; background: white; color: #66748a; text-align: center; }
    @media (max-width: 900px) { main { width: calc(100% - 28px); } .summary { grid-template-columns: repeat(3, 1fr); } .meta-item { flex-wrap: wrap; } }
  </style>
</head>
<body>
  <header class="hero">
    <h1>🎭 TTA Automation Report</h1>
    <p>The Testing Academy - Playwright Framework</p>
  </header>
  <main>
    <section class="summary" aria-label="Test summary">
      <div class="metric"><strong>${this.tests.length}</strong><span>Total tests</span></div>
      <div class="metric passed"><strong>${passed}</strong><span>Passed</span></div>
      <div class="metric failed"><strong>${failed}</strong><span>Failed</span></div>
      <div class="metric skipped"><strong>${skipped}</strong><span>Skipped</span></div>
      <div class="metric"><strong>${passRate}%</strong><span>Pass rate</span></div>
      <div class="metric"><strong>${this.formatDuration(this.duration)}</strong><span>Duration</span></div>
    </section>
    <section class="meta-bar" aria-label="Run information">
      <div class="meta-item"><span class="meta-label">Environment</span><span class="env-badge">🌐 ${this.escapeHtml(this.environment)}</span></div>
      <div class="meta-item"><span class="meta-label">Browser</span><span class="browser-badge">🌐 ${this.escapeHtml(browsers)}</span></div>
      <div class="meta-item"><span class="meta-label">Platform</span><span class="meta-value">${platform}</span></div>
      <div class="meta-item"><span class="meta-label">Workers</span><span class="meta-value">${this.workers}</span></div>
      <div class="meta-item"><span class="meta-label">Run ID</span><span class="meta-value">${this.escapeHtml(this.runId)}</span></div>
      <div class="meta-item"><span class="meta-label">Started</span><span class="meta-value">${this.escapeHtml(this.startedAt.toLocaleString())}</span></div>
    </section>
    <nav class="tabs" aria-label="Report sections">
      <button class="tab active" data-tab="results">📋 Test Results</button>
      <button class="tab" data-tab="aidata">🤖 AI Data</button>
      <button class="tab" data-tab="verdict">⚖️ AI Verdict</button>
      <button class="tab" data-tab="flaky">🔁 Flaky</button>
      <button class="tab" data-tab="selfheal">🩹 Self-Heal</button>
    </nav>
    <section class="panel" id="panel-results">
      <div class="filters">
        <div class="filter-group">
          <span class="filter-title">🏷 Priority:</span>
          ${this.renderFilterOptions('priority', [['all', 'All'], ['p0', 'P0'], ['p1', 'P1'], ['smoke', 'Smoke']])}
        </div>
        <div class="filter-group">
          <span class="filter-title">📊 Status:</span>
          ${this.renderFilterOptions('status', [['all', 'All'], ['passed', '✅ Passed'], ['failed', '❌ Failed'], ['skipped', '⏭ Skipped']])}
        </div>
        <input id="search" type="search" placeholder="Search tests" aria-label="Search tests">
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>S.No</th><th>Suite</th><th>Test name</th><th>Author</th><th>Priority</th><th>Tags</th><th>File</th><th>Start time</th><th>Status</th></tr></thead>
          <tbody id="results-body">${rows || '<tr><td class="empty" colspan="9">No tests were run.</td></tr>'}</tbody>
        </table>
      </div>
    </section>
    <section class="panel" id="panel-aidata" hidden><div class="info-panel">🤖 No AI test data was attached in this run.</div></section>
    <section class="panel" id="panel-verdict" hidden><div class="info-panel">⚖️ No failed tests required an AI verdict.</div></section>
    <section class="panel" id="panel-flaky" hidden><div class="info-panel">🔁 Flaky analysis requires a previous run to compare.</div></section>
    <section class="panel" id="panel-selfheal" hidden><div class="info-panel">🩹 No self-heal data was attached in this run.</div></section>
  </main>
  <script>
    document.querySelectorAll('.tab').forEach(button => button.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(tab => tab.classList.toggle('active', tab === button));
      document.querySelectorAll('.panel').forEach(panel => {
        panel.hidden = panel.id !== 'panel-' + button.dataset.tab;
      });
    }));

    function updateFilters(group, changed) {
      const controls = [...document.querySelectorAll('.' + group + '-filter')];
      const all = controls.find(control => control.value === 'all');
      const selected = controls.filter(control => control.checked && control !== all);
      if (changed.value === 'all' && changed.checked) {
        controls.filter(control => control !== all).forEach(control => control.checked = false);
      } else if (changed.checked) {
        all.checked = false;
      } else if (!all.checked && selected.length === 0) {
        all.checked = true;
      }

      const priorityControls = [...document.querySelectorAll('.priority-filter')];
      const priorityAll = priorityControls.find(control => control.value === 'all');
      const priorities = priorityControls.filter(control => control.checked && control !== priorityAll).map(control => control.value);
      const statusControls = [...document.querySelectorAll('.status-filter')];
      const statusAll = statusControls.find(control => control.value === 'all');
      const statuses = statusControls.filter(control => control.checked && control !== statusAll).map(control => control.value);
      const query = document.getElementById('search').value.toLowerCase();

      document.querySelectorAll('.test-row').forEach(row => {
        const statusMatch = statusAll.checked || statuses.some(status => row.dataset.status.toLowerCase() === status || (status === 'failed' && row.dataset.status === 'timedOut'));
        const priorityMatch = priorityAll.checked || priorities.includes(row.dataset.priority);
        const searchMatch = row.dataset.search.includes(query);
        row.hidden = !(statusMatch && priorityMatch && searchMatch);
      });
    }

    document.querySelectorAll('.priority-filter, .status-filter').forEach(control => {
      control.addEventListener('change', () => updateFilters(control.classList.contains('priority-filter') ? 'priority' : 'status', control));
    });
    document.getElementById('search').addEventListener('input', () => {
      const checkedPriority = document.querySelector('.priority-filter:checked');
      updateFilters('priority', checkedPriority);
    });
  </script>
</body>
</html>`;
  }

  private renderFilterOptions(
    group: 'priority' | 'status',
    options: Array<[string, string]>,
  ): string {
    return options.map(([value, label]) => `<label class="filter-option">
      <input class="${group}-filter" type="checkbox" value="${value}"${value === 'all' ? ' checked' : ''}>
      <span>${label}</span>
    </label>`).join('');
  }

  private formatDuration(milliseconds: number): string {
    const seconds = Math.floor(milliseconds / 1000);
    if (seconds < 60) {
      return `${seconds}s`;
    }
    return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  }

  private formatRunId(date: Date): string {
    const pad = (value: number): string => String(value).padStart(2, '0');
    return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, character => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };
      return entities[character];
    });
  }
}

export default CustomReporter;
