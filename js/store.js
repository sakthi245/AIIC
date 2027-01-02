/* AIIC IVP Portal — Shared API Client (Phase 2)
 * Replaces localStorage with FastAPI backend at http://localhost:8000
 * Same interface as the old IVPStore so applicant.js, mentor.js, admin.js work unchanged.
 */

const API_BASE = 'http://localhost:8000';

const IVPStore = (() => {
  const AI_THRESHOLD = 15; // Must be strictly less than 15%

  const VOUCHER_DETAILS = {
    'Voucher A': { label: 'Idea to Prototype', price: 300000 },
    'Voucher B': { label: 'Prototype to Market', price: 700000 },
  };

  function getVoucherLabel(voucher) {
    const d = VOUCHER_DETAILS[voucher];
    if (!d) return voucher;
    return `${voucher} — ${d.label} (₹${d.price.toLocaleString('en-IN')})`;
  }

  const MENTORS = [
    { email: 'rajesh@aiic.org', name: 'Dr. Rajesh (Tech & AI)' },
    { email: 'priya@aiic.org', name: 'Ms. Priya (Agri & Biotech)' },
    { email: 'karthik@aiic.org', name: 'Mr. Karthik (Hardware & IoT)' },
  ];

  const ADMIN = { email: 'admin@aiic.org', name: 'AIIC Evaluation Admin' };

  const MILESTONE_LABELS = [
    { id: 'ms-rd', label: 'R&D, Design Studies / Outsourcing Charges, Consultancy, Engineering Design Work' },
    { id: 'ms-raw', label: 'Raw materials / Consumables / Spares' },
    { id: 'ms-fab', label: 'Fabrication / Manufacturing charges for PoC & Prototype Development' },
    { id: 'ms-ipr', label: 'Intellectual Property Rights / Patent Filing' },
    { id: 'ms-market', label: 'Market Research / Testing and Validation / Laboratory Verification / Certification' },
    { id: 'ms-feasibility', label: 'Feasibility Studies / Material Studies / Commercialisation Support Services / Consulting / Market Entry Support' },
  ];

  /* ---------- API Helper ---------- */

  async function apiRequest(path, options = {}) {
    const url = API_BASE + path;
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    const token = localStorage.getItem('ivp_token');
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
      let errMsg = `Request failed: ${res.status}`;
      try {
        const err = await res.json();
        errMsg = err.detail || errMsg;
      } catch {}
      throw new Error(errMsg);
    }
    return res.json();
  }

  function getToken() {
    return localStorage.getItem('ivp_token');
  }

  function setToken(token) {
    if (token) localStorage.setItem('ivp_token', token);
    else localStorage.removeItem('ivp_token');
  }

  /* ---------- Auth ---------- */

  async function applicantRegister(reg) {
    return apiRequest('/auth/applicant/register', {
      method: 'POST',
      body: JSON.stringify(reg),
    });
  }

  async function applicantVerifyOTP(otpData) {
    const data = await apiRequest('/auth/applicant/verify-otp', {
      method: 'POST',
      body: JSON.stringify(otpData),
    });
    if (data.access_token) setToken(data.access_token);
    return data;
  }

  async function mentorLogin(login) {
    const data = await apiRequest('/auth/mentor/login', {
      method: 'POST',
      body: JSON.stringify(login),
    });
    if (data.access_token) {
      setToken(data.access_token);
      localStorage.setItem('ivp_mentor_name', data.name);
      localStorage.setItem('ivp_mentor_email', data.email);
    }
    return data;
  }

  async function adminLogin(login) {
    const data = await apiRequest('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify(login),
    });
    if (data.access_token) {
      setToken(data.access_token);
      localStorage.setItem('ivp_admin_name', data.name);
      localStorage.setItem('ivp_admin_email', data.email);
    }
    return data;
  }

  async function applicantLogout() {
    setToken();
    localStorage.removeItem('ivp_applicant_name');
    localStorage.setItem('ivp_logout_time', Date.now());
  }

  function getApplicantSession() {
    const token = getToken();
    const name = localStorage.getItem('ivp_applicant_name');
    const email = localStorage.getItem('ivp_applicant_email');
    return token && name && email ? { token, name, email } : null;
  }

  function setApplicantSession(u) {
    if (u) {
      if (u.token) setToken(u.token);
      if (u.name) localStorage.setItem('ivp_applicant_name', u.name);
      if (u.email) localStorage.setItem('ivp_applicant_email', u.email);
    } else {
      setToken();
      localStorage.removeItem('ivp_applicant_name');
      localStorage.removeItem('ivp_applicant_email');
    }
  }

  function getMentorSession() {
    const token = getToken();
    const name = localStorage.getItem('ivp_mentor_name');
    const email = localStorage.getItem('ivp_mentor_email');
    return token && name && email ? { token, name, email } : null;
  }

  function setMentorSession(m) {
    if (m) {
      if (m.token) setToken(m.token);
      if (m.name) localStorage.setItem('ivp_mentor_name', m.name);
      if (m.email) localStorage.setItem('ivp_mentor_email', m.email);
    } else {
      setToken();
      localStorage.removeItem('ivp_mentor_name');
      localStorage.removeItem('ivp_mentor_email');
    }
  }

  function getAdminSession() {
    const token = getToken();
    const name = localStorage.getItem('ivp_admin_name');
    const email = localStorage.getItem('ivp_admin_email');
    return token && name && email ? { token, name, email } : null;
  }

  function setAdminSession(a) {
    if (a) {
      if (a.token) setToken(a.token);
      if (a.name) localStorage.setItem('ivp_admin_name', a.name);
      if (a.email) localStorage.setItem('ivp_admin_email', a.email);
    } else {
      setToken();
      localStorage.removeItem('ivp_admin_name');
      localStorage.removeItem('ivp_admin_email');
    }
  }

  /* ---------- Applications ---------- */

  async function getApps(role = null) {
    const applicant = getApplicantSession();
    const mentor = getMentorSession();
    const admin = getAdminSession();

    // Check admin first — admin can see all applications
    if (role === 'admin' || (role === null && admin)) {
      try {
        return await apiRequest('/admin/applications');
      } catch (err) {
        IVPStore.showToast('Could not load applications from server. Using local data.', 'warn');
        return [];
      }
    }
    // Check mentor next — mentor sees only assigned applications
    if (role === 'mentor' || (role === null && mentor)) {
      try {
        return await apiRequest('/mentor/applications');
      } catch (err) {
        IVPStore.showToast('Could not load applications from server. Using local data.', 'warn');
        return [];
      }
    }
    if (role === 'applicant' || (role === null && applicant)) {
      try {
        return await apiRequest('/applicant/applications');
      } catch (err) {
        IVPStore.showToast('Could not load applications from server. Using local data.', 'warn');
        return [];
      }
    }
    return [];
  }

  async function createApplication(appData) {
    return apiRequest('/applicant/applications', {
      method: 'POST',
      body: JSON.stringify(appData),
    });
  }

  async function getApplication(appId) {
    return apiRequest(`/applications/${appId}`);
  }

  async function mentorApprove(appId, signature, notes) {
    const formData = new FormData();
    formData.append('signature', signature);
    formData.append('notes', notes || '');
    const res = await fetch(API_BASE + `/mentor/applications/${appId}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` },
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || `Request failed: ${res.status}`);
    }
    return res.json();
  }

  async function mentorReturn(appId, notes) {
    const formData = new FormData();
    formData.append('notes', notes);
    const res = await fetch(API_BASE + `/mentor/applications/${appId}/return`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` },
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || `Request failed: ${res.status}`);
    }
    return res.json();
  }

  async function adminSaveMarks(appId, marks) {
    return apiRequest(`/admin/applications/${appId}/marks`, {
      method: 'POST',
      body: JSON.stringify(marks),
    });
  }

  /* ---------- Documents ---------- */

  async function uploadDocument(appId, fieldName, file) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(API_BASE + `/applicant/applications/${appId}/documents/${fieldName}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` },
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || `Request failed: ${res.status}`);
    }
    return res.json();
  }

  async function downloadDocument(appId, fieldName) {
    const res = await fetch(API_BASE + `/applicant/applications/${appId}/documents/${fieldName}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (!res.ok) throw new Error('Document not found');
    return res.blob();
  }

  /* ---------- Emails ---------- */

  async function getEmails() {
    return apiRequest('/emails');
  }

  /* ---------- localStorage-only utilities (UI, drafts, theme) ---------- */

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(val) {
    const n = Number(val);
    if (!Number.isFinite(n)) return '—';
    return '₹' + n.toLocaleString('en-IN');
  }

  function badgeClassFor(status) {
    if (status === 'Returned (High AI)' || status === 'Returned by Mentor') return 'badge-fail';
    if (status === 'Mentor Verified') return 'badge-pass';
    if (status === 'Evaluated by Admin') return 'badge-info';
    return 'badge-warn';
  }

  function showToast(html, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = html;
    container.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  function updateBadge() {
    const badge = document.getElementById('notif-badge');
    if (!badge) return;
    // Badge count from localStorage email log fallback
    try {
      const emails = JSON.parse(localStorage.getItem('aiic_ivp_emails_v2') || '[]');
      badge.textContent = emails.length;
    } catch {
      badge.textContent = '0';
    }
  }

  function openInbox() {
    const modal = document.getElementById('inbox-modal');
    const list = document.getElementById('inbox-list');
    if (!modal || !list) return;
    // Try backend first, fall back to localStorage
    getEmails()
      .then((emails) => {
        if (emails.length === 0) {
          list.innerHTML = '<p class="card-sub">No notifications logged yet.</p>';
        } else {
          list.innerHTML = emails
            .map(
              (e) => `
              <div class="email-entry">
                <div class="meta">
                  <span><strong>To:</strong> ${escapeHtml(e.to)}</span>
                  <span>${escapeHtml(e.time)}</span>
                </div>
                <div class="subj">${escapeHtml(e.subject)}</div>
                <p>${escapeHtml(e.body)}</p>
              </div>
            `
            )
            .join('');
        }
      })
      .catch(() => {
        const emails = JSON.parse(localStorage.getItem('aiic_ivp_emails_v2') || '[]');
        if (emails.length === 0) {
          list.innerHTML = '<p class="card-sub">No notifications logged yet.</p>';
        } else {
          list.innerHTML = emails
            .map(
              (e) => `
              <div class="email-entry">
                <div class="meta">
                  <span><strong>To:</strong> ${escapeHtml(e.to)}</span>
                  <span>${escapeHtml(e.time)}</span>
                </div>
                <div class="subj">${escapeHtml(e.subject)}</div>
                <p>${escapeHtml(e.body)}</p>
              </div>
            `
            )
            .join('');
        }
      });
    modal.classList.remove('hidden');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  function renderDetailBody(app) {
    const msRows = MILESTONE_LABELS.map((m) => {
      const val = (app.milestones && app.milestones[m.id]) || '—';
      return `<tr><td>${escapeHtml(m.label)}</td><td>${escapeHtml(val)}</td></tr>`;
    }).join('');

    const docs = app.documents || {};
    return `
      <div class="detail-block">
        <h4>Applicant & Venture</h4>
        <div class="summary-grid summary-gap">
          <div class="summary-cell"><div class="s-label">Application ID</div><div class="s-val tabular">${escapeHtml(app.id)}</div></div>
          <div class="summary-cell"><div class="s-label">Status</div><div class="s-val"><span class="badge ${badgeClassFor(app.status)}">${escapeHtml(app.status)}</span></div></div>
          <div class="summary-cell"><div class="s-label">Applicant</div><div class="s-val">${escapeHtml(app.name)}</div></div>
          <div class="summary-cell"><div class="s-label">Institution</div><div class="s-val">${escapeHtml(app.institution)}</div></div>
          <div class="summary-cell"><div class="s-label">Email</div><div class="s-val">${escapeHtml(app.email)}</div></div>
          <div class="summary-cell"><div class="s-label">Contact</div><div class="s-val tabular">${escapeHtml(app.phone)}</div></div>
          <div class="summary-cell"><div class="s-label">Voucher / Scheme</div><div class="s-val">${getVoucherLabel(app.voucher)} — ${escapeHtml(app.scheme || 'IVP')}</div></div>
          <div class="summary-cell"><div class="s-label">Sector / Sub-sector</div><div class="s-val">${escapeHtml(app.sector)} / ${escapeHtml(app.subsector)}</div></div>
          <div class="summary-cell"><div class="s-label">Invention Type</div><div class="s-val">${escapeHtml(app.invention_type || '—')}</div></div>
          <div class="summary-cell"><div class="s-label">Total Project Cost</div><div class="s-val tabular">${formatINR(app.total_cost)}</div></div>
        </div>
      </div>

      <div class="detail-block">
        <h4>Problem Statement</h4>
        <p>${escapeHtml(app.problem)}</p>
      </div>
      <div class="detail-block">
        <h4>Solution Proposed</h4>
        <p>${escapeHtml(app.solution)}</p>
      </div>
      <div class="detail-block">
        <h4>Detailed Product & Services Description</h4>
        <p>${escapeHtml(app.description)}</p>
      </div>
      <div class="detail-block">
        <h4>Scope, Need & Advantages</h4>
        <p><strong>Scope:</strong> ${escapeHtml(app.scope || '—')}
<strong>Need:</strong> ${escapeHtml(app.need || '—')}
<strong>Competitive / Technical Advantage:</strong> ${escapeHtml(app.advantage || '—')}
<strong>Social & Environmental Impact:</strong> ${escapeHtml(app.impact || '—')}
<strong>Collaboration:</strong> ${escapeHtml(app.collaboration || 'None')}
<strong>Tangible Benefits:</strong> ${escapeHtml(app.benefits || '—')}
<strong>Price Advantage:</strong> ${escapeHtml(app.price_advantage || '—')}</p>
      </div>

      <div class="detail-block">
        <h4>Project Milestones</h4>
        <div class="table-wrap detail-gap">
          <table class="data-table">
            <thead><tr><th>Activity</th><th>Amount / Details</th></tr></thead>
            <tbody>${msRows}</tbody>
          </table>
        </div>
      </div>

      <div class="detail-block">
        <h4>Uploaded Documents</h4>
        <div class="summary-grid summary-gap">
          <div class="summary-cell"><div class="s-label">Aadhaar Card</div><div class="s-val">${escapeHtml(docs.aadhaar || '—')}</div></div>
          <div class="summary-cell"><div class="s-label">Pitch Deck (PPT)</div><div class="s-val">${escapeHtml(docs.ppt || '—')}</div></div>
          <div class="summary-cell"><div class="s-label">Prototype Model</div><div class="s-val">${escapeHtml(docs.prototype || '—')}</div></div>
          <div class="summary-cell"><div class="s-label">Testing Report</div><div class="s-val">${escapeHtml(docs.testing || '—')}</div></div>
          <div class="summary-cell"><div class="s-label">MSME Certificate</div><div class="s-val">${escapeHtml(docs.msme || '—')}</div></div>
        </div>
      </div>

      <div class="detail-block">
        <h4>AI Originality Check</h4>
        <div class="summary-grid summary-gap">
          <div class="summary-cell"><div class="s-label">AI Percentage</div><div class="s-val tabular">${typeof app.ai_percentage === 'number' ? app.ai_percentage + '%' : 'Not yet checked'}</div></div>
          <div class="summary-cell"><div class="s-label">Check Status</div><div class="s-val"><span class="badge ${app.ai_check_status === 'pass' ? 'badge-pass' : app.ai_check_status === 'flag' ? 'badge-fail' : 'badge-neutral'}">${escapeHtml(app.ai_check_status || 'pending')}</span></div></div>
          <div class="summary-cell"><div class="s-label">Threshold</div><div class="s-val">< 15%</div></div>
          <div class="summary-cell"><div class="s-label">Last Checked</div><div class="s-val">${escapeHtml(app.ai_verified_at || '—')}</div></div>
        </div>
        ${app.ai_check_status === 'flag'
          ? '<p style="margin-top:8px;"><strong>⚠️ Flagged:</strong> AI content exceeds 15% threshold. Use "Re-run AI Check" after revising your proposal, or contact admin for escalation.</p>'
          : ''}
      </div>
    `;
  }

  /* ---------- Drafts (localStorage only) ---------- */

  function saveDraft(email, data) {
    localStorage.setItem('aiic_ivp_draft_v2_' + email, JSON.stringify(data));
  }

  function getDraft(email) {
    try {
      return JSON.parse(localStorage.getItem('aiic_ivp_draft_v2_' + email) || 'null');
    } catch {
      return null;
    }
  }

  function clearDraft(email) {
    localStorage.removeItem('aiic_ivp_draft_v2_' + email);
  }

  /* ---------- Theme (lamp toggle) ---------- */

  function getTheme() {
    try {
      return localStorage.getItem('aiic_ivp_theme_v2') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  function setTheme(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.classList.toggle('theme-dark', next === 'dark');
    document.documentElement.classList.toggle('theme-light', next === 'light');
    try {
      localStorage.setItem('aiic_ivp_theme_v2', next);
    } catch {}
    document.querySelectorAll('.lamp-knob').forEach((knob) => {
      knob.setAttribute('aria-pressed', String(next === 'dark'));
      knob.setAttribute(
        'aria-label',
        next === 'light'
          ? 'Light mode on, lamp off. Activate to switch to dark mode and light the lamp.'
          : 'Dark mode on, lamp lit. Activate to switch to light mode and turn the lamp off.'
      );
    });
    return next;
  }

  function applyTheme() {
    return setTheme(getTheme());
  }

  function toggleTheme() {
    return setTheme(getTheme() === 'dark' ? 'light' : 'dark');
  }

  function initLampToggle() {
    applyTheme();
    document.querySelectorAll('.lamp-knob').forEach((knob) => {
      const pull = () => {
        const lamp = knob.closest('.theme-lamp');
        if (lamp) {
          lamp.classList.remove('pulling');
          void lamp.offsetWidth;
          lamp.classList.add('pulling');
          setTimeout(() => lamp.classList.remove('pulling'), 720);
        }
        toggleTheme();
      };
      knob.addEventListener('click', pull);
      knob.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          pull();
        }
      });
    });
  }

  async function getAiCheck(appId) {
    return apiRequest(`/ai-check/${appId}`);
  }

  async function reRunAiCheck(appId) {
    return apiRequest(`/ai-check/re-run/${appId}`, { method: 'POST', body: JSON.stringify({ force_layer2: false }) });
  }

  async function escalateAiCheck(appId, reviewerNotes, overrideVerdict) {
    return apiRequest(`/ai-check/escalate/${appId}`, {
      method: 'POST',
      body: JSON.stringify({ reviewer_notes: reviewerNotes, override_verdict: overrideVerdict }),
    });
  }

  return {
    AI_THRESHOLD,
    MENTORS,
    ADMIN,
    MILESTONE_LABELS,
    getVoucherLabel,
    getApps,
    createApplication,
    getApplication,
    mentorApprove,
    mentorReturn,
    adminSaveMarks,
    uploadDocument,
    downloadDocument,
    getEmails,
    escapeHtml,
    formatINR,
    badgeClassFor,
    showToast,
    updateBadge,
    openInbox,
    closeModal,
    renderDetailBody,
    saveDraft,
    getDraft,
    clearDraft,
    getApplicantSession,
    setApplicantSession,
    getMentorSession,
    setMentorSession,
    getAdminSession,
    setAdminSession,
    getTheme,
    setTheme,
    applyTheme,
    toggleTheme,
    initLampToggle,
    getAiCheck,
    reRunAiCheck,
    escalateAiCheck,
    applicantRegister,
    applicantVerifyOTP,
    mentorLogin,
    adminLogin,
    applicantLogout,
  };
})();
