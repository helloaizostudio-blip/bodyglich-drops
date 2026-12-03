# Content Rewards submit queue

One line per posted campaign video, appended right after it goes live (posted between :00 and :05 past the hour).
Zash's laptop task runs at :15 every hour, submits every `status=pending` line on its campaign page
(contentrewards.com/c/campaigns/<campaign_id>), then changes it to `status=submitted` or `status=failed`.

Format:
campaign_id | video_url | channel | posted_at_IST | status=pending

Writers: pull --rebase before appending, append only (never edit other lines), commit, push; retry on conflict.

---
