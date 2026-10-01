# FILOS Drops — Implementation Plan

"Don't just post it. Drop it." Drops are temporary (24h), collaborative moments around a place, event or purpose. Built on the existing auth, profiles, media storage, messaging and AI setup — nothing working gets rewritten.

## Phase 1 — Core Drops (this build)
1. **Create Drop** (full-screen, story-style): photo/video/text, caption, location (browser GPS + place name), music (title/artist tag), stickers (emoji/text overlays), poll, event info (title, date, venue). Voice note recorded in-browser.
2. **Privacy step**: "Who can see?" Friends / Circle / Nearby / Public, and "Who can contribute?" Only me / Invited / Friends / Anyone.
3. **Temporary**: every Drop expires after 24h with a live countdown; expired Drops are hidden unless saved to Memories.
4. **Drop detail page**: header with title, place, live "people here" count and avatars; content tabs All / Photos / Videos / Text / Voice; "Add to the Drop" button for contributors.
5. **Story viewer**: tap through contributions with progress bars, sticker/caption/location overlays, reactions, and a message box (like the reference screenshot).
6. **Live together**: new contributions, reactions, comments and poll votes appear instantly for everyone viewing.
7. **Join Drop**: join button, member list, "and N others are here".
8. **Discover**: "Drops Near You" with filters (All / Events / Food / College / Creators), sorted by distance, plus a Drops strip on Home.
9. **Memories**: "Save to Memories" keeps a private copy after expiry; Memories tab on profile.

## Phase 2 — AI & Growth (next build)
- AI Highlights screen: best-moments summary, auto captions, smart grouping (stage / friends / food), translation.
- Drop Challenges (#MyCityDrop, #CollegeVibes, #FoodDrop) and invite-friends growth loop.
- Notifications for joins, contributions and expiring Drops; Drop search.
- A map view for nearby Drops.

## Technical details
- New tables (each with grants + row-level security): `drops`, `drop_members`, `drop_contributions`, `drop_reactions`, `drop_comments`, `drop_polls`, `drop_poll_votes`, `drop_memories`, `drop_invites`.
- Visibility is enforced on the server: a security-definer `can_view_drop(drop_id, profile_id)` and `can_contribute_drop(...)` check privacy, membership, follows and invites. Nearby uses lat/lng plus a distance function.
- Expiry: `expires_at = created_at + 24h`; queries filter `expires_at > now()`; memories bypass this for the owner.
- Media and voice notes go to the existing `media` bucket under `drops/<profile_id>/...`.
- Realtime subscriptions on contributions, reactions, comments, votes and members, filtered by `drop_id`.
- New routes: `/drops/new`, `/drops/:id`, `/drops/:id/view`, `/drops/nearby`; reuse SafeImage, skeleton loaders, honey-yellow/charcoal theme.
- Music is a tag (title/artist), not licensed audio streaming.
