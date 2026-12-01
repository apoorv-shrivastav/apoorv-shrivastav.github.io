---
title: "Eight habits for evaluating LLM apps and agents"
description: "Read the traces, let code grade what it can, check your judges against people, and find out how noisy your scores are."
date: 2026-10-19
mode: professional
featured: true
---

Ask an LLM app the same question twice and you may get two different answers, both fine. Ask an agent to do something and it might take three tool calls or twelve, or get lost and report success anyway. The usual habit of asserting on an expected value doesn't survive that, and you end up with a measurement problem.

I learned this by skipping it. I once shipped an agent without an evaluation set, and the only way I had of knowing it was getting worse was to wait for someone to notice. Everything I've built since starts with the golden dataset, before the agent. It feels slow for about a week and then never feels slow again.

Very little below is original. I've borrowed most of it from Hamel Husain and Shreya Shankar, and from the LMSYS work on LLM judges.

## 1. Read traces before writing metrics

It's tempting to open with a list: helpfulness, coherence, relevance. They sound rigorous and usually miss what's going wrong.

Pull fifty real traces and write one line about each that looks off. "Ignored the date filter." "Made up a column name." "Searched the docs when it should have queried the database." Don't sort them yet. By the fortieth you'll be repeating yourself, and those repeats are your failure modes. Rank them by how often they happen and how much they hurt, then write a check for each. When a check called "ignored date filter" drops, you know what broke. Hamel's [evals FAQ](https://hamel.dev/blog/posts/evals-faq/) is the best description of this loop I know.

## 2. Grade with code where you can

Exact match, a regex, schema validation, a unit test, "did it call `get_orders` with `status='open'`": these cost nothing and give the same answer every time. More tasks allow it than you'd guess, including extraction, classification, tool arguments, and SQL that should return a known result.

Embedding similarity is cheap, and I rarely trust it alone. Judges and people come after that, for summaries and open answers where a good paraphrase would fail an exact match.

## 3. Test the judge

An LLM judge is a model, with a model's habits. The [MT-Bench paper](https://arxiv.org/abs/2306.05685) documented the main ones: a lean toward whichever answer appears first, a taste for longer answers, and some favoritism toward its own family.

For the first, run each comparison in both orders and count a win only when the judge agrees with itself. For the last, use several smaller judges from different families. The [juries paper](https://arxiv.org/abs/2404.18796) found a panel did better than a single large judge and cost much less. Ask for reasoning before the verdict, and prefer a yes/no question such as "does the answer state anything that isn't in the context?" to a 1–10 scale, which drifts.

Then label a hundred examples yourself and see how often the judge agrees with you. Until you've done that, you don't know what your dashboard is measuring.

## 4. Split RAG in two

A wrong RAG answer means retrieval missed the passage or the model fumbled it, and the repairs have nothing in common. Score retrieval by whether you fetched what was needed (context recall) and how much junk came with it (context precision). With relevance labels, plain recall@k and MRR are cheaper than a judge. Score generation by whether each claim is supported and whether it answers the question. High recall with a bad answer sends you to the prompt; low recall sends you to chunking and search. [RAGAS](https://docs.ragas.io/) and [DeepEval](https://github.com/confident-ai/deepeval) implement all of these.

## 5. Look at the agent's path

Two runs reach the same correct answer. One took three calls, the other looped twelve times. Grade the final answer and they tie, until you see the bill.

I'd check three things: whether the task got done, whether the path was sensible, and whether the reply is any good. Comparing against a reference path sounds right, but writing those doesn't scale and there's often more than one good route. Cheap structural checks go a long way (required tools called, no repeated identical calls, step count under a limit), with a judge on top for whether the path makes sense. With several agents, test the router as a classifier and each sub-agent alone before testing them together.

Then there's reliability. pass@k asks whether at least one of k attempts worked, and pass^k whether all of them did. When [τ-bench](https://arxiv.org/abs/2406.12045) introduced pass^k, its authors reported that even strong function-calling agents came in under 25% at k = 8 on the retail tasks. Think of a pit crew. One two-second stop tells you what they're capable of, but a season is decided by how often the wheel goes on cleanly, and users are watching the season.

## 6. Find out how noisy your score is

"85% on the new prompt, 83% on the old one, ship it." With 50 examples, the 95% interval around that 85% is about ten points either side. Telling 83% from 85% with two independent sets would take around 5,300 examples each.

You can do much better by running both versions on the same questions and comparing them question by question, with a paired bootstrap or McNemar's test. Say version B fixes 16 questions out of 200 and breaks 6. Those 22 disagreements are the evidence (p is about 0.05 here), and the 178 where they agree tell you nothing.

Run important cases several times as well. Temperature 0 isn't deterministic, since batching and silent model updates still move the score, so log the model version with every result. Anthropic's [Adding Error Bars to Evals](https://www.anthropic.com/research/statistical-approach-to-model-evals) covers the statistics well.

## 7. Watch production

Your test set has the questions you thought of. In production you usually have no labels, so you lean on proxies: faithfulness scores from a judge, retries, edits, thumbs-down, people asking for a human.

An online monitor is a classifier for "this output is bad", which means its threshold is a decision someone should make on purpose. Set it too tight and people mute the alerts. Choose the point on the precision-recall curve by asking what a miss costs you against a false alarm. You'll want tracing in place by then, with every retrieval and call recorded as a span. When production turns up something interesting, put it in the test set.

## 8. Keep the gate small

Thirty cases that run on every change will catch more than three thousand that run once a quarter. Set thresholds slightly below perfect, or normal variation will break the build until people learn to ignore it. Version prompts and model choices next to the results, because a model upgrade that changes behavior still returns HTTP 200.

Put security in the same gate: a set of injection and data-leak attempts, including ones hidden in documents the agent reads, that fails the release if violations go up. The [OWASP Top 10 for LLM applications](https://genai.owasp.org/llm-top-10/) is a decent list of what to try, and [garak](https://github.com/NVIDIA/garak) and [PyRIT](https://github.com/Azure/PyRIT) automate some of it.

If that's too much to start with, do the first one. Fifty traces and a notepad.
