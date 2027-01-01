/* Shared store & schema for the AIIC IVP Sub-Portal (Phase 1 UI prototype)
 * Uses localStorage so Applicant, Mentor, and Admin spaces share state in the same browser.
 * AI content threshold updated to < 15% per requirements (placeholder for Phase 2 LLM check).
 */

const IVPStore = (() => {
  const KEYS = {
    users: 'aiic_ivp_users_v2',
    apps: 'aiic_ivp_apps_v2',
    emails: 'aiic_ivp_emails_v2',
    applicantSession: 'aiic_ivp_applicant_session_v2',
    mentorSession: 'aiic_ivp_mentor_session_v2',
    adminSession: 'aiic_ivp_admin_session_v2',
    draftPrefix: 'aiic_ivp_draft_v2_',
    theme: 'aiic_ivp_theme_v2'
  };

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
    { email: 'rajesh@aiic.org', pass: 'mentor123', name: 'Dr. Rajesh (Tech & AI)' },
    { email: 'priya@aiic.org', pass: 'mentor123', name: 'Ms. Priya (Agri & Biotech)' },
    { email: 'karthik@aiic.org', pass: 'mentor123', name: 'Mr. Karthik (Hardware & IoT)' }
  ];

  const ADMIN = { email: 'admin@aiic.org', pass: 'admin123', name: 'AIIC Evaluation Admin' };

  const MILESTONE_LABELS = [
    { id: 'ms-rd', label: 'R&D, Design Studies / Outsourcing Charges, Consultancy, Engineering Design Work' },
    { id: 'ms-raw', label: 'Raw materials / Consumables / Spares' },
    { id: 'ms-fab', label: 'Fabrication / Manufacturing charges for PoC & Prototype Development' },
    { id: 'ms-ipr', label: 'Intellectual Property Rights / Patent Filing' },
    { id: 'ms-market', label: 'Market Research / Testing and Validation / Laboratory Verification / Certification' },
    { id: 'ms-feasibility', label: 'Feasibility Studies / Material Studies / Commercialisation Support Services / Consulting / Market Entry Support' }
  ];

  const SEED_APPS = [
    {
      id: 'IVP-10001',
      name: 'Arun Kumar',
      institution: 'Arifa Institute of Technology',
      phone: '9876543210',
      email: 'arun.demo@example.com',
      center: 'Arifa Innovation & Incubation Council',
      mentor: 'Dr. Rajesh (Tech & AI)',
      title: 'Smart Irrigation System',
      product: 'AquaSense IoT Kit',
      voucher: 'Voucher A',
      scheme: 'IVP (Innovation Voucher Programme)',
      sector: 'AgriTech',
      subsector: 'Precision Farming',
      inventionType: 'New Invention',
      problem: 'Smallholder farmers lose up to 40% irrigation water due to scheduled watering without real-time soil moisture tracking.',
      solution: 'Solar-powered LoRa soil sensors paired with low-cost valve alerts for automated drip irrigation.',
      description: 'An affordable moisture controller built for small farms in Tamil Nadu. Each node monitors moisture, temperature, and pump voltage and alerts the farmer on SMS or a lightweight mobile screen.',
      scope: 'Pilot deployment across 20 acres in Nagapattinam and Thanjavur districts.',
      need: 'Reduces diesel pump usage, groundwater depletion, and labor time during peak sowing seasons.',
      advantage: '3x lower node cost than imported controllers; works offline with LoRaWAN mesh.',
      impact: 'Conserves groundwater and cuts farm electricity costs while improving paddy yield consistency.',
      collaboration: 'Local Farmer Producer Organization (FPO)',
      benefits: 'Up to 30% reduction in water consumption and faster irrigation turn-around.',
      priceAdv: 'Priced at INR 3,800 per field node versus INR 11,500 imported alternatives.',
      totalCost: '180000',
      milestones: {
        'ms-rd': 'INR 35,000 — PCB & firmware design',
        'ms-raw': 'INR 45,000 — Sensors, solar panels & enclosures',
        'ms-fab': 'INR 55,000 — PoC enclosure & assembly',
        'ms-ipr': 'INR 15,000 — Provisional patent filing',
        'ms-market': 'INR 20,000 — Field testing across 3 farms',
        'ms-feasibility': 'INR 10,000 — Cost optimization review'
      },
      documents: {
        aadhaar: 'aadhaar_arun.pdf',
        ppt: 'aquasense_pitch.pptx',
        prototype: 'prototype_photo.jpg',
        testing: 'soil_test_report.pdf',
        msme: 'msme_cert_arun.pdf'
      },
      status: 'Pending Mentor Review',
      aiPercentage: 11,
      aiVerifiedAt: 'Placeholder check (< 15% passed)',
      mentorSignature: '',
      mentorNotes: '',
      marks: null,
      submittedAt: '2026-12-28T10:15:00Z'
    },
    {
      id: 'IVP-10002',
      name: 'Kavya S',
      institution: 'Government Arts & Science College',
      phone: '9845012345',
      email: 'kavya.demo@example.com',
      center: 'Arifa Innovation & Incubation Council',
      mentor: 'Dr. Rajesh (Tech & AI)',
      title: 'AI Crop Disease Detector',
      product: 'LeafScan Mobile',
      voucher: 'Voucher B',
      scheme: 'IVP (Innovation Voucher Programme)',
      sector: 'AgriTech',
      subsector: 'Computer Vision',
      inventionType: 'Upgrade to Existing Product/Service',
      problem: 'Late detection of paddy leaf blight leads to preventable seasonal crop loss.',
      solution: 'Offline smartphone camera app for rapid leaf disease classification and dosage guidance.',
      description: 'Utilizing state-of-the-art neural architectures and synergistic machine learning pipelines to revolutionize agricultural paradigms comprehensively across stakeholders.',
      scope: 'Mobile application training dataset expansion for regional paddy varieties.',
      need: 'Farmers lack immediate access to agronomy extension officers.',
      advantage: 'On-device inference for low-bandwidth rural areas.',
      impact: 'Lower pesticide overuse and healthier soil ecosystems.',
      collaboration: 'None',
      benefits: 'Faster diagnosis within 3 seconds of scanning a leaf.',
      priceAdv: 'Freemium mobile app with affordable FPO group licensing.',
      totalCost: '250000',
      milestones: {
        'ms-rd': 'INR 80,000 — Dataset & model tuning',
        'ms-raw': 'INR 20,000 — Edge test devices',
        'ms-fab': 'INR 60,000 — Android app packaging',
        'ms-ipr': 'INR 25,000 — Software copyright',
        'ms-market': 'INR 45,000 — Field validation',
        'ms-feasibility': 'INR 20,000 — Advisory consultation'
      },
      documents: {
        aadhaar: 'aadhaar_kavya.pdf',
        ppt: 'leafscan_deck.pdf',
        prototype: 'app_demo.mp4',
        testing: 'accuracy_report.pdf',
        msme: 'msme_kavya.pdf'
      },
      status: 'Returned (High AI)',
      aiPercentage: 34,
      aiVerifiedAt: 'Flagged by placeholder check (>= 15%)',
      mentorSignature: 'Returned — exceeds 15% AI limit',
      mentorNotes: 'Please rewrite the product description in your own words with specific field trial observations.',
      marks: null,
      submittedAt: '2026-12-27T14:20:00Z'
    },
    {
      id: 'IVP-10003',
      name: 'Priyadharshini M',
      institution: 'Arifa Institute of Technology',
      phone: '9789011223',
      email: 'priya.demo@example.com',
      center: 'Arifa Innovation & Incubation Council',
      mentor: 'Ms. Priya (Agri & Biotech)',
      title: 'Bio-Degradable Banana Fiber Packaging',
      product: 'EcoWrap Trays',
      voucher: 'Voucher A',
      scheme: 'IVP (Innovation Voucher Programme)',
      sector: 'CleanTech',
      subsector: 'Sustainable Packaging',
      inventionType: 'New Invention',
      problem: 'Single-use plastic food containers pollute local drains and water bodies.',
      solution: 'Heat-pressed biodegradable takeaway trays made from banana pseudostem waste.',
      description: 'Local growers supply agricultural waste which is washed, pulped, and heat-pressed into grease-resistant takeaway boxes that break down within 45 days in soil.',
      scope: 'Set up a small-batch pressing die and food-safety testing.',
      need: 'Provides an affordable alternative ahead of local single-use plastic bans.',
      advantage: 'Zero synthetic coating; uses surplus farm residue.',
      impact: 'Additional income for banana farmers and reduced plastic landfill waste.',
      collaboration: 'Regional Banana Growers Association',
      benefits: '50,000 plastic boxes displaced per month at pilot scale.',
      priceAdv: 'INR 0.40 cheaper per tray than imported bagasse alternatives.',
      totalCost: '150000',
      milestones: {
        'ms-rd': 'INR 25,000 — Die & pulp formulation',
        'ms-raw': 'INR 35,000 — Banana fiber & natural binders',
        'ms-fab': 'INR 50,000 — Hydraulic heat press mold',
        'ms-ipr': 'INR 10,000 — Design registration',
        'ms-market': 'INR 20,000 — Food-grade lab testing',
        'ms-feasibility': 'INR 10,000 — Packaging trials'
      },
      documents: {
        aadhaar: 'aadhaar_priya.pdf',
        ppt: 'ecowrap_pitch.pptx',
        prototype: 'tray_sample.jpg',
        testing: 'lab_degrade_test.pdf',
        msme: 'msme_ecowrap.pdf'
      },
      status: 'Mentor Verified',
      aiPercentage: 9,
      aiVerifiedAt: 'Placeholder check (< 15% passed)',
      mentorSignature: 'Ms. Priya (Agri & Biotech)',
      mentorNotes: 'Strong local raw material sourcing and clear unit economics.',
      marks: null,
      submittedAt: '2026-12-26T09:10:00Z'
    },
    {
      id: 'IVP-10004',
      name: 'Suresh Babu',
      institution: 'Arifa Institute of Technology',
      phone: '9443012345',
      email: 'suresh.demo@example.com',
      center: 'Arifa Innovation & Incubation Council',
      mentor: 'Mr. Karthik (Hardware & IoT)',
      title: 'Solar Cold Storage Unit',
      product: 'CoolFarm Mini',
      voucher: 'Voucher B',
      scheme: 'IVP (Innovation Voucher Programme)',
      sector: 'Energy & Agri',
      subsector: 'Post-Harvest Storage',
      inventionType: 'New Invention',
      problem: 'Small vegetable vendors and fishers lose fresh stock during daytime power cuts.',
      solution: 'Off-grid thermal-storage cold box powered by rooftop solar panels.',
      description: 'Uses phase-change material (PCM) cooling plates charged by solar power to maintain 4°C for up to 18 hours without grid electricity.',
      scope: 'Build 2 commercial-grade 200L demonstration units.',
      need: 'Extends shelf life of perishables by 3–4 days for rural micro-retailers.',
      advantage: 'No lead-acid battery replacement cost every 2 years.',
      impact: 'Reduces post-harvest spoilage and diesel generator emissions.',
      collaboration: 'District Horticulture Department',
      benefits: 'Up to 25% higher net vendor income from reduced spoilage.',
      priceAdv: '35% lower total 5-year ownership cost than battery-based coolers.',
      totalCost: '320000',
      milestones: {
        'ms-rd': 'INR 55,000 — Thermal modeling',
        'ms-raw': 'INR 90,000 — PCM plates & solar panels',
        'ms-fab': 'INR 100,000 — Insulated cabinet fabrication',
        'ms-ipr': 'INR 25,000 — Patent filing',
        'ms-market': 'INR 35,000 — Hold-time thermal testing',
        'ms-feasibility': 'INR 15,000 — Vendor field study'
      },
      documents: {
        aadhaar: 'aadhaar_suresh.pdf',
        ppt: 'coolfarm_pitch.pptx',
        prototype: 'coldbox_model.pdf',
        testing: 'thermal_report.pdf',
        msme: 'msme_coolfarm.pdf'
      },
      status: 'Evaluated by Admin',
      aiPercentage: 8,
      aiVerifiedAt: 'Placeholder check (< 15% passed)',
      mentorSignature: 'Mr. Karthik (Hardware & IoT)',
      mentorNotes: 'Verified thermal test logs; recommended for evaluation.',
      marks: { innovation: 40, scalability: 22, economic: 18, inclusivity: 8, total: 88 },
      submittedAt: '2026-12-22T11:45:00Z'
    }
  ];

  const SEED_EMAILS = [
    {
      to: 'kavya.demo@example.com',
      subject: 'IVP-10002 Returned — AI Content Exceeded 15% Threshold',
      body: 'Your application "AI Crop Disease Detector" recorded 34% AI content (maximum allowed is strictly below 15%). Please revise and resubmit.',
      time: 'Seed log'
    },
    {
      to: 'suresh.demo@example.com',
      subject: 'IVP-10004 Evaluated — Final Score: 88 / 100',
      body: 'Evaluation completed for "Solar Cold Storage Unit". Innovation: 40/45, Scalability: 22/25, Economic Impact: 18/20, Inclusivity: 8/10.',
      time: 'Seed log'
    }
  ];

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  function ensureSeed() {
    if (!localStorage.getItem(KEYS.apps)) {
      writeJSON(KEYS.apps, SEED_APPS);
    }
    if (!localStorage.getItem(KEYS.emails)) {
      writeJSON(KEYS.emails, SEED_EMAILS);
    }
  }

  function resetDemo() {
    writeJSON(KEYS.apps, SEED_APPS);
    writeJSON(KEYS.emails, SEED_EMAILS);
  }

  function getApps() {
    ensureSeed();
    return readJSON(KEYS.apps, []);
  }

  function saveApps(list) {
    writeJSON(KEYS.apps, list);
  }

  function getUsers() {
    return readJSON(KEYS.users, []);
  }

  function saveUsers(list) {
    writeJSON(KEYS.users, list);
  }

  function getEmails() {
    ensureSeed();
    return readJSON(KEYS.emails, []);
  }

  function logEmail(to, subject, body, toastType = 'info') {
    const emails = getEmails();
    emails.unshift({
      to,
      subject,
      body,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    writeJSON(KEYS.emails, emails);
    updateBadge();
    showToast(`<strong>Email logged for ${escapeHtml(to)}</strong><br>${escapeHtml(subject)}`, toastType);
  }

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
    if (badge) badge.textContent = getEmails().length;
  }

  function openInbox() {
    const modal = document.getElementById('inbox-modal');
    const list = document.getElementById('inbox-list');
    if (!modal || !list) return;
    const emails = getEmails();
    if (emails.length === 0) {
      list.innerHTML = '<p class="card-sub">No notifications logged yet.</p>';
    } else {
      list.innerHTML = emails.map(e => `
        <div class="email-entry">
          <div class="meta">
            <span><strong>To:</strong> ${escapeHtml(e.to)}</span>
            <span>${escapeHtml(e.time)}</span>
          </div>
          <div class="subj">${escapeHtml(e.subject)}</div>
          <p>${escapeHtml(e.body)}</p>
        </div>
      `).join('');
    }
    modal.classList.remove('hidden');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  function renderDetailBody(app) {
    const msRows = MILESTONE_LABELS.map(m => {
      const val = (app.milestones && app.milestones[m.id]) || '—';
      return `<tr><td>${escapeHtml(m.label)}</td><td>${escapeHtml(val)}</td></tr>`;
    }).join('');

    const docs = app.documents || {};
    return `
      <div class="detail-block">
        <h4>Applicant &amp; Venture</h4>
        <div class="summary-grid summary-gap">
          <div class="summary-cell"><div class="s-label">Application ID</div><div class="s-val tabular">${escapeHtml(app.id)}</div></div>
          <div class="summary-cell"><div class="s-label">Status</div><div class="s-val"><span class="badge ${badgeClassFor(app.status)}">${escapeHtml(app.status)}</span></div></div>
          <div class="summary-cell"><div class="s-label">Applicant</div><div class="s-val">${escapeHtml(app.name)}</div></div>
          <div class="summary-cell"><div class="s-label">Institution</div><div class="s-val">${escapeHtml(app.institution)}</div></div>
          <div class="summary-cell"><div class="s-label">Email</div><div class="s-val">${escapeHtml(app.email)}</div></div>
          <div class="summary-cell"><div class="s-label">Contact</div><div class="s-val tabular">${escapeHtml(app.phone)}</div></div>
          <div class="summary-cell"><div class="s-label">Voucher / Scheme</div><div class="s-val">${IVPStore.getVoucherLabel(app.voucher)} — ${escapeHtml(app.scheme || 'IVP')}</div></div>
          <div class="summary-cell"><div class="s-label">Sector / Sub-sector</div><div class="s-val">${escapeHtml(app.sector)} / ${escapeHtml(app.subsector)}</div></div>
          <div class="summary-cell"><div class="s-label">Invention Type</div><div class="s-val">${escapeHtml(app.inventionType || '—')}</div></div>
          <div class="summary-cell"><div class="s-label">Total Project Cost</div><div class="s-val tabular">${formatINR(app.totalCost)}</div></div>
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
        <h4>Detailed Product &amp; Services Description</h4>
        <p>${escapeHtml(app.description)}</p>
      </div>
      <div class="detail-block">
        <h4>Scope, Need &amp; Advantages</h4>
        <p><strong>Scope:</strong> ${escapeHtml(app.scope || '—')}
<strong>Need:</strong> ${escapeHtml(app.need || '—')}
<strong>Competitive / Technical Advantage:</strong> ${escapeHtml(app.advantage || '—')}
<strong>Social &amp; Environmental Impact:</strong> ${escapeHtml(app.impact || '—')}
<strong>Collaboration:</strong> ${escapeHtml(app.collaboration || 'None')}
<strong>Tangible Benefits:</strong> ${escapeHtml(app.benefits || '—')}
<strong>Price Advantage:</strong> ${escapeHtml(app.priceAdv || '—')}</p>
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
    `;
  }

  // Session helpers
  const getApplicantSession = () => readJSON(KEYS.applicantSession, null);
  const setApplicantSession = (u) => u ? writeJSON(KEYS.applicantSession, u) : localStorage.removeItem(KEYS.applicantSession);

  const getMentorSession = () => readJSON(KEYS.mentorSession, null);
  const setMentorSession = (m) => m ? writeJSON(KEYS.mentorSession, m) : localStorage.removeItem(KEYS.mentorSession);

  const getAdminSession = () => readJSON(KEYS.adminSession, null);
  const setAdminSession = (a) => a ? writeJSON(KEYS.adminSession, a) : localStorage.removeItem(KEYS.adminSession);

  const saveDraft = (email, data) => writeJSON(KEYS.draftPrefix + email, data);
  const getDraft = (email) => readJSON(KEYS.draftPrefix + email, null);
  const clearDraft = (email) => localStorage.removeItem(KEYS.draftPrefix + email);

  /* ---- Theme (lamp toggle): light is default, dark persists in localStorage ---- */
  function getTheme() {
    try {
      return localStorage.getItem(KEYS.theme) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  function setTheme(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.classList.toggle('theme-dark', next === 'dark');
    document.documentElement.classList.toggle('theme-light', next === 'light');
    try { localStorage.setItem(KEYS.theme, next); } catch {}
    document.querySelectorAll('.lamp-knob').forEach(knob => {
      knob.setAttribute('aria-pressed', String(next === 'dark'));
      knob.setAttribute('aria-label', next === 'light'
        ? 'Light mode on, lamp off. Activate to switch to dark mode and light the lamp.'
        : 'Dark mode on, lamp lit. Activate to switch to light mode and turn the lamp off.');
    });
    return next;
  }

  function applyTheme() {
    return setTheme(getTheme());
  }

  function toggleTheme() {
    return setTheme(getTheme() === 'dark' ? 'light' : 'dark');
  }

  // Wire the lamp pull-knob: click (or Enter/Space when focused) pulls the string and toggles.
  function initLampToggle() {
    applyTheme();
    document.querySelectorAll('.lamp-knob').forEach(knob => {
      const pull = () => {
        const lamp = knob.closest('.theme-lamp');
        if (lamp) {
          lamp.classList.remove('pulling');
          void lamp.offsetWidth; // restart animation if clicked rapidly
          lamp.classList.add('pulling');
          setTimeout(() => lamp.classList.remove('pulling'), 480);
        }
        toggleTheme();
      };
      knob.addEventListener('click', pull);
      knob.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pull(); }
      });
    });
  }

  ensureSeed();

  return {
    AI_THRESHOLD,
    MENTORS,
    ADMIN,
    MILESTONE_LABELS,
    getApps,
    saveApps,
    getUsers,
    saveUsers,
    getEmails,
    logEmail,
    resetDemo,
    escapeHtml,
    formatINR,
    badgeClassFor,
    showToast,
    updateBadge,
    openInbox,
    closeModal,
    renderDetailBody,
    getApplicantSession,
    setApplicantSession,
    getMentorSession,
    setMentorSession,
    getAdminSession,
    setAdminSession,
    saveDraft,
    getDraft,
    clearDraft,
    getTheme,
    setTheme,
    applyTheme,
    toggleTheme,
    initLampToggle,
    getVoucherLabel
  };
})();
