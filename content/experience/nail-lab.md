---
title: Research Assistant
slug: nail-lab-drone-perception
org: NAIL Lab (Networked Autonomous and Intelligent Learning), University of Houston
advisor: Dr. Bin Hu
summary: A real-time semantic map for a drone, built in ROS 2 on a Jetson Orin Nano from camera detections and LiDAR SLAM.
buildings: [robotics, research]
status: active
start: 2026-08
tags: [ROS 2, NVIDIA Jetson, Livox LiDAR, RealSense, GLIM SLAM, OctoMap, NanoOWL, TensorRT, Kalman filter, FreeCAD]
cover: /media/nail-lab-drone-perception/cover.webp
coverAlt: "Illustration of a drone mapping a room, with boxes around a chair and a table"
coverCaption: "AI illustration, not the lab's drone"
---

The drone carries a Jetson Orin Nano, a Livox MID-360 LiDAR and a RealSense D435i camera. I started this role while learning ROS 2.

- NanoOWL (TensorRT) camera detections become labeled 3D objects, placed with the calibrated LiDAR and GLIM SLAM, so the drone knows what is around it. The GLIM path stayed within 3% of motion capture on the M3DGR test.
- I built a people tracker from a Kalman filter with Hungarian matching, plus adaptive conformal safety circles that predict where people will be up to 2 s ahead. It scores 81.1 sAMOTA on KITTI. I reproduced the AB3DMOT baseline at 82.7 to compare against, and the circles reach about 89% coverage.
- I designed the LiDAR-camera mount in FreeCAD, printed it in PETG and calibrated the two sensors with a targetless tool. Calibration moved my CAD guess by 27.7 mm, enough that camera colors now land on the right LiDAR points.
- The Jetson kept throttling from over-current during live mapping. I profiled every ROS 2 node, turned off a depth stream nobody used and capped detection at 2 Hz, which brought average power down to 8.8 W.
