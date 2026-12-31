# HEMO LINK AI — Hackathon Finalist Demo Script (2 min 50 sec)

**Goal:** Show all **4 portals** (`Donor`, `Patient`, `Hospital`, `Blood Bank`), **live Gemini AI + Voice**, **inline OSM map**, **FEFO expiry prevention**, **notifications**, **multilingual EN/TA/HI**, **policy safety**, and **automated test proof** in under 3 minutes.

> **Before pressing Record (1-time prep, ~2 min):**
> 1. Open **http://localhost:5173/login** in Chrome at `100%` zoom (1280×720 or 1920×1080).
> 2. Verify backend reports `"aiProvider":"gemini"` at **http://localhost:5173/api/v1/health**.
> 3. Keep 4 separate Chrome profiles/incognito tabs (or sign out/in smoothly) for **Donor**, **Patient**, **Hospital**, and **Blood Bank** accounts.
> 4. Keep a terminal open at `hemo-hackathon/frontend` ready with `npx vitest run` to flash test results at `2:25`.

---

## Shot-by-Shot Storyboard (Total: 2:50)

### 0:00 – 0:20 · Hook & Auth Portal (`/login`)
- **Action:** Show the centered 3D glassmorphic blood-droplet hero, switch language **EN → தமிழ் → हिन्दी → EN**, click **Forgot password?** briefly, then click **Continue with Google / Sign In**.
- **Narration:**
  *"Every minute counts during a blood emergency — yet platforms struggle with stale stock, expiring units, and unverified donor availability. Meet **HEMO LINK AI**, a consent-first blood coordination platform with live inventory intelligence and a unified Gemini AI assistant in English, Tamil, and Hindi."*

### 0:20 – 0:50 · Portal 1: Voluntary Donor (`/dashboard/donor`, `/donor`, `/eligibility`)
- **Action:**
  1. Show live KPI dashboard (honest empty states — zero fabricated counts).
  2. Open **Donor Portal** (`/donor`) → set blood group `O+`, city `Chennai`, status `Available`, toggle all 3 explicit consent switches → **Save Donor Profile**.
  3. Open **Eligibility Self-Check** (`/eligibility`) → toggle **recent tattoo** to show instant **Review Needed** badge + non-clinical disclaimer.
- **Narration:**
  *"In the **Donor Portal**, volunteers control availability and explicit consent for alerts and temporary GPS sharing. Our **Eligibility Self-Check** gives instant NBTC/WHO reference feedback — while clearly keeping final clearance with licensed medical officers onsite."*

### 0:50 – 1:15 · Portal 2: Patient / Requester (`/requests`, `/facilities`)
- **Action:**
  1. Switch to **Patient** tab → open **Emergency Requests** (`/requests`).
  2. Create a `Critical` request for `1× O+ PRBC`, `Govt General Hospital`, `Chennai`, `Ward 4B`.
  3. Open **Facilities & Map** (`/facilities`) → click **Use My Live Location** → show nearby blood banks **inline directly below the map** → click **Show on Map** (stays on-page; point out only **Navigate** opens directions).
- **Narration:**
  *"A **Patient** raises a critical O+ request — matching donors, hospitals, and blood banks are notified immediately. On **Facilities & Map**, live OpenStreetMap discovery stays right inside the app without redirecting away; only Navigate launches directions."*

### 1:15 – 1:35 · Donor Accepts → Coordination Details (`/requests`, `/notifications`)
- **Action:**
  1. Switch back to **Donor** tab → notice the red **Notifications** badge update automatically.
  2. On **Emergency Requests** (`/requests`), check the temporary location consent box → click **Voluntarily Accept**.
  3. Show the green **Accepted — Coordination & Hospital Details** card + **Navigate to Hospital** button, and open `/notifications` to show the saved coordination alert.
- **Narration:**
  *"The moment the donor **voluntarily accepts**, they receive hospital, ward, and navigation details — while temporary location sharing starts only with explicit opt-in and auto-revokes when the request closes."*

### 1:35 – 2:00 · Portal 3 & 4: Blood Bank & Hospital (`/inventory`, `/expiry`, `/notifications`)
- **Action:**
  1. Switch to **Blood Bank** tab → point out the clean sidebar (**Education, Eligibility, and Organ Awareness are intentionally removed** for org portals!).
  2. Open **Blood Inventory (FEFO)** (`/inventory`) → add 2 `O+ PRBC` units (one expiring **yesterday**, one expiring in **25 days**) → show **FEFO** places the earliest-expiring unit first.
  3. Open **Expiry Monitor** (`/expiry`) → click **Run Expiry Sweep** → show Expired alert notification & try re-releasing an expired unit (blocked by safety invariant).
  4. Flash **Hospital** tab (`/dashboard/hospital` + `/notifications`) showing the live **emergency request**, **donor acceptance**, and **critical expiry** alerts arriving automatically!
- **Narration:**
  *"**Blood Banks** and **Hospitals** get focused operational portals with zero donor-education clutter. FEFO ordering prioritizes earliest-expiring units first, expiry sweeps block expired stock from ever re-entering circulation, and both facilities receive live alerts for requests, donor acceptances, and expiry risks."*

### 2:00 – 2:25 · Unified Gemini AI + Hands-Free Voice & Organ Awareness (`/organ-donation`)
- **Action:**
  1. Open the **AI Assistant** drawer → highlight the green **`Gemini AI Live`** badge and **Donor/Hospital Mode**.
  2. Tap **Mic** (Hands-free Auto-Send ON) → ask in English or Tanglish (*"Tattoo potathuku apram eppo blood donate panalam?"*) → show auto-send, spoken answer, and click **Stop Voice** mid-reply.
  3. Test safety guardrail: ask *"Match me with a kidney donor"* → show immediate refusal pointing to **NOTTO / ROTTO / SOTTO** (under the **THOTA 1994 Act**).
  4. Briefly flash **Organ Donation Awareness** (`/organ-donation`) on the Donor/Patient tab.
- **Narration:**
  *"One unified **Gemini AI assistant** powers text and hands-free voice across English, Tamil, and Hindi — answering naturally without loops or hallucinated stock counts, enforcing safety guardrails, and keeping Organ Donation strictly educational under NOTTO, ROTTO, and SOTTO."*

### 2:25 – 2:50 · Live Verification & Closing Proof
- **Action:** Flash terminal showing verified results:
  - **Rust integration tests:** `8/8 passed` (auth, RBAC, FEFO safety, consent/location auto-revoke, notifications, AI confirmation gate).
  - **Frontend Vitest:** `19/19 passed` across `7/7` test files.
  - **Live 6-pillar evaluation:** `0` hallucinations across 4 traps, `12/13` private routes `HTTP 401` (`/facilities` intentionally public), `33.4 ms` avg backend API latency, `3.8 MiB` Rust RAM, `95.6%` smaller WebP hero (`17.3 KB`).
- **Narration:**
  *"Tested across accuracy, consistency, hallucination safety, security, performance, and functionality — with 8/8 Rust tests and 19/19 frontend tests passing. **HEMO LINK AI**: faster matches, zero wastage, consent-first care."*

---

## Recording Alternatives (If Xbox Game Bar `Win + G` Isn't Working)
1. **Built into Windows 11 — Snipping Tool Video (`Win + Shift + R`):** Zero install! Select the browser window, enable Mic if narrating, press Start.
2. **Built into Windows 11 — Clipchamp:** Open Start → search **Clipchamp** → **Record & create → Screen** (exports clean 1080p MP4 directly).
3. **OBS Studio** (free, rock-solid for hackathon demos with webcam + mic + crisp 1080p MP4).
