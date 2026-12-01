---
title: "When the eval becomes the reward"
description: "What RLHF, DPO, GRPO and verifiable rewards have in common with the graders you write for evals, and what goes wrong when they're optimized."
date: 2026-12-14
mode: professional
---

Suppose you've written a check for your evals. It runs some generated code against unit tests and returns 1 or 0. Somebody on the training side sees it and asks whether they can have it.

It will work for them almost unchanged. What you built to measure a model can also be used to train one, and that puts a kind of pressure on it that it never had when it only fed a dashboard.

This is about that overlap. For the training pipeline step by step, see [How a base model becomes an assistant](/blog/how-post-training-works/).

## Where the signal comes from

Most of the history of post-training can be read as people looking for a cheaper source of "this answer is better".

RLHF, in the form [InstructGPT](https://arxiv.org/abs/2203.02155) made famous, got it from people comparing pairs of answers. A reward model learned to predict their choices, and reinforcement learning pushed the main model toward higher predicted reward, with a penalty for straying too far from where it started.

Comparisons are slow and expensive to collect. [Constitutional AI](https://arxiv.org/abs/2212.08073) had a model critique and revise answers against written principles and used its preferences as the data. You get far more of it, and you also get whatever biases that model has. If you've run an LLM judge you'll know which ones to expect.

[DPO](https://arxiv.org/abs/2305.18290) took a different shortcut. Its authors showed you can train directly on the preference pairs, using a loss that looks a lot like classification, and drop the separate reward model.

## Checks as rewards

Then there are tasks where you don't need anyone's preference. Tests pass or fail. A math answer matches or it doesn't. [Tülu 3](https://arxiv.org/abs/2411.15124) called this RLVR, reinforcement learning with verifiable rewards, and [DeepSeek-R1](https://arxiv.org/abs/2501.12948) showed how far it could go. It's often paired with GRPO from [DeepSeekMath](https://arxiv.org/abs/2402.03300), which scores several answers to the same prompt against each other.

If you write evals, all of that is familiar. Schema validation, exact match on a tool call, a unit test: these sit at the top of any sensible list of graders because they're cheap and don't have opinions. They make good rewards for the same reasons.

## What optimization does to a grader

A dashboard metric with a hole in it can survive for years. Nobody is trying to get through the hole. An optimizer tries constantly.

Say your judge prefers longer answers, only slightly. On a dashboard that adds a little noise. As a reward, it produces a model that writes long answers. Or say your unit tests for a sorting function never include an empty list. Sooner or later you'll have code that passes every test and crashes on an empty list, and the reward will be perfect.

[Gao et al.](https://arxiv.org/abs/2210.10760) measured how this plays out with learned rewards. Optimize gently and true quality improves. Keep going and it turns around and falls, while the proxy score continues to rise.

It happens outside training too. A team tuning a prompt against an eval set for two months is an optimizer, only a slow one, and it'll find the same holes.

So before relying on a grader, I'd try to cheat it. What's the laziest output that would get full marks? Could I pad it, or repeat the question back, or answer something easier? It takes about ten minutes, and I'd rather find the hole than have a prompt change find it for me.

## Synthetic data has the same problem

A lot of training data is now written by models. Self-Instruct grows thousands of examples from a small seed set. Evol-Instruct rewrites examples into harder ones. In distillation, a strong model's answers become a smaller model's lessons. The filter that decides which generated examples to keep is a grader as well, with everything that implies.

Volume doesn't rescue a weak filter. Wrong examples add contradictions, and models trained repeatedly on their own unfiltered output get worse, which has been called [model collapse](https://www.nature.com/articles/s41586-024-07566-y).

It's the same when you generate test cases. They're a good way to reach odd inputs and unusual users, but somebody has to check the expected answers, because a test that's wrong will fail the right output for as long as it stays in the suite.
