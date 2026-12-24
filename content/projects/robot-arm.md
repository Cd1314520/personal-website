---
title: 6-DOF Robotic Arm
slug: robot-arm
summary: A 3D-printed six-axis arm I drive with a PS5 DualSense controller.
buildings: [robotics]
status: done
date: 2026-06
end: 2026-08
role: 'Solo: design, build, code'
tags: [Arduino, Python, pygame, I²C, PCA9685, 3D printing]
links:
  github: https://github.com/Cd1314520/ps5-robotic-arm
  video: https://www.linkedin.com/feed/update/urn:li:activity:7497382149130465281/
featured: true
cover: /media/robot-arm/cover.webp
coverAlt: "Three frames of the robotic arm picking up a small block, carrying it and letting go"
coverCaption: "Frames from my demo video"
---

The DualSense sticks map to joint velocities. Python (pygame) reads the controller and streams commands over USB serial to an Arduino UNO, which drives a PCA9685 PWM board (I²C, address 0x40) running six servos: 3× MG996R and 3× MG90S, on an external 5 V / 2 A supply.

**Signal chain:** DualSense → Python · pygame → USB serial → Arduino UNO → PCA9685 → 6 servos

## What broke, and what I learned

- Joint limits are enforced in both Python and the firmware, so one bug can't drive a joint into the frame.
- A dead I²C bus turned out to be wiring on the wrong (analog vs digital) pins.
- I ordered continuous-rotation (360°) servos by mistake and swapped them for positional ones.
- Two servos stripped their gears in stalls. The root cause was off-center horn mounting, so assembly now starts with a re-center-to-90° step.
- A "weak" gripper was really binding 3D-printed gears, not a torque problem.
