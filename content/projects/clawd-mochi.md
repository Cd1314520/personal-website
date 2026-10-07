---
title: 'Clawd Mochi: desk companion device'
slug: clawd-mochi
summary: An ESP32-C3 desk display that shows a coding agent's live state (done, failed, waiting for approval).
buildings: [hardware, ai]
status: done
date: 2026-07
role: Solo
tags: [ESP32-C3, SPI display, WiFi, HTTP API, Python]
links:
  github: https://github.com/Cd1314520/clawd-mochi
cover: /media/clawd-mochi/cover.webp
coverAlt: Clawd Mochi on my desk, a small orange 3D-printed cube robot with a glowing square face and two dot eyes
---

An ESP32-C3 with a 240×240 SPI color display on WiFi. A small HTTP API on the device lets my coding agent push its live state through hook calls on tool-lifecycle events, so I can see at a glance when a task is done, has failed or is waiting for my approval. A Python watchdog self-heals connectivity drops.

## Debugging

- "Device not detected" turned out to be a charge-only USB cable, which I found with Windows PnP queries.
- Caught an incompatible look-alike display variant before wiring it in.
