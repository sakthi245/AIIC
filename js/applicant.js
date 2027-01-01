/* Applicant-only portal logic: Unified registration + OTP on one page, 5-step wizard, drag-drop docs, personal status tracker */

(() => {
  const TOTAL_STEPS = 5;
  let currentStep = 1;
  let generatedOTP = null;
  let pendingUser = null;
  let currentUser = IVPStore.getApplicantSession();
  let editingAppId = null;

  const authView = document.getElementById('auth-view');
  const statusView = document.getElementById('status-view');
  const wizardView = document.getElementById('wizard-view');
  const logoutBtn = document.getElementById('applicant-logout-btn');

  const FIELD_IDS = [
    'app-institution', 'app-center', 'app-mentor', 'app-title', 'app-product',
    'app-voucher', 'app-sector', 'app-subsector', 'app-invention-type',
    'app-problem', 'app-solution', 'app-description', 'app-scope', 'app-need',
    'app-advantage', 'app-impact', 'app-collaboration', 'app-benefits',
    'app-price-adv', 'app-total-cost',
    'ms-rd', 'ms-raw', 'ms-fab', 'ms-ipr', 'ms-market', 'ms-feasibility'
  ];

  function init() {
    try { IVPStore.initLampToggle(); } catch (e) { console.warn('Lamp toggle init failed:', e); }

    const authForm = document.getElementById('auth-form');
    const otpForm = document.getElementById('otp-form');
    const ivpForm = document.getElementById('ivp-form');

    if (authForm) authForm.addEventListener('submit', handleAuth);
    if (otpForm) otpForm.addEventListener('submit', handleOtpVerify);
    if (ivpForm) ivpForm.addEventListener('submit', handleSubmit);
    if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

    document.querySelectorAll('.step-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.step);
        if (target <= currentStep || validateStep(currentStep, true)) {
          goToStep(target);
        }
      });
    });

    const prevBtn = document.getElementById('prev-step-btn');
    const nextBtn = document.getElementById('next-step-btn');
    if (prevBtn) prevBtn.addEventListener('click', () => goToStep(currentStep - 1));
    if (nextBtn) nextBtn.addEventListener('click', handleNext);

    // Drag-drop setup for all 5 document inputs
    setupDragDrop('doc-aadhaar', 'drop-aadhaar');
    setupDragDrop('doc-ppt', 'drop-ppt');
    setupDragDrop('doc-prototype', 'drop-prototype');
    setupDragDrop('doc-testing', 'drop-testing');
    setupDragDrop('doc-msme', 'drop-msme');

    if (currentUser) {
      enterPortal(currentUser);
    }
  }

  /* ---------- Unified Registration + OTP ---------- */

  function handleAuth(e) {
    e.preventDefault();

    try {
      const nameEl = document.getElementById('login-name');
      const institutionEl = document.getElementById('login-institution');
      const phoneEl = document.getElementById('login-phone');
      const emailEl = document.getElementById('login-email');
      const otpAreaEl = document.getElementById('otp-area');
      const otpMessageEl = document.getElementById('otp-message');
      const otpCodeEl = document.getElementById('otp-code');

      const name = nameEl ? nameEl.value.trim() : '';
      const institution = institutionEl ? institutionEl.value.trim() : '';
      const phone = phoneEl ? phoneEl.value.trim() : '';
      const email = emailEl ? emailEl.value.trim().toLowerCase() : '';

      if (!name || !institution || !phone || !email) {
        IVPStore.showToast('Please fill in all fields: name, institution, contact number, and email.', 'fail');
        return;
      }

      if (!email.includes('@') || !email.includes('.')) {
        IVPStore.showToast('Please enter a valid email address.', 'fail');
        if (emailEl) emailEl.focus();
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

      pendingUser = { name, institution, phone, email };
      generatedOTP = String(Math.floor(100000 + Math.random() * 900000));

      if (otpMessageEl) {
        otpMessageEl.innerHTML =
          `Verification code sent to <strong>${IVPStore.escapeHtml(email)}</strong>: ` +
          `<strong class="tabular" style="letter-spacing:0.25em;">${generatedOTP}</strong>` +
          `<br><small style="color:var(--ink-muted);">Enter this 6-digit code below to verify.</small>`;
        otpMessageEl.className = 'notice notice-accent';
        otpMessageEl.style.display = 'block';
      }

      if (otpAreaEl) {
        otpAreaEl.classList.remove('hidden');
        otpAreaEl.style.display = 'block';
        otpAreaEl.style.visibility = 'visible';
      }

      if (otpCodeEl) {
        otpCodeEl.value = '';
        otpCodeEl.focus();
      }

      const prevError = document.getElementById('otp-error');
      if (prevError) prevError.remove();

      IVPStore.showToast('Verification code generated. Enter the code shown above.', 'info');
    } catch (err) {
      IVPStore.showToast('Something went wrong. Please refresh and try again.', 'fail');
      console.error('OTP generation error:', err);
    }
  }

  function handleOtpVerify(e) {
    e.preventDefault();

    try {
      const otpCodeEl = document.getElementById('otp-code');
      const code = otpCodeEl ? otpCodeEl.value.trim() : '';
      const errorEl = document.getElementById('otp-error');

      if (errorEl) {
        errorEl.style.display = 'none';
        errorEl.textContent = '';
      }

      if (!generatedOTP) {
        IVPStore.showToast('No verification code was generated. Please click Send OTP Code again.', 'fail');
        return;
      }

      if (!code) {
        IVPStore.showToast('Please enter the 6-digit verification code shown above.', 'fail');
        if (otpCodeEl) otpCodeEl.focus();
        return;
      }

      if (code.length !== 6 || !/^\d{6}$/.test(code)) {
        IVPStore.showToast('Verification code must be exactly 6 digits.', 'fail');
        if (otpCodeEl) otpCodeEl.focus();
        return;
      }

      if (code !== generatedOTP) {
        if (errorEl) {
          errorEl.textContent = 'Incorrect verification code. Please check the code shown above and try again.';
          errorEl.style.display = 'block';
        }
        IVPStore.showToast('Incorrect code. Please try again.', 'fail');
        if (otpCodeEl) otpCodeEl.focus();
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
    } catch (err) {
      IVPStore.showToast('Something went wrong during verification.', 'fail');
      console.error('OTP verify error:', err);
    }
  }

  function enterPortal(user) {
    if (authView) authView.classList.add('hidden');
    if (logoutBtn) logoutBtn.classList.remove('hidden');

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

    if (authView) authView.classList.remove('hidden');
    if (statusView) statusView.classList.add('hidden');
    if (wizardView) wizardView.classList.add('hidden');
    if (logoutBtn) logoutBtn.classList.add('hidden');

    const otpAreaEl = document.getElementById('otp-area');
    if (otpAreaEl) otpAreaEl.classList.add('hidden');

    const otpCodeEl = document.getElementById('otp-code');
    if (otpCodeEl) otpCodeEl.value = '';

    IVPStore.showToast('Signed out.', 'info');
  }

  /* ---------- Application views ---------- */

  function getMyApps() {
    if (!currentUser) return [];
    return IVPStore.getApps().filter(a => a.email.toLowerCase() === currentUser.email.toLowerCase());
  }

  function showStatusView() {
    if (wizardView) wizardView.classList.add('hidden');
    if (statusView) statusView.classList.remove('hidden');
    renderMyApps();
  }

  function openWizard() {
    editingAppId = null;
    const submitBtnEl = document.getElementById('submit-app-btn');
    if (submitBtnEl) submitBtnEl.textContent = 'Submit IVP Application';

    if (statusView) statusView.classList.add('hidden');
    if (wizardView) wizardView.classList.remove('hidden');

    const backBtn = document.getElementById('back-to-status-btn');
    if (backBtn) backBtn.classList.toggle('hidden', getMyApps().length === 0);

    loadDraft();
    goToStep(1);
  }

  function resetWizardForm() {
    const ivpForm = document.getElementById('ivp-form');
    if (ivpForm) ivpForm.reset();

    document.getElementById('app-center').value = 'Arifa Innovation & Incubation Council';
    document.getElementById('app-scheme').value = 'IVP (Innovation Voucher Programme)';

    document.querySelectorAll('.file-existing').forEach(el => el.remove());
  }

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

    const docMap = { 'doc-aadhaar': app.documents?.aadhaar, 'doc-ppt': app.documents?.ppt, 'doc-prototype': app.documents?.prototype, 'doc-testing': app.documents?.testing, 'doc-msme': app.documents?.msme };
    Object.entries(docMap).forEach(([id, name]) => {
      const el = document.getElementById(id);
      if (!el || !name) return;
      const note = document.createElement('div');
      note.className = 'file-existing';
      note.textContent = `Current file: ${name} — choose a new file only to replace it.`;
      el.closest('.file-drop-row').appendChild(note);
    });

    document.getElementById('submit-app-btn').textContent = 'Resubmit IVP Application';
    if (statusView) statusView.classList.add('hidden');
    if (wizardView) wizardView.classList.remove('hidden');
    const backBtn = document.getElementById('back-to-status-btn');
    if (backBtn) backBtn.classList.remove('hidden');
    goToStep(1);
    IVPStore.showToast('Returned application reopened. Revise the flagged sections, then resubmit.', 'warn');
  };

  function renderMyApps() {
    const container = document.getElementById('applicant-apps-list');
    const apps = getMyApps();

    if (!container) return;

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
        <div class="app-card card-gap">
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

          ${app.mentorNotes ? `<div class="notice notice-gap ${flagged ? 'notice-fail' : ''}"><strong>Mentor feedback:</strong> ${IVPStore.escapeHtml(app.mentorNotes)}</div>` : ''}

          <div class="ai-slot">
            <div><strong>AI Originality Check:</strong> ${IVPStore.escapeHtml(app.aiVerifiedAt || 'Awaiting verification')}</div>
            ${typeof app.aiPercentage === 'number'
              ? `<span class="badge ${app.aiPercentage < IVPStore.AI_THRESHOLD ? 'badge-pass' : 'badge-fail'} tabular">${app.aiPercentage}% AI ${app.aiPercentage < IVPStore.AI_THRESHOLD ? '· Pass (< 15%)' : '· Flagged (≥ 15%)'}</span>`
              : '<span class="badge badge-neutral">Awaiting LLM check</span>'}
          </div>

          <div class="card-actions-end">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.__viewApp('${IVPStore.escapeHtml(app.id)}')">View submission</button>
            ${flagged ? `<button type="button" class="btn btn-primary btn-sm" onclick="window.__editApp('${IVPStore.escapeHtml(app.id)}')">Edit &amp; resubmit</button>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  /* ---------- Wizard ---------- */

  function validateStep(step, silent = false) {
    const panel = document.querySelector(`.wizard-step[data-panel="${step}"]`);
    if (!panel) return true;
    const fields = panel.querySelectorAll('input[required], select[required], textarea[required]');
    for (const el of fields) {
      if (el.type === 'file') {
        if (editingAppId) continue;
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

    const prevBtn = document.getElementById('prev-step-btn');
    const nextBtn = document.getElementById('next-step-btn');
    const submitBtn = document.getElementById('submit-app-btn');

    if (prevBtn) prevBtn.classList.toggle('hidden', currentStep === 1);
    if (nextBtn) nextBtn.classList.toggle('hidden', currentStep === TOTAL_STEPS);
    if (submitBtn) submitBtn.classList.toggle('hidden', currentStep !== TOTAL_STEPS);

    if (currentStep === TOTAL_STEPS) {
      renderReviewSummary();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderReviewSummary() {
    const box = document.getElementById('review-summary');
    if (!box) return;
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
      institution: currentUser.institution,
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
    const submitBtnEl = document.getElementById('submit-app-btn');
    if (submitBtnEl) submitBtnEl.textContent = 'Submit IVP Application';

    showStatusView();
  }

  window.__viewApp = function (appId) {
    const app = IVPStore.getApps().find(a => a.id === appId);
    if (!app) return;
    document.getElementById('detail-modal-title').textContent = `${app.title} (${app.id})`;
    document.getElementById('detail-modal-body').innerHTML = IVPStore.renderDetailBody(app);
    document.getElementById('detail-modal').classList.remove('hidden');
  };

  /* ---------- Drag & Drop for Documents ---------- */

  function setupDragDrop(inputId, dropZoneId) {
    const input = document.getElementById(inputId);
    const dropZone = document.getElementById(dropZoneId);
    if (!input || !dropZone) return;

    const displayName = document.getElementById(`file-name-${inputId.replace('doc-', '')}`);

    dropZone.addEventListener('click', () => input.click());

    input.addEventListener('change', () => {
      updateFileName(input, displayName);
    });

    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.remove('drag-over');
      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        const file = files[0];
        input.files = files;
        updateFileName(input, displayName);
      }
    });
  }

  function updateFileName(input, displayNameEl) {
    if (input.files && input.files.length > 0) {
      const name = input.files[0].name;
      if (displayNameEl) {
        displayNameEl.textContent = `Selected: ${name}`;
        displayNameEl.style.color = 'var(--ink)';
        displayNameEl.style.fontWeight = '500';
      }
    }
  }

  init();
})();