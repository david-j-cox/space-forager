# Space Forager — Pre-Launch TODO

## Must-Fix Before Data Collection

- [ ] **Fill in OSF credentials and Prolific completion URL in config.js**
  - `osf.token`: empty — needs a real OSF personal access token (https://osf.io/settings/tokens/)
  - `osf.nodeId`: empty — needs the OSF project node ID
  - `prolific.completionUrl`: contains placeholder `XXXXXXX` — needs real Prolific study completion code
  - Without these, data upload silently falls back to local download and participants won't get credited

- [ ] **Expand informed consent to meet IRB requirements**
  - Current consent (index.html) is a single sentence — won't pass IRB review
  - Needs: study title/purpose, risks/benefits, right to withdraw, data retention policy, researcher contact info, IRB approval number
  - Consider a separate consent modal or expanding the start screen

- [ ] **Harden OSF upload with retry logic, timeout, and error logging**
  - No retry on transient network failures — data lost permanently
  - No fetch timeout — can hang indefinitely
  - No console.error — upload failures are silent and undiagnosable
  - Add: AbortController timeout (~15s), 2-3 retries, sessionStorage safety net, visible "Download your data" fallback button

- [ ] **Add beforeunload guard to prevent accidental data loss**
  - Closing the browser tab during gameplay or upload loses all data
  - Add `beforeunload` listener active from game start until upload confirmed

- [ ] **Test full game with real OSF upload before launch**
  - Play through all 9 phases with valid OSF credentials
  - Verify JSON uploads to OSF, download it, open in analysis.html — all 5 tabs work
  - Test `phaseOrder: 'random'` and `latin_square` — confirm CONFIG.phases not mutated
  - Verify Prolific redirect, zero console errors throughout

## Should-Fix (High Value)

- [ ] **Add test/demo mode via URL parameter**
  - `?mode=demo` — shortens phase durations (~15s), skips OSF upload, shows "DEMO MODE" banner
  - Lets researchers test the full flow without polluting real data or needing valid credentials
  - Optional: `?mode=demo&phases=baseline,delay` to test specific phases

- [ ] **Add end-to-end game flow test to test_all.js**
  - Current 244 tests are all unit-level — no integration coverage
  - Simulate: phase transitions in correct order, endGame after last phase, event log completeness, phase_summary events, counterbalancing validity

## Decide Based on Study Needs

- [ ] **Mobile/touch support**
  - Only mouse click/mousemove events are bound — mobile participants can't play
  - Options: (a) add touch event listeners (~30 min), (b) block mobile with "use desktop" message (~10 min), (c) ignore if pool is desktop-only
