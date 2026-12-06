# Content Rewards submit queue

One line per posted campaign video, appended right after it goes live (posted between :00 and :05 past the hour).
Zash's laptop task runs at :15 every hour, submits every `status=pending` line on its campaign page
(contentrewards.com/c/campaigns/<campaign_id>), then changes it to `status=submitted` or `status=failed`.

Format:
campaign_id | video_url | channel | posted_at_IST | status=pending

Writers: pull --rebase before appending, append only (never edit other lines), commit, push; retry on conflict.

---
c8a1a319-b1c9-4196-a6b4-e906df70f531 | https://youtube.com/shorts/bXcyIrSIw-g | clipgta6no4 | 2026-12-03 21:04 IST | status=pending
c8a1a319-b1c9-4196-a6b4-e906df70f531 | https://youtube.com/shorts/KnpE2onxepI | Clipnourgta6 | 2026-12-03 21:04 IST | status=pending
27373fdf-e0f4-436e-a420-1102914639f4 | https://youtube.com/shorts/0F0BloycujA | misprint | 2026-12-04 21:00 IST | status=pending
1ccf8238-ca36-4ff3-a6d1-76956d865ada | https://www.youtube.com/shorts/hVnA9rgZmNM | prodcatclipai | 2026-12-04 22:00 IST | status=pending
c8a1a319-b1c9-4196-a6b4-e906df70f531 | https://youtube.com/shorts/ao3PWAG7c8w | clipgta6no4 | 2026-12-04 21:00 IST | status=pending
c8a1a319-b1c9-4196-a6b4-e906df70f531 | https://youtube.com/shorts/Cr3KOoxKS1Q | Clipnourgta6 | 2026-12-04 21:32 IST | status=pending
27373fdf-e0f4-436e-a420-1102914639f4 | https://youtube.com/shorts/1hT59s_o94c | misprint | 2026-12-06 18:00 IST | status=pending
1ccf8238-ca36-4ff3-a6d1-76956d865ada | https://www.youtube.com/shorts/Fe0KDj0mvFg | prodcatclipai | 2026-12-06 23:00 IST | status=pending
