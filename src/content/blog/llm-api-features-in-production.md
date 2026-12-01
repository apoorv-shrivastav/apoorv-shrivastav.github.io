---
title: "The LLM API features that matter in production"
description: "What tool calls, structured outputs, streaming and prompt caching do, and what goes wrong with each once real users show up."
date: 2026-09-14
mode: professional
---

A single API call will get you an answer from a model. The trouble starts when several thousand people a day want answers and you're the one paying for them. Four features do most of the work at that point, and every large provider has some version of each.

## Tool calls

You give the model a list of functions, each with a name, a sentence about what it does and a JSON schema for its arguments. When it wants one, it replies with something like this in place of prose:

```json
{ "name": "search_orders", "arguments": { "customer_id": "C-1042", "since": "2026-09-01" } }
```

Your code runs the search and hands back the result, the model carries on, and you keep going around until it answers in plain text. That loop is what people mean by an agent.

Now suppose the customer had asked about August. The call above still parses, the function still runs, and the reply confidently describes the wrong month. Wrong arguments are harder to notice than a wrong tool, so check them against the request before you execute anything.

Put a ceiling on the loop too, either a number of steps or a dollar amount. A confused model doesn't get bored and stop. If your provider supports parallel tool calls, use them for lookups that don't depend on one another, because each round trip you save is time the user would have spent waiting.

## Structured outputs

If code is going to read the reply, "usually valid JSON" will eventually wake someone up. JSON mode is the weakest guarantee: you get valid JSON, but a field can go missing or come back under a new name. Schema-constrained output is stricter, since the provider limits which tokens the model may produce until the result fits your schema. The third route is to define your shape as the arguments of a pretend tool and read the arguments back, which works nearly everywhere.

I'd still validate in my own code, with Pydantic or Zod, and retry once with the error message included when that fails. And none of this checks the content. `{"refund": 4000}` satisfies a schema that wanted a number, including when the right refund was 40.

## Streaming

Ten seconds of spinner feels broken. The same ten seconds with words appearing after half a second feels fine, which is why time to first token is usually the latency number to put on the dashboard. Agents benefit as well: a line saying "searching orders…" while a tool runs is enough to show the thing hasn't hung.

What you take on in exchange is failure halfway through. The connection can drop after the user has read half an answer, and someone has to decide whether you show an error, retry silently or leave the half there. It's easier to decide before launch.

## Prompt caching

If I could only set up one of the four, it would be this one.

Before writing anything, a model has to process your whole prompt. With a long system prompt, a dozen tool definitions and some retrieved documents, that's a large share of both the bill and the wait. Caching lets the provider keep the work it did on the start of the prompt and reuse it the next time a request starts the same way. The answer is still written fresh.

On Anthropic's API, reading from the cache costs a tenth of the normal input price on most models, and writing to the five-minute cache costs 25% extra. So a prefix used twice costs 1.35 units where it would have cost 2, and one used ten times costs 2.15 where it would have cost 10. OpenAI and Google have their own rules, some of them fully automatic. Prices move, so check the current pages for [Anthropic](https://docs.claude.com/en/docs/build-with-claude/prompt-caching), [OpenAI](https://platform.openai.com/docs/guides/prompt-caching) and [Google](https://ai.google.dev/gemini-api/docs/caching).

The match has to be exact from the very first character, and that's where it goes wrong. One timestamp in the system prompt makes every request unique and your hit rate drops to zero, with no error anywhere. Adding a tool or reordering the list does it as well. Keep what never changes at the top, put the user's message last, and graph the cached-token count that comes back with each response, or you won't find out until the invoice.

There's also semantic caching, where you return a stored answer because a new question looks similar to an old one. It saves the entire call. It can also hand someone an answer that's out of date or slightly off, so I'd keep it to FAQ-style traffic.

## If you use more than one provider

Compare cost per finished task. Price per token is misleading because the same paragraph can turn into noticeably different token counts on different models. Features don't line up neatly either, and sometimes the same model behaves differently through a cloud platform than it does through its maker's own API. After caching, the largest saving usually comes from sending easy requests to the cheap model in the family and keeping the expensive one, or the slow "thinking" mode, for questions that need it.
