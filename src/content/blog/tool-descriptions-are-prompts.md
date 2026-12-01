---
title: "Tool descriptions are prompts, and so are error messages"
description: "Why a misbehaving agent often has a tool problem, and how to write tools, errors and retries it can work with."
date: 2026-10-05
mode: professional
---

Here is an error an agent might get back from a tool:

```
Error: 400 Bad Request
```

And here is what it tends to do with that: make the same call again. There's nothing in the message to go on, so it tries its luck. Compare:

```
Error: date_range is longer than the 90-day maximum.
Shorten the range, or use aggregate_history for longer periods.
```

A model reading the second one has a good chance of fixing the call on its next turn. Error strings go straight into the context, which makes them part of the prompt, though most of us write them for a colleague reading logs. If I had an unreliable agent and one hour, I'd spend it on the error messages before I opened the system prompt.

## The rest of the tool surface

Tool names and descriptions are prompts in the same sense. If you have `get_orders`, `list_orders` and `search_orders` and it takes you a paragraph to explain the difference, the model is guessing. That usually happens when someone wraps a REST API endpoint by endpoint and ends up with forty tools that look alike. Think about what a person would ask for. "Find this customer's recent orders" is one tool, even if it hits three endpoints underneath. Going too far the other way gives you one enormous tool with thirty parameters, and the model will fill those in wrong.

On parameters, take arithmetic away from the model wherever you can. Accept `"last quarter"` and work out the dates in code. Use enums when the options are known, and give anything optional a sensible default.

Return less. If the API sends back fifty fields and the model needs four, the other forty-six are in its context on every later step. An empty result deserves some thought too, because `[]` could mean no such customer, no orders, or a filter that was too strict. `0 rows; filters applied: status=open, region=West` lets the model work out which.

And remember that definitions are sent with every request. Forty tools at 150 tokens each is 6,000 tokens before anyone has said anything. Past a certain size you'll want to load only the relevant subset per request, which turns into a routing problem of its own. Anthropic's guide to [writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents) covers most of this in more depth.

## Telling failures apart

An agent should react differently to a timeout and a permission error, and it only knows which one it has if you say so.

| What happened | What the message should lead to |
|---|---|
| Timeout, rate limit, 503 | Wait, then retry |
| No permission, record doesn't exist | Stop and tell the user |
| Query too broad, range too long | Change the request and try again |
| Outside what the agent can do | Decline, hand over to a person |

Give retries a budget in money as well as in count. Five attempts at a query that scans a terabyte is an incident. Cap the attempts, and when the cap is reached have the agent report what it has. The sneaky version of looping, where the arguments change a little each time and nothing improves, is covered in [Agent loops, and how they fail](/blog/agent-loops-and-how-they-fail/).

## Tools that change something

Creating a ticket twice is worse than failing to create it. Anything with a side effect should either be safe to repeat or be marked so the framework won't repeat it for you.

Then work through the awkward case. The agent has five steps and the third fails. What happens to the first two? Distributed-systems people call the answer a saga, a sequence where each step has a matching undo, and in most agent frameworks you'd have to build it yourself. Where there's no undo, hold the side effects back and commit them together at the end.

If the agent does stop partway, the reply has to say so. "I found orders from March and April, and the May lookup failed" is a useful answer. The same text without the last clause is a wrong one, with nothing to show it.
