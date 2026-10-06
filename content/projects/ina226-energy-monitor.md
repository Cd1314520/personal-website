---
title: DC Energy-Monitor PCB (INA226)
slug: ina226-energy-monitor
summary: My first custom PCB. Measures voltage, current and power over I²C to instrument the robot arm's servos.
buildings: [hardware]
status: done
date: 2026-08
role: Solo
tags: [KiCad, PCB design, INA226, I²C, Power monitoring]
cover: /media/ina226-energy-monitor/cover.png
---

I taught myself KiCad in about a week and took the board from schematic to a routed layout.

- Schematic plus ERC, which caught a shorted resistor when I highlighted the net.
- Footprints assigned and a DRC-clean 2-layer board routed, with vias and a ground pour.
- The INA226 reports V / I / P over I²C, so I can measure how much current the arm's servos actually draw.
