/* Admin workspace logic: dedicated login, pipeline overview, 100-mark rubric scoring */

(() => {
  let activeFilter = 'all';
  let admin = IVPStore.getAdminSession();

  const loginView = document.getElementById('admin-login-view');
  const dashView = document.getElementById('admin-dashboard-view');
  const logoutBtn = document.getElementById('admin-logout-btn');

  function init() {
    IVPStore.updateBadge();
    document.getElementById('admin-login-form').addEventListener('submit', handleLogin);
    logoutBtn.addEventListener('click', handleLogout);
    document.getElementById('admin-reset-btn').addEventListener('click', () => {
      if (confirm('Reset all preview applications and notification logs to default?')) {
        IVPStore.resetDemo();
        IVPStore.updateBadge();
        render();
        IVPStore.showToast('Preview data reset.', 'warn');
      }
    });

    document.querySelectorAll('#admin-filters .chip').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter;
        document.querySelectorAll('#admin-filters .chip').forEach(c => { c.classList.toggle('active', c === btn); c.setAttribute('aria-pressed', String(c === btn)); });
        renderList();
      });
    });

    if (admin) enterDashboard();
  }

  function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('admin-email').value.trim().toLowerCase();
    const pass = document.getElementById('admin-pass').value;

    if (email !== IVPStore.ADMIN.email || pass !== IVPStore.ADMIN.pass) {
      IVPStore.showToast('Invalid admin email or password.', 'fail');
      return;
    }

    admin = { email, name: IVPStore.ADMIN.name };
    IVPStore.setAdminSession(admin);
    enterDashboard();
    IVPStore.showToast('Signed in to Admin workspace.', 'pass');
  }

  function enterDashboard() {
    loginView.classList.add('hidden');
    dashView.classList.remove('hidden');
    logoutBtn.classList.remove('hidden');
    render();
  }

  function handleLogout() {
    admin = null;
    IVPStore.setAdminSession(null);
    dashView.classList.add('hidden');
    loginView.classList.remove('hidden');
    logoutBtn.classList.add('hidden');
  }

  function render() {
    renderStats();
    renderList();
  }

  function renderStats() {
    const apps = IVPStore.getApps();
    const ready = apps.filter(a => a.status === 'Mentor Verified').length;
    const evaluated = apps.filter(a => a.status === 'Evaluated by Admin').length;
    const pending = apps.filter(a => a.status === 'Pending Mentor Review').length;

    document.getElementById('admin-stats').innerHTML = `
      <div class="stat-card"><div class="stat-label">Total applications</div><div class="stat-value tabular">${apps.length}</div></div>
      <div class="stat-card"><div class="stat-label">Pending mentor</div><div class="stat-value tabular">${pending}</div></div>
      <div class="stat-card"><div class="stat-label">Ready to score</div><div class="stat-value tabular">${ready}</div></div>
      <div class="stat-card"><div class="stat-label">Evaluated</div><div class="stat-value tabular">${evaluated}</div></div>
    `;
  }

  function renderList() {
    const container = document.getElementById('admin-apps-list');
    let apps = IVPStore.getApps();

    if (activeFilter === 'verified') apps = apps.filter(a => a.status === 'Mentor Verified');
    if (activeFilter === 'evaluated') apps = apps.filter(a => a.status === 'Evaluated by Admin');
    if (activeFilter === 'pending') apps = apps.filter(a => a.status === 'Pending Mentor Review');
    if (activeFilter === 'returned') apps = apps.filter(a => a.status === 'Returned (High AI)' || a.status === 'Returned by Mentor');

    if (apps.length === 0) {
      container.innerHTML = `<div class="card"><p class="card-sub">No applications match this filter.</p></div>`;
      return;
    }

    container.innerHTML = apps.map(app => {
      const hasAi = typeof app.aiPercentage === 'number';
      const aiPassed = hasAi && app.aiPercentage < IVPStore.AI_THRESHOLD;
      const aiText = hasAi ? `${app.aiPercentage}% ${aiPassed ? '(Pass)' : '(Flagged)'}` : 'Pending';
      const canScore = app.status === 'Mentor Verified';

      return `
        <div class="app-card">
          <div class="app-card-top">
            <div>
              <div class="app-card-title">${IVPStore.escapeHtml(app.title)} — ${IVPStore.escapeHtml(app.product)}</div>
              <div class="app-meta">
                <span class="tabular">${IVPStore.escapeHtml(app.id)}</span>
                <span>${IVPStore.escapeHtml(app.name)} (${IVPStore.escapeHtml(app.email)})</span>
                <span>${IVPStore.escapeHtml(app.voucher)}</span>
                <span class="tabular">${IVPStore.formatINR(app.totalCost)}</span>
              </div>
            </div>
            <span class="badge ${IVPStore.badgeClassFor(app.status)}">${IVPStore.escapeHtml(app.status)}</span>
          </div>

          <div class="ai-slot">
            <div><strong>Mentor:</strong> ${IVPStore.escapeHtml(app.mentor)} &nbsp;·&nbsp; <strong>AI Check (&lt; 15%):</strong> <span class="tabular">${aiText}</span></div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.__viewAdminApp('${app.id}')">View proposal</button>
          </div>

          ${canScore ? `
            <div class="rubric-grid">
              <div class="rubric-box">
                <label><span>Innovation</span><span class="tabular">Max 45</span></label>
                <input type="number" class="tabular" id="inn-${app.id}" min="0" max="45" value="38" oninput="window.__updateTotal('${app.id}')">
              </div>
              <div class="rubric-box">
                <label><span>Scalability</span><span class="tabular">Max 25</span></label>
                <input type="number" class="tabular" id="sca-${app.id}" min="0" max="25" value="20" oninput="window.__updateTotal('${app.id}')">
              </div>
              <div class="rubric-box">
                <label><span>Economic Impact</span><span class="tabular">Max 20</span></label>
                <input type="number" class="tabular" id="eco-${app.id}" min="0" max="20" value="16" oninput="window.__updateTotal('${app.id}')">
              </div>
              <div class="rubric-box">
                <label><span>Inclusivity &amp; Diversity</span><span class="tabular">Max 10</span></label>
                <input type="number" class="tabular" id="inc-${app.id}" min="0" max="10" value="8" oninput="window.__updateTotal('${app.id}')">
              </div>
            </div>
            <div class="rubric-total">
              <span>Total Evaluation Score</span>
              <strong class="tabular" id="total-${app.id}">82 / 100</strong>
            </div>
            <button type="button" class="btn btn-primary btn-sm" onclick="window.__saveMarks('${app.id}')">Save Marks &amp; Notify Applicant</button>
          ` : app.marks ? `
            <div class="rubric-total" style="margin-bottom:0;">
              <span style="font-size:0.84rem;color:var(--ink-secondary);">
                Innovation <strong class="tabular" style="font-size:0.9rem;">${app.marks.innovation}/45</strong> ·
                Scalability <strong class="tabular" style="font-size:0.9rem;">${app.marks.scalability}/25</strong> ·
                Economic <strong class="tabular" style="font-size:0.9rem;">${app.marks.economic}/20</strong> ·
                Inclusivity <strong class="tabular" style="font-size:0.9rem;">${app.marks.inclusivity}/10</strong>
              </span>
              <strong class="tabular">${app.marks.total} / 100</strong>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  function clamp(val, max) {
    const n = parseInt(val, 10);
    if (Number.isNaN(n)) return 0;
    return Math.min(max, Math.max(0, n));
  }

  window.__updateTotal = function (appId) {
    const total =
      clamp(document.getElementById(`inn-${appId}`).value, 45) +
      clamp(document.getElementById(`sca-${appId}`).value, 25) +
      clamp(document.getElementById(`eco-${appId}`).value, 20) +
      clamp(document.getElementById(`inc-${appId}`).value, 10);
    const el = document.getElementById(`total-${appId}`);
    if (el) el.textContent = `${total} / 100`;
  };

  window.__saveMarks = function (appId) {
    const innovation = clamp(document.getElementById(`inn-${appId}`).value, 45);
    const scalability = clamp(document.getElementById(`sca-${appId}`).value, 25);
    const economic = clamp(document.getElementById(`eco-${appId}`).value, 20);
    const inclusivity = clamp(document.getElementById(`inc-${appId}`).value, 10);
    const total = innovation + scalability + economic + inclusivity;

    const apps = IVPStore.getApps();
    const app = apps.find(a => a.id === appId);
    if (!app) return;

    app.marks = { innovation, scalability, economic, inclusivity, total };
    app.status = 'Evaluated by Admin';
    IVPStore.saveApps(apps);

    IVPStore.logEmail(
      app.email,
      `${app.id} Evaluated — Score: ${total}/100`,
      `Evaluation completed for "${app.title}". Innovation: ${innovation}/45, Scalability: ${scalability}/25, Economic Impact: ${economic}/20, Inclusivity & Diversity: ${inclusivity}/10. Total: ${total}/100.`,
      'pass'
    );

    render();
  };

  window.__viewAdminApp = function (appId) {
    const app = IVPStore.getApps().find(a => a.id === appId);
    if (!app) return;
    document.getElementById('detail-modal-title').textContent = `${app.title} (${app.id})`;
    document.getElementById('detail-modal-body').innerHTML = IVPStore.renderDetailBody(app);
    document.getElementById('detail-modal').classList.remove('hidden');
  };

  init();
})();
