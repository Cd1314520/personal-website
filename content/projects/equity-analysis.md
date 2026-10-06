---
title: Automated Equity Analysis System
slug: equity-analysis
summary: A multi-provider LLM pipeline that researches stocks and proposes trades on a paper account, guarded by risk gates.
buildings: [ai]
status: active
date: 2026-06
role: Solo
tags: [Python, LLM agents, OpenRouter, DeepSeek, Llama, Risk gating, Paper trading]
cover: /media/equity-analysis/cover.png
---

> Paper trading only. No real money is ever traded, and nothing here is investment advice.

The pipeline routes analysis across several LLM providers (OpenRouter, DeepSeek and a local Llama).

- **Fill-rate fix:** diagnosed a stall (40 buy signals, 1 fill) caused by overly conservative limit orders, and fixed it with a market-buy-when-price-is-near rule.
- **Two-day sell confirmation:** a sell signal must repeat the next day before it liquidates. It blocked 3 premature liquidations.
- **Output-integrity gate:** when a model's analysis comes back truncated, new buys are halted, but protective stop-losses still go through.
