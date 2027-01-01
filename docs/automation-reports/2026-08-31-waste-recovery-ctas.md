# Waste recovery CTAs + post-deletion session clear

Date: 2026-08-31  
Source draft: #308

## Problem

1. Waste analysis chose a next action (`start_logging`, `review_repeat_item`,
   `complete_cost_setup`, `keep_logging`), but the Waste hub always showed
   “Record waste”.
2. Successful Auth account deletion called remote `signOut()` before clearing
   local state, so a post-delete Auth failure could show a false deletion error
   and leave a stale session.

## Solution

- Presentation helper maps `recommendedAction` → route + localized CTA label.
- Settings (and tip membershipless setup) clear session with local-scope revoke
  after Edge deletion succeeds.
- `signOut` always clears local session even when remote revoke fails.
