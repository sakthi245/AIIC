<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>AIIC IVP Portal — README</title>
<style>
  /* ============ README INTERACTIVE STYLES ============ */
  :root {
    --ink: #112266;
    --accent: #0f766e;
    --dark-btn: #1a237e;
    --bg: #f6f8fc;
    --card-bg: #ffffff;
    --text: #1a1a1a;
    --muted: #64748b;
    --border: #e2e8f0;
    --success: #15803d;
    --warn: #b91c1c;
    --glow: rgba(15, 118, 110, 0.14);
  }

  * { box-sizing: border-box; }
  body {
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    line-height: 1.6;
    color: var(--text);
    background: var(--bg);
    margin: 0;
    padding: 0;
  }

  /* Header / Hero */
  header {
    background: linear-gradient(135deg, #112266 0%, #1a237e 100%);
    color: #fff;
    padding: 3rem 1.5rem;
    position: relative;
    overflow: hidden;
  }

  header h1 {
    margin: 0;
    font-size: 2.25rem;
    font-weight: 700;
    letter-spacing: -0.5px;
  }

  header .subtitle {
    margin-top: 0.5rem;
    opacity: 0.9;
    font-size: 1.1rem;
  }

  header .badge-row {
    margin-top: 1.5rem;
    display: flex;
    gap: 0.75rem;
    flex-wrap: wrap;
  }

  .badge {
    display: inline-flex;
    align-items: center;
    padding: 0.4rem 0.9rem;
    border-radius: 999px;
    font-size: 0.85rem;
    font-weight: 600;
    background: rgba(255,255,255,0.12);
    color: #fff;
    border: 1px solid rgba(255,255,255,0.25);
  }

  /* Container */
  .container {
    max-width: 1100px;
    margin: 0 auto;
    padding: 2rem 1.5rem;
  }

  h2 {
    font-size: 1.5rem;
    color: var(--ink);
    border-bottom: 2px solid var(--border);
    padding-bottom: 0.5rem;
    margin-top: 2.5rem;
  }

  h3 { font-size: 1.15rem; color: var(--ink); margin-top: 1.5rem; }
  p { margin: 0.75rem 0; }

  /* Cards */
  .card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 1.5rem;
    margin: 1.5rem 0;
  }

  .card {
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 1.5rem;
    box-shadow: 0 2px 8px var(--glow);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }

  .card:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(15, 118, 110, 0.2);
  }

  .card h4 { margin: 0 0 0.75rem 0; color: var(--accent); font-size: 1.1rem; }
  .card p { margin: 0; font-size: 0.95rem; color: var(--muted); }

  /* Flow chart containers */
  .flow-container {
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 1.5rem;
    margin: 1.5rem 0;
    overflow-x: auto;
  }

  .flow-title {
    font-size: 1.1rem;
    color: var(--ink);
    margin-bottom: 1rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .flow-title::before {
    content: '';
    width: 6px;
    height: 20px;
    background: var(--accent);
    border-radius: 3px;
  }

  /* Tables */
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 1rem 0;
    background: var(--card-bg);
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid var(--border);
  }

  th, td {
    padding: 0.875rem 1rem;
    text-align: left;
    border-bottom: 1px solid var(--border);
  }

  th {
    background: #f1f5f9;
    font-weight: 600;
    color: var(--ink);
    text-transform: uppercase;
    font-size: 0.8rem;
    letter-spacing: 0.5px;
  }

  tr:last-child td { border-bottom: none; }
  tr:hover td { background: #f8fafc; }

  /* Badges */
  .status-badge {
    display: inline-block;
    padding: 0.25rem 0.6rem;
    border-radius: 6px;
    font-size: 0.8rem;
    font-weight: 600;
  }

  .badge-pass { background: #dcfce7; color: #15803d; }
  .badge-warn { background: #fef3c7; color: #b45309; }
  .badge-fail { background: #fee2e2; color: #b91c1c; }
  .badge-neutral { background: #e2e8f0; color: #475569; }

  /* Code blocks */
  pre {
    background: #0f172a;
    color: #e2e8f0;
    padding: 1.25rem;
    border-radius: 8px;
    overflow-x: auto;
    font-family: 'Consolas', 'Monaco', monospace;
    font-size: 0.85rem;
    margin: 1rem 0;
  }

  code {
    font-family: 'Consolas', 'Monaco', monospace;
    background: #f1f5f9;
    padding: 0.15rem 0.4rem;
    border-radius: 4px;
    font-size: 0.875rem;
  }

  /* Interactive toggle */
  .toggle-section {
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: 10px;
    margin: 1.5rem 0;
    overflow: hidden;
  }

  .toggle-header {
    padding: 1rem 1.5rem;
    background: #f8fafc;
    border-bottom: 1px solid var(--border);
    cursor: pointer;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 600;
    color: var(--ink);
  }

  .toggle-content {
    padding: 1.5rem;
    display: none;
  }

  .toggle-content.open { display: block; }

  /* Steps */
  .steps {
    display: flex;
    gap: 1rem;
    margin: 1.5rem 0;
    overflow-x: auto;
    padding-bottom: 1rem;
  }

  .step {
    flex: 0 0 auto;
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 1rem;
    width: 200px;
    box-shadow: 0 2px 8px var(--glow);
    transition: all 0.2s ease;
  }

  .step:hover { border-color: var(--accent); }

  .step-number {
    font-size: 2rem;
    font-weight: 800;
    color: var(--accent);
    line-height: 1;
  }

  .step-title {
    font-weight: 600;
    margin: 0.5rem 0 0.25rem 0;
    color: var(--ink);
  }

  .step-desc { font-size: 0.85rem; color: var(--muted); }

  /* Animations */
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.6; }
  }

  .pulse { animation: pulse 2s infinite; }

  @keyframes slideIn {
    from { transform: translateY(20px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }

  .slide-in { animation: slideIn 0.6s ease-out forwards; }

  /* Footer */
  footer {
    margin-top: 3rem;
    padding: 2rem;
    border-top: 1px solid var(--border);
    color: var(--muted);
    font-size: 0.9rem;
    text-align: center;
  }

  /* Responsive */
  @media (max-width: 768px) {
    header h1 { font-size: 1.75rem; }
    .container { padding: 1rem; }
    .steps { flex-direction: column; }
    .step { width: 100%; }
  }
</style>
</head>
<body>

<!-- ============ HERO ============ -->
<header>
  <h1>AIIC IVP Application Portal</h1>
  <div class="subtitle">Innovation Voucher Programme &mdash; Arifa Innovation &amp; Incubation Council</div>
  <div class="badge-row">
    <span class="badge">Applicant Portal</span>
    <span class="badge">Mentor Workspace</span>
    <span class="badge">Admin Workspace</span>
    <span class="badge">AI Check &lt; 15%</span>
    <span class="badge">Brevo OTP Mail</span>
    <span class="badge">PostgreSQL Backend</span>
    <span class="badge">Phase 1 + Phase 2</span>
  </div>
</header>

<div class="container">

  <!-- ============ OVERVIEW ============ -->
  <section class="slide-in">
    <h2>Overview</h2>
    <p>The AIIC IVP Application Portal is a role-separated web application for the Innovation Voucher Programme (IVP). It provides three dedicated workspaces &mdash; <strong>Applicant</strong>, <strong>Mentor</strong>, and <strong>Admin</strong> &mdash; each with its own dedicated page, login flow, and feature set. Applicants never see mentor or admin controls.</p>
    <p>The portal handles the complete application lifecycle: registration with OTP email verification, a multi-step application wizard, AI-generated content checking (&lt; 15% threshold), mentor approval, and admin evaluation with a 100-mark rubric.</p>
  </section>

  <!-- ============ ARCHITECTURE ============ -->
  <section class="slide-in">
    <h2>System Architecture</h2>
    <div class="flow-container">
      <div class="flow-title">Application Pipeline Flow</div>
      <pre><code>mermaid
graph TD
    A[Applicant Registration] --> B[OTP Verification Email]
    B --> C[Signed In]
    C --> D[5-Step Application Wizard]
    D --> E[AI Content Detection]
    E --> F{AI Score &lt; 15%?}
    F -->|Yes| G[Pending Mentor Review]
    F -->|No| H[Flagged - High AI]
    H --> I[Applicant Resubmits]
    I --> D
    G --> J[Mentor Review Queue]
    J --> K{Mentor Decision}
    K -->|Approve| L[Mentor Verified - Forward to Admin]
    K -->|Return| M[Returned for Revision]
    M --> D
    L --> N[Admin Evaluation Queue]
    N --> O[100-Mark Rubric Scoring]
    O --> P{Score &gt;= 50?}
    P -->|Yes| Q[Approved by Admin]
    P -->|No| R[Evaluated - Not Approved]
    Q --> S[Email Notification to Applicant]
    R --> S
    style A fill:#e1f5fe,stroke:#01579b,stroke-width:2px
    style G fill:#fff9c4,stroke:#fbc02d,stroke-width:2px
    style L fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px
    style Q fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px
    style H fill:#ffebee,stroke:#c62828,stroke-width:2px
  </code></pre>
    </div>

    <div class="flow-container">
      <div class="flow-title">Role-Based Workspace Separation</div>
      <pre><code>mermaid
graph LR
    subgraph Applicant [Applicant Workspace - index.html]
      A1[Register & OTP] --> A2[Application Wizard]
      A2 --> A3[Document Upload]
      A3 --> A4[Submit]
      A4 --> A5[Status Tracker]
    end
    subgraph Mentor [Mentor Workspace - mentor.html]
      M1[Login] --> M2[Assigned Applications]
      M2 --> M3[Inspect Proposal]
      M3 --> M4[Approve or Return]
      M4 --> M5[Forward to Admin]
    end
    subgraph Admin [Admin Workspace - admin.html]
      Ad1[Login] --> Ad2[All Applications Pipeline]
      Ad2 --> Ad3[Rubric Scoring 100 Marks]
      Ad3 --> Ad4[Save & Notify]
    end
    A5 -.->|Read-only| M2
    M5 -.->|Forwarded| Ad2
    style Applicant fill:#e3f2fd,stroke:#1565c0,stroke-width:3px
    style Mentor fill:#e8f5e9,stroke:#2e7d32,stroke-width:3px
    style Admin fill:#fff3e0,stroke:#ef6c00,stroke-width:3px
  </code></pre>
    </div>
  </section>

  <!-- ============ THREE WORKSPACES ============ -->
  <section>
    <h2>Three User Workspaces</h2>
    <div class="card-grid">
      <div class="card">
        <h4>Applicant Portal</h4>
        <p>Students, aspiring entrepreneurs, and early-stage startups register, verify via OTP, complete a 5-step application wizard, upload 5 required documents, and track submission status.</p>
        <div class="toggle-section">
          <div class="toggle-header" onclick="this.nextElementSibling.classList.toggle('open')">Applicant Steps <span>▼</span></div>
          <div class="toggle-content">
            <div class="steps">
              <div class="step"><div class="step-number">1</div><div class="step-title">Register & Verify</div><div class="step-desc">Name, institution, email, phone + 6-digit OTP</div></div>
              <div class="step"><div class="step-number">2</div><div class="step-title">Venture & Classification</div><div class="step-desc">Mentor, title, product, voucher type, sector</div></div>
              <div class="step"><div class="step-number">3</div><div class="step-title">Proposal & Impact</div><div class="step-desc">Problem, solution, description, scope, impact</div></div>
              <div class="step"><div class="step-number">4</div><div class="step-title">Budget & Milestones</div><div class="step-desc">Total cost + 6-row milestone table</div></div>
              <div class="step"><div class="step-number">5</div><div class="step-title">Documents & Submit</div><div class="step-desc">Aadhaar, PPT, prototype, testing, MSME</div></div>
            </div>
          </div>
        </div>
      </div>
      <div class="card">
        <h4>Mentor Workspace</h4>
        <p>Dr. Rajesh, Ms. Priya, Mr. Karthik review only their assigned applications, inspect full proposals, check AI originality status, and approve or return for revision with a digital signature.</p>
        <div class="toggle-section">
          <div class="toggle-header" onclick="this.nextElementSibling.classList.toggle('open')">Mentor Actions <span>▼</span></div>
          <div class="toggle-content">
            <ul style="margin:0; padding-left:1.2rem;">
              <li>View assigned applications only</li>
              <li>Inspect full proposal details</li>
              <li>Check AI content percentage (&lt; 15%)</li>
              <li>Approve & forward to Admin</li>
              <li>Return for revision with notes</li>
              <li>Digital mentor signature</li>
            </ul>
          </div>
        </div>
      </div>
      <div class="card">
        <h4>Admin Workspace</h4>
        <p>AIIC evaluation admin team views the full pipeline, scores mentor-verified applications using a 100-mark rubric, and sends evaluation notifications to applicants.</p>
        <div class="toggle-section">
          <div class="toggle-header" onclick="this.nextElementSibling.classList.toggle('open')">Admin Actions <span>▼</span></div>
          <div class="toggle-content">
            <ul style="margin:0; padding-left:1.2rem;">
              <li>View all applications pipeline</li>
              <li>Filter by status (Ready to score, Evaluated, etc.)</li>
              <li>Score 4 rubric categories (100 marks)</li>
              <li>Save marks & notify applicant</li>
              <li>Escalate/override AI check decisions</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ============ AI CONTENT VALIDATION ============ -->
  <section>
    <h2>AI Content Validation System</h2>
    <p>All submitted narrative content passes through a two-layer AI detection pipeline to ensure originality. The strict threshold is <strong>&lt; 15% AI-generated content</strong>.</p>
    <div class="flow-container">
      <div class="flow-title">Two-Layer Adjudication Logic</div>
      <pre><code>mermaid
graph TD
    Start[Narrative Text Submitted] --> L1[Layer 1: GPTtrace AI Detection]
    L1 --> P1{AI % &lt; 15%?}
    P1 -->|Yes| PASS[Final Verdict: PASS]
    P1 -->|No| L2[Layer 2: Qwen2.5-3B Verification]
    L2 --> P2{Qwen Verdict?}
    P2 -->|Human| FALSE_PASS[Final Verdict: PASS - False Positive Override]
    P2 -->|AI| FLAG[Final Verdict: FLAG]
    P2 -->|Inconclusive| FLAG2[Final Verdict: FLAG]
    FLAG --> Email[Send Flag Email to Applicant]
    FALSE_PASS --> Email2[Proceed to Mentor Review]
    PASS --> Email2
    style PASS fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px
    style FLAG fill:#ffebee,stroke:#c62828,stroke-width:2px
    style L1 fill:#e3f2fd,stroke:#1565c0,stroke-width:2px
    style L2 fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px
  </code></pre>
    </div>
    <table>
      <thead><tr><th>Layer</th><th>Component</th><th>Purpose</th><th>Status</th></tr></thead>
      <tbody>
        <tr><td><strong>Layer 1</strong></td><td>GPTtrace (nakas/gpttrace-ettin150-text-v5e)</td><td>Primary AI probability detection on narrative text</td><td><span class="status-badge badge-pass">Implemented</span></td></tr>
        <tr><td><strong>Layer 2</strong></td><td>Qwen2.5-3B-Instruct</td><td>Semantic verification to prevent false positives</td><td><span class="status-badge badge-warn">Placeholder</span></td></tr>
        <tr><td><strong>Adjudication</strong></td><td>Three-layer decision logic</td><td>PASS / FLAG / PENDING with reasoning</td><td><span class="status-badge badge-pass">Implemented</span></td></tr>
      </tbody>
    </table>
  </section>

  <!-- ============ DATABASE ============ -->
  <section>
    <h2>Database Schema (PostgreSQL)</h2>
    <table>
      <thead><tr><th>Table</th><th>Purpose</th><th>Key Columns</th></tr></thead>
      <tbody>
        <tr><td><strong>applicants</strong></td><td>Applicant registrations</td><td>id, name, email, phone, institution, email_verified</td></tr>
        <tr><td><strong>mentors</strong></td><td>Mentor accounts</td><td>id, name, email, specialty, password_hash</td></tr>
        <tr><td><strong>admins</strong></td><td>Admin accounts</td><td>id, name, email, password_hash</td></tr>
        <tr><td><strong>applications</strong></td><td>IVP application submissions</td><td>id, applicant_id, title, status, ai_percentage, marks, mentor_signature</td></tr>
        <tr><td><strong>ai_content_checks</strong></td><td>AI verification audit trail</td><td>layer1_ai_percentage, layer2_verdict, final_verdict, reviewer_notes</td></tr>
        <tr><td><strong>email_logs</strong></td><td>Sent email records</td><td>recipient, subject, body, sent_at, status</td></tr>
        <tr><td><strong>otp_codes</strong></td><td>OTP verification codes</td><td>email, code, expires_at, used</td></tr>
      </tbody>
    </table>
  </section>

  <!-- ============ API ENDPOINTS ============ -->
  <section>
    <h2>Backend API Endpoints</h2>
    <table>
      <thead><tr><th>Method</th><th>Endpoint</th><th>Role</th><th>Description</th></tr></thead>
      <tbody>
        <tr><td>POST</td><td>/auth/applicant/register</td><td>Applicant</td><td>Register + send OTP email</td></tr>
        <tr><td>POST</td><td>/auth/applicant/verify-otp</td><td>Applicant</td><td>Verify OTP + issue JWT</td></tr>
        <tr><td>POST</td><td>/auth/mentor/login</td><td>Mentor</td><td>Mentor login</td></tr>
        <tr><td>POST</td><td>/auth/admin/login</td><td>Admin</td><td>Admin login</td></tr>
        <tr><td>POST</td><td>/applicant/applications</td><td>Applicant</td><td>Submit application (+ AI check)</td></tr>
        <tr><td>GET</td><td>/applicant/applications</td><td>Applicant</td><td>View own applications</td></tr>
        <tr><td>GET</td><td>/mentor/applications</td><td>Mentor</td><td>View assigned applications</td></tr>
        <tr><td>POST</td><td>/mentor/applications/{id}/approve</td><td>Mentor</td><td>Approve & forward to Admin</td></tr>
        <tr><td>POST</td><td>/mentor/applications/{id}/return</td><td>Mentor</td><td>Return for revision</td></tr>
        <tr><td>GET</td><td>/admin/applications</td><td>Admin</td><td>View all applications</td></tr>
        <tr><td>POST</td><td>/admin/applications/{id}/marks</td><td>Admin</td><td>Save 100-mark rubric scores</td></tr>
        <tr><td>GET</td><td>/ai-check/{id}</td><td>All</td><td>View AI check results</td></tr>
        <tr><td>POST</td><td>/ai-check/re-run/{id}</td><td>Applicant</td><td>Re-run AI check after revision</td></tr>
        <tr><td>POST</td><td>/ai-check/escalate/{id}</td><td>Admin</td><td>Override AI check verdict</td></tr>
        <tr><td>GET</td><td>/emails</td><td>All</td><td>View email log</td></tr>
      </tbody>
    </table>
  </section>

  <!-- ============ EMAIL NOTIFICATIONS ============ -->
  <section>
    <h2>Email Notifications (Brevo)</h2>
    <table>
      <thead><tr><th>Trigger</th><th>Recipient</th><th>Content</th></tr></thead>
      <tbody>
        <tr><td>Registration</td><td>Applicant</td><td>6-digit OTP verification code</td></tr>
        <tr><td>Application Submitted</td><td>Applicant</td><td>Confirmation + assigned mentor</td></tr>
        <tr><td>AI Content Flagged</td><td>Applicant</td><td>Flag notice + resubmission link</td></tr>
        <tr><td>Returned by Mentor</td><td>Applicant</td><td>Mentor feedback + revision request</td></tr>
        <tr><td>Approved by Admin</td><td>Applicant</td><td>Approval + final score /100</td></tr>
        <tr><td>Evaluated by Admin</td><td>Applicant</td><td>Evaluation result + score</td></tr>
      </tbody>
    </table>
    <p>Note: Mentor approval does <strong>not</strong> send an email &mdash; only Admin approval triggers a notification to the applicant.</p>
  </section>

  <!-- ============ VOUCHERS ============ -->
  <section>
    <h2>Voucher Pricing</h2>
    <div class="card-grid">
      <div class="card">
        <h4>Voucher A</h4>
        <p><strong>₹3,00,000</strong></p>
        <p>Idea to Prototype</p>
      </div>
      <div class="card">
        <h4>Voucher B</h4>
        <p><strong>₹7,00,000</strong></p>
        <p>Prototype to Market</p>
      </div>
    </div>
  </section>

  <!-- ============ EVALUATION RUBRIC ============ -->
  <section>
    <h2>Admin Evaluation Rubric (100 Marks)</h2>
    <table>
      <thead><tr><th>Criterion</th><th>Max Marks</th><th>Weight</th></tr></thead>
      <tbody>
        <tr><td>Innovation</td><td>45</td><td>45%</td></tr>
        <tr><td>Scalability</td><td>25</td><td>25%</td></tr>
        <tr><td>Economic Impact</td><td>20</td><td>20%</td></tr>
        <tr><td>Inclusivity & Diversity</td><td>10</td><td>10%</td></tr>
        <tr><td><strong>Total</strong></td><td><strong>100</strong></td><td><strong>100%</strong></td></tr>
      </tbody>
    </table>
    <p>Minimum passing score: <strong>50/100</strong>. Applications scoring below 50 are evaluated but not approved.</p>
  </section>

  <!-- ============ DEMO CREDENTIALS ============ -->
  <section class="toggle-section">
    <div class="toggle-header" onclick="this.nextElementSibling.classList.toggle('open')">Demo Credentials <span>▼</span></div>
    <div class="toggle-content">
      <table>
        <thead><tr><th>Role</th><th>Email</th><th>Password</th></tr></thead>
        <tbody>
          <tr><td>Mentor</td><td>rajesh@aiic.org</td><td>mentor123</td></tr>
          <tr><td>Mentor</td><td>priya@aiic.org</td><td>mentor123</td></tr>
          <tr><td>Mentor</td><td>karthik@aiic.org</td><td>mentor123</td></tr>
          <tr><td>Admin</td><td>admin@aiic.org</td><td>admin123</td></tr>
          <tr><td>Applicant</td><td>Register via UI</td><td>OTP via email</td></tr>
        </tbody>
      </table>
    </div>
  </section>

  <!-- ============ SETUP ============ -->
  <section>
    <h2>Quick Start</h2>
    <div class="toggle-section">
      <div class="toggle-header" onclick="this.nextElementSibling.classList.toggle('open')">Frontend Only (Static) <span>▼</span></div>
      <div class="toggle-content">
        <pre><code># Serve the frontend
python3 -m http.server 8877
# Visit http://localhost:8877/index.html
</pre></div>
      </div>
    </div>
    <div class="toggle-section">
      <div class="toggle-header" onclick="this.nextElementSibling.classList.toggle('open')">Backend (FastAPI + PostgreSQL) <span>▼</span></div>
      <div class="toggle-content">
        <pre><code># 1. Install PostgreSQL and create database
sudo apt install postgresql postgresql-contrib
sudo -u postgres psql -c "CREATE DATABASE aiic_ivp;"

# 2. Run schema
psql -U postgres -d aiic_ivp -f backend/setup.sql

# 3. Configure environment
cp backend/.env.example backend/.env
# Add your Brevo API key and SECRET_KEY to .env

# 4. Install dependencies
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# 5. Start
./start.sh
# API: http://localhost:8000
# Docs: http://localhost:8000/docs
</pre></div>
      </div>
    </div>
  </section>

  <!-- ============ FOOTER ============ -->
  <footer>
    <p><strong>AIIC IVP Application Portal</strong> &mdash; Arifa Innovation &amp; Incubation Council</p>
    <p>Built with vanilla HTML/CSS/JS frontend and FastAPI + PostgreSQL backend</p>
    <p>AI Originality Threshold: strictly &lt; 15% | Voucher A: ₹3,00,000 | Voucher B: ₹7,00,000</p>
  </footer>

</div>

<script>
  // Interactive elements initialization
  document.addEventListener('DOMContentLoaded', function() {
    // Add pulse effect to status badges
    document.querySelectorAll('.status-badge').forEach(function(badge) {
      if (badge.classList.contains('badge-pass')) {
        badge.classList.add('pulse');
      }
    });
  });
</script>
</body>
</html>
