## Filos: Next-Gen AI Social Platform — Implementation Plan

A staged plan to evolve the existing Filos app (React + Vite + Tailwind + Lovable Cloud/Supabase) into a multi-role, AI-powered social platform with Instagram-style UX, brand collaborations, and AI trust features.

---

### Phase 1 — Normal Profile Mode (Instagram-like)

Add a clean, minimal profile experience alongside the existing "vibes" profile.

- New `profile_mode` column on `profiles`: `'expressive' | 'classic'` (default: existing users keep `expressive`).
- New `ClassicProfile.tsx` page component:
  - White/dark theme via existing semantic tokens (no hardcoded colors).
  - Header: avatar, display name, username, bio, website link.
  - Stats row: posts / followers / following (clickable → list modals).
  - Action buttons: Follow / Message / Share.
  - Tabs: Posts grid (3-col), Reels (vertical thumbs), Tagged.
  - Story highlights row (circular).
- Toggle in Settings → "Profile Style: Expressive / Classic".
- Dark mode toggle stored in `profiles.ui_theme` (`'light' | 'dark' | 'system'`).
- Reuse existing `useUserProfile`, `posts`, `clips` data — no schema duplication.

---

### Phase 2 — Role-Based Accounts (User / MSME / Creator)

Extend signup into a multi-step onboarding with role selection.

- DB changes:
  - Add `account_type` enum: `'user' | 'msme' | 'creator'` on `profiles`.
  - New `business_profiles` table (msme): business_name, category, website, description, logo_url, contact_email, contact_phone, social_links jsonb.
  - New `creator_profiles` table: niche, categories[], social_links jsonb, media_kit_url, audience_demographics jsonb, rate_card jsonb.
  - RLS: owners manage their own row; public read on display fields.
- Onboarding flow (`/auth/onboarding`):
  - Step 1: Pick role (3 cards).
  - Step 2: Common fields (name, username, avatar, bio, interests).
  - Step 3: Role-specific fields (rendered conditionally).
  - Step 4: Done → redirect to feed.
- Update `handle_new_user()` trigger to default `account_type='user'`; onboarding upgrades it.
- Role badges on profiles ("MSME", "Creator").

---

### Phase 3 — Ads & Collaboration Marketplace

- DB:
  - `ad_campaigns` (msme owner, title, creative_url, target jsonb {interests, age_range, location, categories}, budget, status, starts_at, ends_at, metrics jsonb).
  - `collab_requests` (business_id, creator_id, message, offer_amount, deliverables jsonb, status: pending/accepted/rejected/completed).
  - `collab_messages` (thread per request, reuses messages pattern).
- MSME Dashboard (`/business/dashboard`):
  - Create Campaign wizard, audience targeting, budget.
  - Campaign analytics (impressions, clicks, CTR — start with computed from `ad_impressions` table).
  - Creator search with filters (niche, follower range, engagement).
  - Send collab request flow.
- Creator Dashboard (`/creator/dashboard`):
  - Inbox of brand offers with accept/reject.
  - Active partnerships, earnings overview, performance per campaign.
- Feed integration: ad slots every N posts marked with "Sponsored" label.

---

### Phase 4 — AI Fact-Check System

Use Lovable AI Gateway via edge function (no extra keys).

- New edge function `fact-check`:
  - Input: post text + media URLs.
  - Calls `google/gemini-3-flash-preview` with structured tool-call output: `{ verdict: 'verified'|'suspicious'|'false'|'unverifiable', confidence: 0-1, reasoning, sources[] }`.
  - Stores result in `post_fact_checks` table (post_id, verdict, confidence, reasoning, checked_at).
- Trigger: on post create (background fetch), and on-demand "Re-check" button.
- UI:
  - Badge under caption: ✓ AI Verified / ⚠ Suspicious / ✕ Likely False.
  - Tap → modal with reasoning + sources.
  - Auto warning overlay on `false` content (click-through).
- Reports table `content_reports` for user-flagged misinformation, processed by same function.

---

### Phase 5 — Cross-Cutting Polish

- Realtime: subscribe to `collab_requests` and `ad_campaigns` for live dashboards.
- Skeletons for new pages (classic profile, dashboards).
- Storage buckets: `business-logos`, `media-kits` (RLS: owner write, public read).
- All new colors/tokens added to `index.css` + `tailwind.config.ts` (HSL semantic tokens).

---

### Suggested build order (one phase per prompt)

1. **Phase 1** — Classic Profile + dark mode (frontend-heavy, 1 migration).
2. **Phase 2** — Role onboarding + role tables (largest schema change).
3. **Phase 3** — Ads + collab (depends on Phase 2).
4. **Phase 4** — AI fact-check (independent, can ship anytime after Phase 1).

---

### Technical notes

- All AI runs server-side via edge functions using `LOVABLE_API_KEY` (already present).
- Roles enforced via a `user_roles` table + `has_role()` security definer function (avoids RLS recursion) for admin/moderator actions.
- JWT/RBAC handled by Supabase Auth + RLS — no custom auth server needed.
- Mobile-first; Capacitor Android already supported via existing `getOAuthRedirectUri()`.

---

**Recommended next step:** approve this plan, then I'll implement **Phase 1 (Classic Profile + dark mode)** first since it's frontend-only and ships the most visible UX change fastest. Reply with which phase to start, or "all phases sequentially".