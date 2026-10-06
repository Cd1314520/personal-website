---
title: Undergraduate Researcher
slug: pcb-thermal-fea-research
org: ECE Department, University of Houston
advisor: Dr. Biresh Joardar
summary: A headless ANSYS pipeline that generates and solves thousands of PCBs, plus a U-Net that predicts their temperature fields.
buildings: [research]
status: active
start: 2026-07
tags: [ANSYS MAPDL, PyMAPDL, Python, FEA, U-Net, CUDA, SSH]
---

## Simulation pipeline

- A headless **PyMAPDL** pipeline: parametric board / IC / wire generation, maze-routed copper traces, a 1 mm mesh (~113k nodes) and coupled thermal–stress FEA, with zero manual GUI steps. The goal is an ML training set of 1,000–10,000 boards.
- Deployed to a university Linux lab server over SSH, with process cleanup and node / core guards for the 2-core, 128,000-node student license.
- Fixed a non-physical result (multi-thousand-°C readings caused by an unrealistic 1 V / 1,400 A assumption) by rebuilding the load on per-component power dissipation, which gives 22–74 °C.

## Machine learning

- Generated a 300-board ANSYS dataset with zero failures, plus a board-to-graph and grid-CSV pipeline.
- Trained a **U-Net** on a CUDA lab server to predict PCB temperature fields: **2.32 °C validation MAE**, and **0.67 °C** on the best board.
- Reverse-engineered an undocumented feature format cell by cell (100 grid cells) and implemented a diffused heat-source feature that correlates **0.92** with the reference field.
