---
title: "Where the LLM bill comes from, and what to cut first"
description: "An order for cutting LLM costs, a caching mistake that hides in the date, and a few numbers worth putting on a dashboard."
date: 2026-11-16
mode: professional
---

When the LLM bill gets noticed, someone usually adds "be concise" to the prompt. Output tokens cost more each, so it seems like the place to start. In retrieval and agent work, though, the input is often so much larger that shorter answers barely move the total.

This is the order I'd go in.

1. Avoid the call. Cache common answers, handle simple requests in ordinary code, and work out anything predictable ahead of time.
2. Shrink the input.
3. Cache the part of the prompt that doesn't change.
4. Use a smaller model for the steps that don't need a large one.
5. Shorten the output.

## The date problem

Prompt caching, which I explained in [The LLM API features that matter in production](/blog/llm-api-features-in-production/), works on exact prefixes. Anything that varies breaks the cache for everything after it. So sort the prompt by how often each part changes:

```
system instructions → tool schemas → retrieved context → conversation → current message
```

Now, models are bad at working out what "last month" means unless you tell them today's date. The natural place to put the date is the top of the system prompt. Put only the day there and the cache goes cold every midnight. Put the full timestamp there, as a lot of templates do, and it never warms up at all. Move it into the latest user message and the model still has it while the prefix stays identical. It's a one-line change.

## Shrinking the input

An old text-processing habit is to strip out stop words such as "the" and "of". Please don't. They're one cheap token each, and the text becomes harder for the model to read.

Go after whole blocks. Tool results carry fields nothing ever uses. Retrieval returns the same paragraph from three documents. Turn two of a forty-turn conversation could be a line. Tool schemas often contain a paragraph of description where a sentence would do, and they're sent every time.

You'll find these faster if you measure first. For a sample of calls, break the input down by where it came from: system prompt, tool definitions, retrieved text, history, current message. I'd bet on tool definitions being bigger than you expect.

## Numbers to watch

Cache hit rate belongs on the main dashboard. When it falls, something upstream has made the prefix vary, and nothing else will tell you, since the answers are exactly as good as before.

Track how much of the retrieved text gets used. If answers never cite chunks six through ten, you're paying to send them. Keep retrieval quality separate from answer quality as well, because a wrong answer could be the fault of either.

The last one takes some effort. Run the same set of tasks with the window 10% full, then 50%, then 90%, padding with realistic but irrelevant material. Quality often starts to fall before you reach the advertised limit. Wherever that happens for your tasks is your real context size, and it's good to know it before someone fills the window in production.
