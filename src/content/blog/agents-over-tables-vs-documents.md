---
title: "Agents over tables vs agents over documents"
description: "A text-to-SQL agent and a document agent look alike from the outside. Why they need almost opposite designs underneath."
date: 2026-11-23
mode: professional
---

Ask a text-to-SQL agent how many orders shipped late in March, and ask a document agent what the late-shipping policy says. From the outside it's the same box: question in, answer out. People describe the difference as SQL versus a vector database, which is true as far as it goes.

The SQL agent never retrieves the answer. It retrieves a description of where the answer could be computed (tables, columns, joins, the definition of "late") and writes code that computes it. The document agent finds text that already contains the answer and rephrases it.

## What follows from that

A schema is bounded. Twenty curated tables will often fit in the prompt, and then you can skip retrieval and never miss a table. You pay for the tokens on every call and somebody has to keep the descriptions current. A document collection has no such limit, so there you have to search.

SQL also comes with a free checker. The query parses or it doesn't. It runs or it doesn't. And you can compare its result with the result of a known-good query, which is how [Spider](https://arxiv.org/abs/1809.08887) and [BIRD](https://arxiv.org/abs/2305.03111) score models. With that in place you can use a smaller model and let it retry.

"Is this summary faithful to the source?" has no such test. You need a judge model or a person, and both are noisy. So I'd put the effort for documents before generation, into retrieval, and the effort for SQL after it, into checking and retries. ([Why naive RAG breaks](/blog/why-naive-rag-breaks/) covers the document side.)

They also go wrong differently. An unsupported claim from a document agent can at least be challenged: show me where it says that. A wrong number looks exactly like a right one. It goes into a slide and nobody asks.

## What the SQL agent needs to be told

Column names won't do it. `shp_dt_actl` means nothing without "actual ship date, filled in when the order leaves the warehouse, empty until then".

It needs the grain of each table, meaning what one row stands for, since most bad joins start there. It needs to know which joins are right and which only look right. Give it the agreed formula for each metric, including who's excluded, and the list of values a category can take, with the retired ones marked.

## Failures worth naming

| Failure | What it looks like | What helps |
|---|---|---|
| Wrong join | Several joins are valid SQL and it picks the wrong one | Wide, pre-joined tables |
| Fan-out | Joining two one-to-many tables counts rows twice | Aggregate first, or forbid the pattern |
| Grain mismatch | Daily totals joined to order-level rows | Curated tables at a stated grain |
| One word, two meanings | "Active customer" differs between sales and support | Make it state the definition before writing SQL |
| Full scan | No date filter | Add partition filters in code |
| Probing | Turn after turn of exploring the schema | Put the schema in the prompt |
| Dead values | Filters on a category that's been retired | List the valid values |

I'd worry most about the fourth. Both answers are plausible and both queries are correct for somebody's definition. Having the agent commit to a definition first gives the user a chance to object, and gives you something to test.

## Guardrails

Use read-only credentials, ideally the requesting user's own, and an allowlist of tables. Add tenant filters, consent flags and partition filters to the query in code, after the model has written it. Asking for them in the prompt works most of the time, and these are cases where most of the time is no good. Let the database enforce a cost ceiling.

When you evaluate, compare results and ignore the SQL text, since there are many ways to write the same query. Check that it used approved tables and chose the right definition for ambiguous terms. A leak of personal data should fail the run outright. The judge model can look at the paragraph explaining the numbers.

## Two weeks on the wrong thing

I built the first version of an analytics agent for the demo. It handled every question I'd thought to test and fell over on the production schema, with answers that sounded plausible and were wrong because it had hallucinated the joins.

I had treated the data layer as fixed and the agent as the part I could change, so I spent two weeks on prompt engineering. Those two weeks should have gone into data modeling. The prompt was what I could see, so the prompt was what I tuned.

What fixed it was a mart layer underneath. The second version was good because the first had failed in a specific way that I could diagnose. I'd still rather have found it in an eval than in front of a stakeholder.

So these days, with one of these systems, I'd ask what it would look like if the agent could only write very simple queries, and then build the tables that make that possible. By the time the model is called, most of the reliability has been decided.

## Questions that need both

"Why did conversion drop in the West last month?" needs the numbers and then something written by a person. I'd use two agents with separate context and run the numbers first. Once you know the drop was in one product during the second week, you can search two weeks of notes about that product and leave the rest alone.

The hard part is names. The warehouse has `region_cd = 'W'`, the notes say "West Coast", and a third system says "Western". Until those resolve to the same thing, nothing joins up.

And label where each statement came from. "Conversion fell 3 points (warehouse), around when shipping times changed (operations log)." Readers will trust a computed number and a written remark to different degrees, and they can only do that if they can see which is which.
