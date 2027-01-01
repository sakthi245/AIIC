/* Mentor workspace logic: dedicated login, assigned queue, <15% AI check placeholder, approve/return */

(() => {
  let activeFilter = 'all';
  let mentor = IVPStore.getMentorSession();

  const loginView = document.getElementById('mentor-login-view');
  const dashView = document.getElementById('mentor-dashboard-view');
  const logoutBtn = document.getElementById('mentor-logout-btn');

  function init() {
    IVPStore.updateBadge();
    document.getElementById('mentor-login-form').addEventListener('submit', handleLogin);
    logoutBtn.addEventListener('click', handleLogout);
    document.getElementById('mentor-reset-btn').addEventListener('click', () => {
      if (confirm('Reset all preview applications and notification logs to default?')) {
        IVPStore.resetDemo();
        IVPStore.updateBadge();
        render();
        IVPStore.showToast('Preview data reset.', 'warn');
      }
    });

    document.querySelectorAll('#mentor-filters .chip').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter;
        document.querySelectorAll('#mentor-filters .chip').forEach(c => { c.classList.toggle('active', c === btn); c.setAttribute('aria-pressed', String(c === btn)); });
        renderList();
      });
    });

    if (mentor) enterDashboard(mentor);
  }

  function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('mentor-email').value.trim().toLowerCase();
    const pass = document.getElementById('mentor-pass').value;

    const found = IVPStore.MENTORS.find(m => m.email === email && m.pass === pass);
    if (!found) {
      IVPStore.showToast('Invalid mentor email or password.', 'fail');
      return;
    }

    mentor = found;
    IVPStore.setMentorSession(found);
    enterDashboard(found);
    IVPStore.showToast(`Signed in as ${IVPStore.escapeHtml(found.name)}.`, 'pass');
  }

  function enterDashboard(m) {
    loginView.classList.add('hidden');
    dashView.classList.remove('hidden');
    logoutBtn.classList.remove('hidden');
    document.getElementById('mentor-welcome').textContent = `Signed in as ${m.name} (${m.email})`;
    render();
  }

  function handleLogout() {
    mentor = null;
    IVPStore.setMentorSession(null);
    dashView.classList.add('hidden');
    loginView.classList.remove('hidden');
    logoutBtn.classList.add('hidden');
  }

  function getAssignedApps() {
    if (!mentor) return [];
    return IVPStore.getApps().filter(a => a.mentor === mentor.name);
  }

  function render() {
    renderStats();
    renderList();
  }

  function renderStats() {
    const apps = getAssignedApps();
    const pending = apps.filter(a => a.status === 'Pending Mentor Review').length;
    const verified = apps.filter(a => a.status === 'Mentor Verified' || a.status === 'Evaluated by Admin').length;
    const returned = apps.filter(a => a.status === 'Returned (High AI)' || a.status === 'Returned by Mentor').length;

    document.getElementById('mentor-stats').innerHTML = `
      <div class="stat-card"><div class="stat-label">Assigned</div><div class="stat-value tabular">${apps.length}</div></div>
      <div class="stat-card"><div class="stat-label">Pending review</div><div class="stat-value tabular">${pending}</div></div>
      <div class="stat-card"><div class="stat-label">Verified</div><div class="stat-value tabular">${verified}</div></div>
      <div class="stat-card"><div class="stat-label">Returned</div><div class="stat-value tabular">${returned}</div></div>
    `;
  }

  function renderList() {
    const container = document.getElementById('mentor-apps-list');
    let apps = getAssignedApps();

    if (activeFilter === 'pending') apps = apps.filter(a => a.status === 'Pending Mentor Review');
    if (activeFilter === 'verified') apps = apps.filter(a => a.status === 'Mentor Verified' || a.status === 'Evaluated by Admin');
    if (activeFilter === 'returned') apps = apps.filter(a => a.status === 'Returned (High AI)' || a.status === 'Returned by Mentor');

    if (apps.length === 0) {
      container.innerHTML = `<div class="card"><p class="card-sub">No applications in this view.</p></div>`;
      return;
    }

    container.innerHTML = apps.map(app => {
      const hasAi = typeof app.aiPercentage === 'number';
      const aiPassed = hasAi && app.aiPercentage < IVPStore.AI_THRESHOLD;
      const aiBadge = hasAi
        ? `<span class="badge ${aiPassed ? 'badge-pass' : 'badge-fail'} tabular">${app.aiPercentage}% AI ${aiPassed ? '· Pass (< 15%)' : '· Flagged (≥ 15%)'}</span>`
        : `<span class="badge badge-neutral">Awaiting LLM check</span>`;

      const canAct = app.status === 'Pending Mentor Review';

      return `
        <div class="app-card">
          <div class="app-card-top">
            <div>
              <div class="app-card-title">${IVPStore.escapeHtml(app.title)} — ${IVPStore.escapeHtml(app.product)}</div>
              <div class="app-meta">
                <span class="tabular">${IVPStore.escapeHtml(app.id)}</span>
                <span>${IVPStore.escapeHtml(app.name)} (${IVPStore.escapeHtml(app.institution)})</span>
                <span>${IVPStore.escapeHtml(app.voucher)}</span>
                <span>${IVPStore.escapeHtml(app.sector)}</span>
                <span class="tabular">${IVPStore.formatINR(app.totalCost)}</span>
              </div>
            </div>
            <span class="badge ${IVPStore.badgeClassFor(app.status)}">${IVPStore.escapeHtml(app.status)}</span>
          </div>

          <div class="ai-slot">
            <div><strong>AI Originality Check:</strong> ${IVPStore.escapeHtml(app.aiVerifiedAt || 'Placeholder — ready for LLM integration')}</div>
            ${aiBadge}
          </div>

          <p style="font-size:0.88rem;color:var(--ink-secondary);margin-bottom:14px;">
            <strong style="color:var(--ink);">Problem:</strong> ${IVPStore.escapeHtml(app.problem)}
          </p>

          ${canAct ? `
            <div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--radius-sm);padding:14px;margin-bottom:12px;">
              <div class="form-grid">
                <div class="form-group" style="margin-bottom:10px;">
                  <label>Simulated AI % (placeholder until LLM connects)</label>
                  <input type="number" class="tabular" id="ai-input-${app.id}" min="0" max="100" value="${hasAi ? app.aiPercentage : 10}">
                </div>
                <div class="form-group" style="margin-bottom:10px;">
                  <label>Mentor Digital Signature</label>
                  <input type="text" id="sign-input-${app.id}" value="${IVPStore.escapeHtml(mentor.name)}">
                </div>
              </div>
              <div class="form-group" style="margin-bottom:12px;">
                <label>Review note (optional)</label>
                <input type="text" id="note-input-${app.id}" placeholder="Feedback for applicant or admin">
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="window.__viewMentorApp('${app.id}')">Inspect full proposal</button>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-danger-outline btn-sm" onclick="window.__returnApp('${app.id}')">Return for revision</button>
                  <button type="button" class="btn btn-success btn-sm" onclick="window.__approveApp('${app.id}')">Approve &amp; forward to Admin</button>
                </div>
              </div>
            </div>
          ` : `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
              <span style="font-size:0.82rem;color:var(--ink-secondary);">
                <strong style="color:var(--ink);">Signed by:</strong> ${IVPStore.escapeHtml(app.mentorSignature || '—')}
                ${app.mentorNotes ? ` · ${IVPStore.escapeHtml(app.mentorNotes)}` : ''}
              </span>
              <button type="button" class="btn btn-secondary btn-sm" onclick="window.__viewMentorApp('${app.id}')">Inspect full proposal</button>
            </div>
          `}
        </div>
      `;
    }).join('');
  }

  window.__viewMentorApp = function (appId) {
    const app = IVPStore.getApps().find(a => a.id === appId);
    if (!app) return;
    document.getElementById('detail-modal-title').textContent = `${app.title} (${app.id})`;
    document.getElementById('detail-modal-body').innerHTML = IVPStore.renderDetailBody(app);
    document.getElementById('detail-modal').classList.remove('hidden');
  };

  window.__approveApp = function (appId) {
    const aiVal = parseInt(document.getElementById(`ai-input-${appId}`).value, 10);
    const sign = document.getElementById(`sign-input-${appId}`).value.trim();
    const note = document.getElementById(`note-input-${appId}`).value.trim();

    if (Number.isNaN(aiVal) || aiVal < 0 || aiVal > 100) {
      IVPStore.showToast('Enter a valid AI percentage between 0 and 100.', 'fail');
      return;
    }

    const apps = IVPStore.getApps();
    const app = apps.find(a => a.id === appId);
    if (!app) return;

    app.aiPercentage = aiVal;

    if (aiVal >= IVPStore.AI_THRESHOLD) {
      app.status = 'Returned (High AI)';
      app.aiVerifiedAt = `Flagged by placeholder check (>= ${IVPStore.AI_THRESHOLD}%)`;
      app.mentorSignature = 'Returned automatically — exceeds 15% AI limit';
      app.mentorNotes = note || `AI content measured ${aiVal}% (must be strictly under ${IVPStore.AI_THRESHOLD}%). Please revise and resubmit.`;
      IVPStore.saveApps(apps);
      IVPStore.logEmail(
        app.email,
        `${app.id} Returned — AI Content (${aiVal}%)`,
        app.mentorNotes,
        'fail'
      );
      render();
      return;
    }

    if (!sign) {
      IVPStore.showToast('Enter your signature before approving.', 'warn');
      return;
    }

    app.status = 'Mentor Verified';
    app.aiVerifiedAt = `Passed placeholder check (< ${IVPStore.AI_THRESHOLD}%)`;
    app.mentorSignature = sign;
    app.mentorNotes = note || 'Approved by mentor and forwarded for Admin evaluation.';
    IVPStore.saveApps(apps);

    IVPStore.logEmail(
      app.email,
      `${app.id} Approved by Mentor`,
      `"${app.title}" passed screening (${aiVal}% AI) and was approved by ${sign}. Forwarded to Admin for scoring.`,
      'pass'
    );
    IVPStore.logEmail(
      IVPStore.ADMIN.email,
      `Ready for Scoring: ${app.id}`,
      `"${app.title}" has been approved by ${sign} (${aiVal}% AI) and is ready for evaluation marks.`,
      'info'
    );

    render();
  };

  window.__returnApp = function (appId) {
    const note = document.getElementById(`note-input-${appId}`).value.trim() || 'Returned by mentor for additional clarity and revision.';
    const apps = IVPStore.getApps();
    const app = apps.find(a => a.id === appId);
    if (!app) return;

    app.status = 'Returned by Mentor';
    app.mentorSignature = mentor.name;
    app.mentorNotes = note;
    IVPStore.saveApps(apps);

    IVPStore.logEmail(app.email, `${app.id} Returned for Revision`, note, 'warn');
    render();
  };

  init();
})();
