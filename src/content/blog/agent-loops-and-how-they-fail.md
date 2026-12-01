---
title: "Agent loops, and how they fail"
description: "The common ways to structure an agent, the ways long runs go wrong, and how to find the step that broke."
date: 2026-09-28
mode: professional
---

Take away the framework and an agent is a while loop. The model looks at where things stand, picks an action, sees the result and picks again, until it decides it's finished or you make it stop.

## Ways to structure the loop

[ReAct](https://arxiv.org/abs/2210.03629) is the default in most frameworks. The model writes a thought ("I need this customer's recent orders"), calls a tool, reads what came back and thinks again. It can change direction after any step and the reasoning is right there in the trace. With no plan, though, it also wanders and sometimes calls tools it has no use for.

[Plan-and-Solve](https://arxiv.org/abs/2305.04091) and its relatives write the plan first and then carry it out, often with a cheaper model doing the steps. Long tasks get more predictable that way. If the plan was wrong, everything after it is wasted, so you need somewhere in the middle to check and re-plan.

[Reflexion](https://arxiv.org/abs/2303.11366) has the agent criticize its own attempt, write down what it learned and try again. That helps on tasks where first attempts tend to fail, provided the criticism catches real problems. It also multiplies your calls.

Then there are routers, which read the request and pass it to a specialist (billing, support, research), sometimes with a supervisor merging several workers' results. Each prompt stays small. In return you get two new failures: the wrong specialist, and information lost at the handoff. A router is a classifier, so give it a labeled test set before you test the system as a whole.

Anthropic's [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) argues that many problems don't need an agent at all, and I agree. If you can write down the steps, a fixed sequence of calls is cheaper and you can test it properly.

## How long runs go wrong

Runs of three or four steps mostly work. At twenty, a few failures keep coming back.

Repetition is the most visible. The agent makes the same call, gets the same answer and tries once more. A step limit stops the bleeding, and checking for identical calls catches it earlier. It's also worth telling the model plainly: "you already tried this and got the same result".

The context also keeps growing, because every call and every result is appended. Forty steps in, the model has lost hold of details from step three and each step costs more than the one before. You can summarize old steps, or keep bulky results such as full web pages out of the conversation and pass a short summary with a reference. Be aware that rewriting history changes the prompt prefix and throws away your cache, so there's a trade.

One bad result can poison everything after it. Suppose an orders lookup times out and the wrapper returns `[]`. The agent now believes this customer has never ordered anything, and reasons perfectly well from there. Return errors as sentences the model can act on ("lookup timed out, safe to retry") and validate what tools send back.

Some runs drift. Deep into a task, the agent is working on whatever the last tool result was about, and the original request is thirty messages up. Restating the goal every so often helps, as does keeping a checklist in the agent's state.

And some runs go fine except for the price: forty steps for a five-step job. Nothing errors, so you only see it if you track cost per task.

## Finding the step that broke

Small differences compound. A tool result that's worded slightly differently at step 3 changes what the model writes at step 4, and by step 20 you're looking at a different run altogether. You can't debug that from the final answer, and running it again may give you something else.

So record everything: each model call, tool call and state change, with inputs, outputs, timing and token counts. [Langfuse](https://langfuse.com/), [Arize Phoenix](https://phoenix.arize.com/) and [LangSmith](https://docs.smith.langchain.com/) are all built for this, and most frameworks can export to them through OpenTelemetry.

Then read the trace from the top and stop at the first step you'd have done differently. Ignore what came after. The fix is often dull, perhaps a clearer tool description or a tighter limit. Keep the trace afterwards, because you've just been handed a test case.
