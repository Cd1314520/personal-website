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
coverAlt: KiCad 3D render of the finished board (not a photo; screw terminals not modeled)
---

I taught myself KiCad in about a week and took the board from schematic to a routed layout.

- Schematic plus ERC, which caught a shorted resistor when I highlighted the net.
- Footprints assigned and a DRC-clean 2-layer board routed, with vias and a ground pour.
- An INA226 with a 2512 shunt resistor reports voltage, current and power over I²C to an ESP32, with screw terminals for the load. I built it to measure how much current the arm's servos actually draw.

The board is designed and DRC-checked but not fabricated yet.
