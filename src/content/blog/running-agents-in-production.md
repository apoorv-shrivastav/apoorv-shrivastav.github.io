---
title: "Running agents in production: traces, migrations and rollouts"
description: "Debugging something that happened once, surviving a model being retired, and shipping changes when outputs are supposed to vary."
date: 2026-12-28
mode: professional
---

Someone reports that the agent gave a customer a strange answer on Tuesday. You run the same request and it's fine. You run it five more times and it's fine every time. Unless you planned for this, that's the end of the investigation.

## Debugging what you can't reproduce

Planning for it means traces. For each turn, save the inputs, the retrieved context, every tool call with its arguments and output, the model's reply, the timing, and the exact model and prompt versions. In a multi-agent system, tie it together under one trace ID. OpenTelemetry has [conventions for generative AI](https://opentelemetry.io/docs/specs/semconv/gen-ai/), so you don't have to make up your own field names.

Setting temperature to zero won't give you reproducibility. It narrows the variation, but batching and provider changes still leak in. With a full trace you don't need it, because you can replay Tuesday's inputs against a changed prompt or another model and compare.

Version the prompts like code and review changes the same way. The complaint you'll hear most is "it worked yesterday", and there are really only three suspects: the model changed, the data changed, or someone edited a prompt. If all three versions are in the trace, that's a query. If they aren't, you'll spend an afternoon guessing.

## When the model goes away

Providers retire models on their own timetable, and even a model with the same name can shift a little after an update. Meanwhile your prompts have been tuned to its quirks, whether or not anyone meant to.

Pin the exact version in production. Aliases that follow the latest release are convenient until the morning something behaves differently and nobody touched anything.

Before switching, run the new model over your test set next to the old one and look past the average. A migration can leave the mean exactly where it was while the worst 5% of answers get worse, and that 5% is what people will write to you about. The switch isn't finished when the version number changes, either. The prompts, the instructions and any skills were written around the old model, so go back through them, update what needs it and rerun the regression suite.

A team with a good test set can do all this in an afternoon, and can pick up a cheaper model the week it's released. Without one, every upgrade means reading outputs and hoping. If you need to argue for evaluation work, I think that's a stronger case than quality. [Eight habits for evaluating LLM apps and agents](/blog/evaluating-llm-apps-and-agents/) has the methods.

## Rolling out a change

With ordinary software you can diff the outputs before and after. Here the outputs are meant to differ from run to run, so a diff tells you nothing. Compare the spread of some quality measure across many runs of each version.

Shadow mode is the gentlest way to collect that. Run the new version on real traffic, log what it would have said, and keep serving the old one. After that, send it a small share of users and watch a couple of guardrail metrics, with an automatic rollback. If you can release team by team, do. The teams still waiting give you a comparison group without any extra work.

You won't have labels, so use what people do. Thumbs and corrections are the obvious signals. The one I'd add is the re-ask: a user types a question, gets an answer, and immediately types nearly the same question with one thing changed ("no, per region"). That's an error report. It costs almost nothing to detect and I rarely see it mentioned.

Keep an eye on which tools get called as well. If the mix changes between Monday and Tuesday with no release in between, something upstream has moved, and you may be looking at the cause of next week's strange answer.
