---
title: "Agent memory: default to forgetting"
description: "Memory costs tokens, goes stale and can be attacked. Some ways to decide what an agent keeps and who gets to write it."
date: 2026-11-09
mode: professional
---

An assistant that remembers you sounds like a plain improvement. Then it greets you with the project you abandoned in spring, or applies a preference you mentioned once, as a joke.

Everything an agent remembers has a running cost. It takes up tokens and adds latency, it can be out of date, and it's one more place to hide an instruction. So I'd start from an agent that forgets everything at the end of a session and make each kind of memory argue its way back in.

## How much detail to keep

Between keeping something word for word and deleting it there are a couple of useful stops. You can reduce it to a few structured fields. You can keep only an embedding, so it's findable by meaning after the exact wording is gone.

A user's question might stay verbatim for the task, shrink to a handful of fields when the session ends, and be deleted after a month. The exact schedule is up to you. What I'd avoid is having no schedule, because then everything stays at full size forever.

When you do shrink something, use fields:

```
{ "region": "West", "plan": "Pro", "window": "30d", "metric": "sales" }
```

The prose version is "the user was asking about sales of the Pro plan in the West over the last month". It's longer, and it changes a little every time it's summarized again. After five rounds of that, the memory can contain something the user never said. Fields survive, and a program can check them.

## Getting it back

Storage is the easy half. Before saving an episode, write down what would make the agent look for it. "When this user asks about churn" is a trigger. If you can't think of one, the memory will sit there costing money until someone clears it out.

## Who writes

If anything the agent sees can be promoted to long-term memory automatically, you've given every document it reads a way to leave notes for its future self. Some of those will be hostile, as described in [You can't prompt your way out of prompt injection](/blog/prompt-injection-is-architectural/). Plenty more will just be mistakes, recorded once and then treated as fact.

I'd make writes explicit and log them. For anything that changes how the agent behaves later, I'd want a person or a rule to check it first.

## The kind people skip

[CoALA](https://arxiv.org/abs/2309.02427), a framework for language agents, borrows three types of memory from cognitive science. Episodic memory is what happened. Semantic memory is facts and preferences. Those two get most of the attention.

The third is procedural, meaning how to do something: "for regional conversion questions, use this table, with this filter, and exclude test accounts." I think it's the best value of the three, since each procedure makes the next similar request cheaper and more likely to be right. Think of learning to snowboard. Remembering that you fell on Saturday is an episode. Remembering to keep your weight over the front foot is what gets you down the hill on Sunday.

It also makes forgetting easier. Once the procedure has been written down, you can throw away most of the episodes that taught it.
