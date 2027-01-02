/* Mentor workspace logic: dedicated login, assigned queue, <15% AI check placeholder, approve/return
 * Phase 2: All data operations go through the FastAPI backend via IVPStore API client.
 */

(() => {
  let activeFilter = 'all';
  let mentor = IVPStore.getMentorSession();

  const loginView = document.getElementById('mentor-login-view');
  const dashView = document.getElementById('mentor-dashboard-view');
  const logoutBtn = document.getElementById('mentor-logout-btn');

  async function init() {
    IVPStore.initLampToggle();
    IVPStore.updateBadge();
    document.getElementById('mentor-login-form').addEventListener('submit', handleLogin);
    logoutBtn.addEventListener('click', handleLogout);
    document.getElementById('mentor-reset-btn').addEventListener('click', async () => {
      if (confirm('Reset all preview applications and notification logs to default?')) {
        IVPStore.showToast('Reset not available in backend mode. Data persists on server.', 'info');
      }
    });

    document.querySelectorAll('#mentor-filters .chip').forEach(btn => {
      btn.addEventListener('click', async () => {
        activeFilter = btn.dataset.filter;
        document.querySelectorAll('#mentor-filters .chip').forEach(c => {
          c.classList.toggle('active', c === btn);
          c.setAttribute('aria-pressed', String(c === btn));
        });
        await renderList();
      });
    });

    if (mentor) await enterDashboard(mentor);
  }

  async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('mentor-email').value.trim().toLowerCase();
    const pass = document.getElementById('mentor-pass').value;

    try {
      const data = await IVPStore.mentorLogin({ email, password: pass });
      mentor = { token: data.access_token, name: data.name, email: data.email };
      IVPStore.setMentorSession(mentor);
      await enterDashboard(mentor);
      IVPStore.showToast(`Signed in as ${IVPStore.escapeHtml(data.name)}.`, 'pass');
    } catch (err) {
      IVPStore.showToast(err.message || 'Invalid mentor email or password.', 'fail');
    }
  }

  async function enterDashboard(m) {
    loginView.classList.add('hidden');
    dashView.classList.remove('hidden');
    logoutBtn.classList.remove('hidden');
    document.getElementById('mentor-welcome').textContent = `Signed in as ${m.name} (${m.email})`;
    await render();
  }

  function handleLogout() {
    mentor = null;
    IVPStore.setMentorSession(null);
    IVPStore.setToken(null);
    dashView.classList.add('hidden');
    loginView.classList.remove('hidden');
    logoutBtn.classList.add('hidden');
  }

  async function getAssignedApps() {
    if (!mentor) return [];
    const apps = await IVPStore.getApps('mentor');
    return apps.filter(a => a.mentor === mentor.name);
  }

  async function render() {
    await renderStats();
    await renderList();
  }

  async function renderStats() {
    const apps = await getAssignedApps();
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

  async function renderList() {
    const container = document.getElementById('mentor-apps-list');
    let apps = await getAssignedApps();

    if (activeFilter === 'pending') apps = apps.filter(a => a.status === 'Pending Mentor Review');
    if (activeFilter === 'verified') apps = apps.filter(a => a.status === 'Mentor Verified' || a.status === 'Evaluated by Admin');
    if (activeFilter === 'returned') apps = apps.filter(a => a.status === 'Returned (High AI)' || a.status === 'Returned by Mentor');

    if (apps.length === 0) {
      container.innerHTML = `<div class="card"><p class="card-sub">No applications in this view.</p></div>`;
      return;
    }

    container.innerHTML = apps.map(app => {
      const hasAi = typeof app.ai_percentage === 'number';
      const aiPassed = hasAi && app.ai_percentage < IVPStore.AI_THRESHOLD;
      const aiBadge = hasAi
        ? `<span class="badge ${aiPassed ? 'badge-pass' : 'badge-fail'} tabular">${app.ai_percentage}% AI ${aiPassed ? '· Pass (< 15%)' : '· Flagged (≥ 15%)'}</span>`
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
                <span>${IVPStore.getVoucherLabel(app.voucher)}</span>
                <span>${IVPStore.escapeHtml(app.sector)}</span>
                <span class="tabular">${IVPStore.formatINR(app.total_cost)}</span>
              </div>
            </div>
            <span class="badge ${IVPStore.badgeClassFor(app.status)}">${IVPStore.escapeHtml(app.status)}</span>
          </div>

          <div class="ai-slot">
            <div><strong>AI Originality Check:</strong> ${IVPStore.escapeHtml(app.ai_verified_at || 'Placeholder — ready for LLM integration')}</div>
            ${aiBadge}
          </div>

          <p class="problem-text">
            <strong>Problem:</strong> ${IVPStore.escapeHtml(app.problem)}
          </p>

          ${canAct ? `
            <div class="review-panel">
              <div class="form-grid">
                <div class="form-group form-group-tight">
                  <label>AI Content % (0-100)</label>
                  <input type="number" class="tabular" id="ai-input-${app.id}" min="0" max="100" value="${hasAi ? app.ai_percentage : 10}">
                </div>
                <div class="form-group form-group-tight">
                  <label>Mentor Digital Signature</label>
                  <input type="text" id="sign-input-${app.id}" value="${IVPStore.escapeHtml(mentor.name)}">
                </div>
              </div>
              <div class="form-group form-group-tight-12">
                <label>Review note (optional)</label>
                <input type="text" id="note-input-${app.id}" placeholder="Feedback for applicant or admin">
              </div>
              <div class="card-actions">
                <button type="button" class="btn btn-secondary btn-sm" onclick="window.__viewMentorApp('${app.id}')">Inspect full proposal</button>
                <div class="card-actions-end">
                  <button type="button" class="btn btn-danger-outline btn-sm" onclick="window.__returnApp('${app.id}')">Return for revision</button>
                  <button type="button" class="btn btn-success btn-sm" onclick="window.__approveApp('${app.id}')">Approve &amp; forward to Admin</button>
                </div>
              </div>
            </div>
          ` : `
            <div class="card-actions">
              <span class="signed-by">
                <strong>Signed by:</strong> ${IVPStore.escapeHtml(app.mentor_signature || '—')}
                ${app.mentor_notes ? ` · ${IVPStore.escapeHtml(app.mentor_notes)}` : ''}
              </span>
              <button type="button" class="btn btn-secondary btn-sm" onclick="window.__viewMentorApp('${app.id}')">Inspect full proposal</button>
            </div>
          `}
        </div>
      `;
    }).join('');
  }

  window.__viewMentorApp = async function (appId) {
    const app = await IVPStore.getApplication(appId);
    if (!app) return;
    document.getElementById('detail-modal-title').textContent = `${app.title} (${app.id})`;
    document.getElementById('detail-modal-body').innerHTML = IVPStore.renderDetailBody(app);
    document.getElementById('detail-modal').classList.remove('hidden');
  };

  window.__approveApp = async function (appId) {
    const aiVal = parseInt(document.getElementById(`ai-input-${appId}`).value, 10);
    const sign = document.getElementById(`sign-input-${appId}`).value.trim();
    const note = document.getElementById(`note-input-${appId}`).value.trim();

    if (Number.isNaN(aiVal) || aiVal < 0 || aiVal > 100) {
      IVPStore.showToast('Enter a valid AI percentage between 0 and 100.', 'fail');
      return;
    }

    try {
      await IVPStore.mentorApprove(appId, sign, note);
      IVPStore.showToast('Application approved and forwarded to Admin.', 'pass');
      await render();
    } catch (err) {
      IVPStore.showToast(err.message || 'Approval failed. Please try again.', 'fail');
      console.error('Approve error:', err);
    }
  };

  window.__returnApp = async function (appId) {
    const note = document.getElementById(`note-input-${appId}`).value.trim() || 'Returned by mentor for additional clarity and revision.';

    try {
      await IVPStore.mentorReturn(appId, note);
      IVPStore.showToast('Application returned for revision.', 'warn');
      await render();
    } catch (err) {
      IVPStore.showToast(err.message || 'Return failed. Please try again.', 'fail');
      console.error('Return error:', err);
    }
  };

  init();
})();