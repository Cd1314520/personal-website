---
title: Research Assistant
slug: pcb-thermal-fea-research
org: ECE Department, University of Houston
advisor: Dr. Biresh Joardar
summary: A headless ANSYS pipeline that generates and solves PCBs, and PyTorch U-Nets that predict their stress, temperature and fatigue maps in under a second.
buildings: [research]
status: active
start: 2026-07
tags: [ANSYS MAPDL, PyMAPDL, Python, PyTorch, U-Net, NSGA-II, FEA, SSH]
cover: /media/pcb-thermal-fea-research/cover.webp
coverAlt: "Illustration of a circuit board, half stress heat map and half mesh, next to a neural network"
coverCaption: "AI illustration, not a simulation result"
---

## Paper

P. Edara, I. AlHasan, C. Dong, G. Bhat and B. K. Joardar, "Reliable Design of Flexible Hybrid Electronics." Submitted to the 45th IEEE VLSI Test Symposium (paper #160, under review), in the Machine Learning for Test and Security topic.

Flexible hybrid electronics put rigid chips on soft, bendable substrates, and bending stresses the circuit. The paper explores board designs at the system level to find layouts with lower stress, even when the board is bent.

## Simulation pipeline

- A headless PyMAPDL pipeline that writes the boards itself (ICs, wires, maze-routed copper traces), meshes them at about 120,000 nodes and runs stress, thermal and fatigue simulations with no manual GUI steps.
- It runs on a university Linux lab server over SSH, with process cleanup and core and node guards for the 2-core, 128,000-node student license.
- The first thermal results read several thousand °C. I traced that to an unrealistic 1 V / 1,400 A source assumption and rebuilt the model on per-component power, which gives 22 to 74 °C.
- The current dataset has 210 boards with stress, thermal and three-point-bend fatigue labels.

## Machine learning

- PyTorch U-Nets predict a board's stress, temperature and fatigue maps in under a second, where ANSYS takes minutes.
- Fatigue R² went from 0.80 to 0.95 after I replaced a noisy single-node label with a 5 mm wire average.
- On new designs checked in ANSYS, the models rank boards with a Spearman correlation of 0.96 (temperature) and 0.97 (fatigue).
- An NSGA-II layout search running on the models found 8 boards that meet a tight fatigue limit. The same search run directly on ANSYS found 0 in 417 runs.
- Earlier work: a 300-board temperature dataset reached 2.32 °C validation MAE (0.67 °C on the best board).
