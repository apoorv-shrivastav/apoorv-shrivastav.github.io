---
title: "Treat the context window like a budget"
description: "What to put in the window, what to keep out of it, where to put things, and how to tell whether to trust them."
date: 2026-11-02
mode: professional
---

A million-token window makes it tempting to stop choosing. Put everything in and let the model sort it out.

That works until it doesn't. Attention across a long context is uneven, with the beginning and end getting more of it than the middle, and quality tends to slip well before you reach the limit. Every token you add is competing with the ones already there. I find it helps to think of the window as a fixed amount of money and ask what each thing in it is buying.

## Start by moving things out

Much of the advice on context is about what to include. The bigger savings often come from deciding that something belongs in a different window.

Take an analytics agent with a 60-table schema, 50 tool definitions and a long conversation, all in one prompt. Split it so that one agent picks the tables, another writes the query and a third explains the result, and each sees only its own slice. People usually credit multi-agent setups to "specialization". I suspect a good part of the gain is simply that each model has less to read.

Intermediate work can live outside as well. Let the agent write findings to a scratchpad and read back what it needs, so that a twenty-step run doesn't drag twenty steps behind it. Large tool results should come back as a handle:

```
{ "result_id": "q_81", "rows": 10432,
  "columns": ["order_id", "region", "amount"],
  "preview": [["O-1", "West", 41.20], ["O-2", "East", 18.00]] }
```

The model can ask for more if it wants more. Pasting 10,432 rows into the window is the most direct way I know to ruin a run.

Untrusted content is worth isolating for a different reason, which I went into in [You can't prompt your way out of prompt injection](/blog/prompt-injection-is-architectural/).

## What this step needs

For what remains, ask about the current step only. Load the five tools that apply and leave the other forty-five out. If you're choosing few-shot examples by similarity, look at what you get, because the five nearest neighbors are often near copies of one another and teach a single narrow pattern. Pick by relevance and then force some variety.

One thing to be careful about: leaving a field or a rule out of the prompt reduces noise, but it doesn't protect anything. If a user shouldn't see some data, that has to be enforced where the data lives.

## Order and format

Put stable material first, since it can be cached. Put the question and instructions last. Whatever you can best afford to have overlooked goes in between, for the reasons in [Lost in the Middle](https://arxiv.org/abs/2307.03172). Anthropic's [long-context tips](https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/long-context-tips) report up to 30% better responses when the query follows the documents.

Give each kind of content one format and stick to it. Tags around documents and JSON for structured data will do.

Say who wins when sources disagree, too. If a retrieved page says refunds take 30 days and your instructions say 14, the model will pick one, and you may not like which. An unstated order of precedence is the same hole that injection climbs through.

I'd also keep a short list of what has already been tried and failed. It's a few lines, it stops a lot of loops, and most frameworks throw that information away.

## Can you believe what's in there?

Two documents disagree, and the model silently picks one. A policy was replaced in June and the old version is still in the index. The corpus starts in 2024 and someone asks about 2023. None of those produces an error.

Timestamps and source labels on every chunk deal with a lot of it. They let you prefer the recent one, show both when they conflict, and trace an answer back when somebody complains. Telling the model what the corpus covers is cheap and gets forgotten: "These documents run from January 2024" is enough for it to say it can't answer about 2023.

Memory and token costs need more room than this, so I've written about those separately. For another take on the whole subject, Anthropic's [guide to context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) is good.
