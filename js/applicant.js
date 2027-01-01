/* Applicant-only portal logic: OTP verification, 5-step wizard, draft saving, and personal status tracker */

(() => {
  const TOTAL_STEPS = 5;
  let currentStep = 1;
  let generatedOTP = null;
  let pendingUser = null;
  let currentUser = IVPStore.getApplicantSession();
  let editingAppId = null; // set when re-opening a returned application for revision

  const authView = document.getElementById('auth-view');
  const statusView = document.getElementById('status-view');
  const wizardView = document.getElementById('wizard-view');
  const logoutBtn = document.getElementById('applicant-logout-btn');
  const prevBtn = document.getElementById('prev-step-btn');
  const nextBtn = document.getElementById('next-step-btn');
  const submitBtn = document.getElementById('submit-app-btn');
  const backToStatusBtn = document.getElementById('back-to-status-btn');

  const FIELD_IDS = [
    'app-institution', 'app-center', 'app-mentor', 'app-title', 'app-product',
    'app-voucher', 'app-sector', 'app-subsector', 'app-invention-type',
    'app-problem', 'app-solution', 'app-description', 'app-scope', 'app-need',
    'app-advantage', 'app-impact', 'app-collaboration', 'app-benefits',
    'app-price-adv', 'app-total-cost',
    'ms-rd', 'ms-raw', 'ms-fab', 'ms-ipr', 'ms-market', 'ms-feasibility'
  ];

  function init() {
    document.getElementById('auth-form').addEventListener('submit', handleAuth);
    document.getElementById('otp-form').addEventListener('submit', handleOtpVerify);
    document.getElementById('ivp-form').addEventListener('submit', handleSubmit);
    logoutBtn.addEventListener('click', handleLogout);
    prevBtn.addEventListener('click', () => goToStep(currentStep - 1));
    nextBtn.addEventListener('click', handleNext);
    document.getElementById('save-draft-btn').addEventListener('click', saveDraft);
    document.getElementById('new-app-btn').addEventListener('click', () => openWizard());
    backToStatusBtn.addEventListener('click', () => showStatusView());

    document.querySelectorAll('.step-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.step);
        if (target <= currentStep || validateStep(currentStep, true)) {
          goToStep(target);
        }
      });
    });

    if (currentUser) {
      enterPortal(currentUser);
    }
  }

  function handleAuth(e) {
    e.preventDefault();
    const name = document.getElementById('login-name').value.trim();
    const phone = document.getElementById('login-phone').value.trim();
    const email = document.getElementById('login-email').value.trim().toLowerCase();

    if (!name || !phone || !email) {
      IVPStore.showToast('Please enter your name, contact number, and email.', 'fail');
      return;
    }

    const users = IVPStore.getUsers();
    const existing = users.find(u => u.email === email && u.phone === phone);

    if (existing) {
      currentUser = existing;
      IVPStore.setApplicantSession(existing);
      enterPortal(existing);
      IVPStore.showToast(`Welcome back, ${IVPStore.escapeHtml(existing.name)}.`, 'pass');
      return;
    }

    pendingUser = { name, phone, email };
    generatedOTP = String(Math.floor(100000 + Math.random() * 900000));
    document.getElementById('otp-message').innerHTML =
      `Preview verification code for <strong>${IVPStore.escapeHtml(email)}</strong>: <strong class="tabular">${generatedOTP}</strong>`;
    document.getElementById('otp-area').classList.remove('hidden');
    IVPStore.showToast('Verification code generated.', 'info');
  }

  function handleOtpVerify(e) {
    e.preventDefault();
    const code = document.getElementById('otp-code').value.trim();
    if (!generatedOTP || code !== generatedOTP) {
      IVPStore.showToast('Invalid verification code. Please try again.', 'fail');
      return;
    }

    const users = IVPStore.getUsers();
    users.push(pendingUser);
    IVPStore.saveUsers(users);

    currentUser = pendingUser;
    IVPStore.setApplicantSession(currentUser);
    pendingUser = null;
    generatedOTP = null;

    enterPortal(currentUser);
    IVPStore.showToast('Account verified. Ready to complete your IVP application.', 'pass');
  }

  function enterPortal(user) {
    authView.classList.add('hidden');
    logoutBtn.classList.remove('hidden');

    document.getElementById('app-name').value = user.name;
    document.getElementById('app-phone').value = user.phone;
    document.getElementById('app-email').value = user.email;
    document.getElementById('applicant-welcome').textContent =
      `Signed in as ${user.name} (${user.email})`;

    const myApps = getMyApps();
    if (myApps.length > 0) {
      showStatusView();
    } else {
      openWizard();
    }
  }

  function handleLogout() {
    currentUser = null;
    IVPStore.setApplicantSession(null);
    authView.classList.remove('hidden');
    statusView.classList.add('hidden');
    wizardView.classList.add('hidden');
    logoutBtn.classList.add('hidden');
    document.getElementById('otp-area').classList.add('hidden');
    document.getElementById('otp-code').value = '';
  }

  function getMyApps() {
    if (!currentUser) return [];
    return IVPStore.getApps().filter(a => a.email.toLowerCase() === currentUser.email.toLowerCase());
  }

  function showStatusView() {
    wizardView.classList.add('hidden');
    statusView.classList.remove('hidden');
    renderMyApps();
  }

  function openWizard() {
    editingAppId = null;
    document.getElementById('submit-app-btn').textContent = 'Submit IVP Application';
    statusView.classList.add('hidden');
    wizardView.classList.remove('hidden');
    backToStatusBtn.classList.toggle('hidden', getMyApps().length === 0);
    loadDraft();
    goToStep(1);
  }

  function resetWizardForm() {
    document.getElementById('ivp-form').reset();
    document.getElementById('app-name').value = currentUser.name;
    document.getElementById('app-phone').value = currentUser.phone;
    document.getElementById('app-email').value = currentUser.email;
    document.getElementById('app-center').value = 'Arifa Innovation & Incubation Council';
    document.getElementById('app-scheme').value = 'IVP (Innovation Voucher Programme)';
    document.querySelectorAll('.file-existing').forEach(el => el.remove());
  }

  // Re-open a returned application with its saved values so the applicant can revise and resubmit.
  window.__editApp = function (appId) {
    const app = IVPStore.getApps().find(a => a.id === appId);
    if (!app) return;
    editingAppId = appId;
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };
    set('app-institution', app.institution);
    set('app-center', app.center);
    set('app-mentor', app.mentor);
    set('app-title', app.title);
    set('app-product', app.product);
    set('app-voucher', app.voucher);
    set('app-sector', app.sector);
    set('app-subsector', app.subsector);
    set('app-invention-type', app.inventionType);
    set('app-problem', app.problem);
    set('app-solution', app.solution);
    set('app-description', app.description);
    set('app-scope', app.scope);
    set('app-need', app.need);
    set('app-advantage', app.advantage);
    set('app-impact', app.impact);
    set('app-collaboration', app.collaboration);
    set('app-benefits', app.benefits);
    set('app-price-adv', app.priceAdv);
    set('app-total-cost', app.totalCost);
    IVPStore.MILESTONE_LABELS.forEach(m => set(m.id, app.milestones && app.milestones[m.id]));
    // Show previously uploaded filenames; a new selection replaces the name on submit.
    const docMap = { 'doc-aadhaar': app.documents?.aadhaar, 'doc-ppt': app.documents?.ppt, 'doc-prototype': app.documents?.prototype, 'doc-testing': app.documents?.testing, 'doc-msme': app.documents?.msme };
    Object.entries(docMap).forEach(([id, name]) => {
      const el = document.getElementById(id);
      if (!el || !name) return;
      const note = document.createElement('div');
      note.className = 'file-existing';
      note.textContent = `Current file: ${name} — choose a new file only to replace it.`;
      el.closest('.file-row').appendChild(note);
    });
    document.getElementById('submit-app-btn').textContent = 'Resubmit IVP Application';
    statusView.classList.add('hidden');
    wizardView.classList.remove('hidden');
    backToStatusBtn.classList.remove('hidden');
    goToStep(1);
    IVPStore.showToast('Returned application reopened. Revise the flagged sections, then resubmit.', 'warn');
  };

  function renderMyApps() {
    const container = document.getElementById('applicant-apps-list');
    const apps = getMyApps();

    if (apps.length === 0) {
      container.innerHTML = '<p class="card-sub">You have not submitted an application yet.</p>';
      return;
    }

    container.innerHTML = apps.map(app => {
      const flagged = app.status === 'Returned (High AI)' || app.status === 'Returned by Mentor';
      const mentorDone = app.status === 'Mentor Verified' || app.status === 'Evaluated by Admin';
      const evalDone = app.status === 'Evaluated by Admin';
      const aiPassed = typeof app.aiPercentage === 'number' && app.aiPercentage < IVPStore.AI_THRESHOLD;

      return `
        <div class="app-card" style="margin-bottom:14px;">
          <div class="app-card-top">
            <div>
              <div class="app-card-title">${IVPStore.escapeHtml(app.title)}</div>
              <div class="app-meta">
                <span class="tabular">${IVPStore.escapeHtml(app.id)}</span>
                <span>${IVPStore.escapeHtml(app.voucher)}</span>
                <span>Mentor: ${IVPStore.escapeHtml(app.mentor)}</span>
                <span class="tabular">${IVPStore.formatINR(app.totalCost)}</span>
              </div>
            </div>
            <span class="badge ${IVPStore.badgeClassFor(app.status)}">${IVPStore.escapeHtml(app.status)}</span>
          </div>

          <div class="timeline">
            <div class="tl-step done">
              <strong>1. Submitted</strong>
              <span>Received by portal</span>
            </div>
            <div class="tl-step ${flagged && !aiPassed ? 'flagged' : aiPassed ? 'done' : 'current'}">
              <strong>2. AI Check</strong>
              <span>${typeof app.aiPercentage === 'number' ? `${app.aiPercentage}% (< ${IVPStore.AI_THRESHOLD}% limit)` : 'Queued (< 15% limit)'}</span>
            </div>
            <div class="tl-step ${mentorDone ? 'done' : flagged && aiPassed ? 'flagged' : aiPassed ? 'current' : ''}">
              <strong>3. Mentor Review</strong>
              <span>${mentorDone ? 'Approved' : flagged ? 'Revision requested' : 'Pending'}</span>
            </div>
            <div class="tl-step ${evalDone ? 'done' : mentorDone ? 'current' : ''}">
              <strong>4. Admin Marks</strong>
              <span>${evalDone && app.marks ? `${app.marks.total} / 100` : 'Pending'}</span>
            </div>
          </div>

          ${app.mentorNotes ? `<div class="notice ${flagged ? 'notice-fail' : ''}" style="margin-bottom:10px;"><strong>Mentor feedback:</strong> ${IVPStore.escapeHtml(app.mentorNotes)}</div>` : ''}

          <div class="ai-slot">
            <div><strong>AI Originality Check:</strong> ${IVPStore.escapeHtml(app.aiVerifiedAt || 'Awaiting verification')}</div>
            ${typeof app.aiPercentage === 'number'
              ? `<span class="badge ${app.aiPercentage < IVPStore.AI_THRESHOLD ? 'badge-pass' : 'badge-fail'} tabular">${app.aiPercentage}% AI ${app.aiPercentage < IVPStore.AI_THRESHOLD ? '· Pass (< 15%)' : '· Flagged (≥ 15%)'}</span>`
              : '<span class="badge badge-neutral">Awaiting LLM check</span>'}
          </div>

          <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.__viewApp('${IVPStore.escapeHtml(app.id)}')">View submission</button>
            ${flagged ? `<button type="button" class="btn btn-primary btn-sm" onclick="window.__editApp('${IVPStore.escapeHtml(app.id)}')">Edit &amp; resubmit</button>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function validateStep(step, silent = false) {
    const panel = document.querySelector(`.wizard-step[data-panel="${step}"]`);
    if (!panel) return true;
    const fields = panel.querySelectorAll('input[required], select[required], textarea[required]');
    for (const el of fields) {
      if (el.type === 'file') {
        if (editingAppId) continue; // keep existing filename unless a new file is chosen
        if (!el.files || el.files.length === 0) {
          if (!silent) {
            IVPStore.showToast('Please attach all 5 required documents before submitting.', 'warn');
            el.focus();
          }
          return false;
        }
      } else if (!el.value.trim()) {
        if (!silent) {
          IVPStore.showToast('Please fill in all required fields in this step.', 'warn');
          el.focus();
        }
        return false;
      }
    }
    return true;
  }

  function handleNext() {
    if (!validateStep(currentStep)) return;
    if (currentStep < TOTAL_STEPS) {
      goToStep(currentStep + 1);
    }
  }

  function goToStep(step) {
    currentStep = Math.max(1, Math.min(TOTAL_STEPS, step));

    document.querySelectorAll('.wizard-step').forEach(p => {
      p.classList.toggle('active', Number(p.dataset.panel) === currentStep);
    });

    document.querySelectorAll('.step-pill').forEach(pill => {
      const s = Number(pill.dataset.step);
      pill.classList.toggle('active', s === currentStep);
      pill.classList.toggle('done', s < currentStep);
    });

    prevBtn.classList.toggle('hidden', currentStep === 1);
    nextBtn.classList.toggle('hidden', currentStep === TOTAL_STEPS);
    submitBtn.classList.toggle('hidden', currentStep !== TOTAL_STEPS);

    if (currentStep === TOTAL_STEPS) {
      renderReviewSummary();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderReviewSummary() {
    const box = document.getElementById('review-summary');
    const title = document.getElementById('app-title').value.trim() || '—';
    const product = document.getElementById('app-product').value.trim() || '—';
    const voucher = document.getElementById('app-voucher').value || '—';
    const mentor = document.getElementById('app-mentor').value || '—';
    const sector = document.getElementById('app-sector').value.trim() || '—';
    const cost = document.getElementById('app-total-cost').value.trim();

    box.innerHTML = `
      <div class="summary-grid">
        <div class="summary-cell"><div class="s-label">Project Title</div><div class="s-val">${IVPStore.escapeHtml(title)}</div></div>
        <div class="summary-cell"><div class="s-label">Product Name</div><div class="s-val">${IVPStore.escapeHtml(product)}</div></div>
        <div class="summary-cell"><div class="s-label">Voucher Type</div><div class="s-val">${IVPStore.escapeHtml(voucher)}</div></div>
        <div class="summary-cell"><div class="s-label">Assigned Mentor</div><div class="s-val">${IVPStore.escapeHtml(mentor)}</div></div>
        <div class="summary-cell"><div class="s-label">Sector</div><div class="s-val">${IVPStore.escapeHtml(sector)}</div></div>
        <div class="summary-cell"><div class="s-label">Total Cost</div><div class="s-val tabular">${cost ? IVPStore.formatINR(cost) : '—'}</div></div>
      </div>
    `;
  }

  function saveDraft() {
    if (!currentUser) return;
    const data = {};
    FIELD_IDS.forEach(id => {
      const el = document.getElementById(id);
      if (el) data[id] = el.value;
    });
    IVPStore.saveDraft(currentUser.email, data);
    IVPStore.showToast('Draft saved locally in this browser.', 'pass');
  }

  function loadDraft() {
    if (!currentUser) return;
    const data = IVPStore.getDraft(currentUser.email);
    if (!data) return;
    FIELD_IDS.forEach(id => {
      const el = document.getElementById(id);
      if (el && data[id] !== undefined) el.value = data[id];
    });
  }

  function getFileName(id) {
    const el = document.getElementById(id);
    return el && el.files && el.files.length > 0 ? el.files[0].name : 'Not uploaded';
  }

  function handleSubmit(e) {
    e.preventDefault();
    for (let s = 1; s <= TOTAL_STEPS; s++) {
      if (!validateStep(s)) {
        goToStep(s);
        return;
      }
    }

    const milestones = {};
    IVPStore.MILESTONE_LABELS.forEach(m => {
      const el = document.getElementById(m.id);
      milestones[m.id] = el ? el.value.trim() : '';
    });

    const newApp = {
      id: 'IVP-' + Date.now().toString().slice(-5),
      name: currentUser.name,
      institution: document.getElementById('app-institution').value.trim(),
      phone: currentUser.phone,
      email: currentUser.email,
      center: document.getElementById('app-center').value.trim(),
      mentor: document.getElementById('app-mentor').value,
      title: document.getElementById('app-title').value.trim(),
      product: document.getElementById('app-product').value.trim(),
      voucher: document.getElementById('app-voucher').value,
      scheme: 'IVP (Innovation Voucher Programme)',
      sector: document.getElementById('app-sector').value.trim(),
      subsector: document.getElementById('app-subsector').value.trim(),
      inventionType: document.getElementById('app-invention-type').value,
      problem: document.getElementById('app-problem').value.trim(),
      solution: document.getElementById('app-solution').value.trim(),
      description: document.getElementById('app-description').value.trim(),
      scope: document.getElementById('app-scope').value.trim(),
      need: document.getElementById('app-need').value.trim(),
      advantage: document.getElementById('app-advantage').value.trim(),
      impact: document.getElementById('app-impact').value.trim(),
      collaboration: document.getElementById('app-collaboration').value.trim() || 'None',
      benefits: document.getElementById('app-benefits').value.trim(),
      priceAdv: document.getElementById('app-price-adv').value.trim(),
      totalCost: document.getElementById('app-total-cost').value.trim(),
      milestones,
      documents: {
        aadhaar: getFileName('doc-aadhaar'),
        ppt: getFileName('doc-ppt'),
        prototype: getFileName('doc-prototype'),
        testing: getFileName('doc-testing'),
        msme: getFileName('doc-msme')
      },
      status: 'Pending Mentor Review',
      aiPercentage: null,
      aiVerifiedAt: 'Awaiting LLM verification (< 15% limit)',
      mentorSignature: '',
      mentorNotes: '',
      marks: null,
      submittedAt: new Date().toISOString()
    };

    const apps = IVPStore.getApps();
    const isResubmission = Boolean(editingAppId);
    if (isResubmission) {
      const idx = apps.findIndex(a => a.id === editingAppId);
      if (idx >= 0) {
        // Keep original documents unless a replacement file was chosen.
        Object.keys(newApp.documents).forEach(k => {
          if (newApp.documents[k] === 'Not uploaded') newApp.documents[k] = apps[idx].documents?.[k] || 'Not uploaded';
        });
        newApp.id = apps[idx].id;
        newApp.submittedAt = apps[idx].submittedAt;
        apps[idx] = newApp;
      } else {
        apps.unshift(newApp);
      }
    } else {
      apps.unshift(newApp);
    }
    IVPStore.saveApps(apps);
    IVPStore.clearDraft(currentUser.email);

    const mentorObj = IVPStore.MENTORS.find(m => m.name === newApp.mentor);
    IVPStore.logEmail(
      newApp.email,
      `Application Submitted: ${newApp.id}`,
      `Your IVP proposal "${newApp.title}" (${newApp.voucher}) has been ${isResubmission ? 'resubmitted and queued' : 'queued'} for AI originality verification (< ${IVPStore.AI_THRESHOLD}%) and assigned to ${newApp.mentor}.`,
      'pass'
    );
    if (mentorObj) {
      IVPStore.logEmail(
        mentorObj.email,
        `New Proposal Assigned: ${newApp.id}`,
        `"${newApp.title}" by ${newApp.name} is now in your review queue.`,
        'info'
      );
    }

    resetWizardForm();
    editingAppId = null;
    document.getElementById('submit-app-btn').textContent = 'Submit IVP Application';

    showStatusView();
  }

  window.__viewApp = function (appId) {
    const app = IVPStore.getApps().find(a => a.id === appId);
    if (!app) return;
    document.getElementById('detail-modal-title').textContent = `${app.title} (${app.id})`;
    document.getElementById('detail-modal-body').innerHTML = IVPStore.renderDetailBody(app);
    document.getElementById('detail-modal').classList.remove('hidden');
  };

  init();
})();
