# AIIC IVP Application Sub-Portal — Phase 1 (Static Frontend)

A minimal, distraction-free web sub-portal for the Innovation Voucher Programme (IVP)
at Arifa Innovation & Incubation Council (AIIC), with three completely separate user
spaces. Applicants never see mentor or admin controls.

Phase 1 is static only: all state lives in `localStorage`. Real LLM verification,
email/OTP delivery, and a server-side database are planned for Phase 2.

## Spaces

| Space | File | Purpose |
| --- | --- | --- |
| Applicant Portal | `index.html` | Registration + mock OTP, 5-step IVP wizard, personal status tracker |
| Mentor Workspace | `mentor.html` | Mentor login, assigned queue only, AI-check placeholder, approve / return with signature |
| Admin Workspace | `admin.html` | Admin login, pipeline overview, 100-mark rubric scoring |

## Run locally

No build step and no dependencies. Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000/
```

## Demo accounts (Phase 1 UI preview only)

- Mentor: `rajesh@aiic.org` / `priya@aiic.org` / `karthik@aiic.org` — password `mentor123`
- Admin: `admin@aiic.org` — password `admin123`
- Applicant: register with any name, phone, and email. A mock 6-digit verification
  code is shown on screen (new applicants only; returning applicants sign straight in).

Demo seed applications are created on first load. Use "Reset preview data" in the
mentor/admin workspace to restore them. All roles share one browser's `localStorage`,
so an application submitted as an applicant appears in the assigned mentor's queue.

## Rules baked into Phase 1

- Originality threshold: AI-generated content must be **strictly below 15%**
  (`IVPStore.AI_THRESHOLD` in `js/store.js`). The check is a placeholder slot ready
  for the Phase 2 LLM verifier; mentors can simulate a percentage in the UI preview.
- Evaluation rubric (100 marks, mentor-verified applications only): Innovation 45,
  Scalability 25, Economic Impact 20, Inclusivity & Diversity 10.
- Returned applications can be reopened by the applicant ("Edit & resubmit"),
  revised, and resubmitted under the same application ID.

## Structure

```text
index.html          Applicant portal (auth + wizard + status tracker)
mentor.html         Mentor workspace
admin.html          Admin workspace
css/styles.css      Design tokens and responsive layouts
js/store.js         Shared schema, seed data, localStorage helpers
js/applicant.js     Applicant OTP flow, wizard, validation, drafts, tracker
js/mentor.js        Mentor auth, queue filtering, approve/return
js/admin.js         Admin auth, pipeline, rubric scoring
site_logo_1769858651.png   AIIC logo
asf.webp            ASF Startup Forum logo
```

Design system: Claude.ai-inspired light theme by default — warm off-white `#fafafa`
page, white surfaces, near-black `#1a1a1a` text, blood red `#b91c1c` accent —
with the previous dark theme (near-black `#0a0a0a`, dark-white `#eaeaea` text)
available via the lamp toggle in the header. Pull the lamp string to switch
between light and dark; the lamp is dim and unlit in light mode and glows warm
in dark mode, and the choice is remembered in `localStorage`. Required documents
in the applicant wizard use drag-and-drop boxes (or click to browse). Source Serif 4
headings and brand names, Inter body/UI text, 6–8px radius, soft shadows, no
backdrop blur or hover animations. Vanilla HTML/CSS/JS, no frameworks. All styling
lives in the shared `css/styles.css` design tokens; pages and JS templates use
shared classes with no inline styles.

## Phase 2 hooks

`js/store.js` is written as a drop-in replacement point for a backend: swap the
`localStorage` helpers (`getApps`, `saveApps`, `getUsers`, `saveUsers`, `getEmails`,
session and draft helpers) for API calls, connect the AI originality slot to the LLM
verifier, and replace the mock OTP and notification log with real email delivery.
