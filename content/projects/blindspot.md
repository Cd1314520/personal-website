---
title: 'BlindSpot: AI traffic app for Houston'
slug: blindspot
summary: 2nd place of 22 at Houston Hackathon 2026. Explains why traffic is slow and plans trips around blocked rail crossings.
buildings: [ai]
status: done
date: 2026-09
team: true
role: Came up with the idea, built the Next.js frontend, deployed it, calibrated the crash-risk scoring and gave the pitch.
tags: [Next.js, Vercel, YOLOv8, Python, Open data]
links:
  github: https://github.com/atatti-240/houston-traffic-app
  demo: https://blind-spot.app
cover: /media/blindspot/cover.png
coverAlt: "BlindSpot title card: 'See what your map can't', over a dark map of Houston traffic"
featured: true
---

Built at **Houston Hackathon 2026** (Impact Hub Houston + City of Houston). We placed **2nd out of 22 teams**.

- Shows _why_ traffic is slow, not just that it is.
- Plans multi-stop trips (stop order and departure times) around blocked rail crossings, freeway incidents and high-crash segments.
- Re-plans and alerts you when a freight train blocks your route.
- Runs **YOLOv8** on live Houston TranStar traffic cameras.
- Built only on free, public city data.

## My part

- Came up with the idea: tell Houston drivers when to leave and why a road is slow.
- Built the Next.js frontend, deployed it at blind-spot.app and pitched it to the judges.
- Calibrated the router's street crash risk to Houston's Vision Zero High Injury Network (1,080 road segments), matching each street to its rows and covering it with 12 new tests.

My teammates built the YOLOv8 camera vision and most of the backend.

**Awards:** Ideas to Impact Accelerator Scholarship, Google Career Certificate Scholarships, Impact Hub Houston membership, and fiscal sponsorship.
