---
title: "When to use a knowledge graph"
description: "Graphs answer one kind of question that tables and document search both handle badly. How to tell if yours is that kind."
date: 2026-11-30
mode: professional
---

In December 2021 a lot of companies needed the answer to one question: which of our systems use Log4j? It sounds like a lookup. The trouble was that a system might use it through a library that used another library that used it, three or four levels down, and many teams ended up searching build files by hand.

Databases are good at how many, and document search is good at what does it say. This was a question about how things are connected, at a depth nobody knew in advance. That's the kind graphs are for.

## Is your problem shaped like that?

I'd look for most of these before considering one:

- The relationships are what you care about. You'd draw the domain on a whiteboard as a network.
- Answers take several hops, and no single record contains the whole chain.
- You can't say ahead of time how many hops.
- You can name the types of things and the types of links, and people agree on the names.

Needing provenance can settle it. An edge can carry the source that asserted it and how strong the evidence was, which an embedding has no place for.

## Why the alternatives struggle

Vector search ranks passages by resemblance to the question. In a multi-hop question, the passage in the middle doesn't resemble it. You ask about a drug, and the link you need is a paragraph about a biological pathway that never mentions the drug. Similarity has no way of finding that paragraph. Following edges does.

SQL can do it, with recursive queries that are unpleasant to write and hard to tune. It gets worse when there are dozens of relationship types, each with few entries, because you end up with dozens of nearly empty join tables and a migration whenever someone adds another type.

On the graph side you'll meet two families. Property graphs such as Neo4j put properties on nodes and edges and are the common choice for applications. RDF stores hold subject–predicate–object facts with formal semantics, and you see them where shared vocabularies already exist, as in biomedicine.

## Building one from text

Microsoft's [GraphRAG](https://arxiv.org/abs/2404.16130) is the version most people start from. Offline, a model extracts entities and relationships from documents, duplicates are merged, the graph is clustered into communities and each community gets a summary. At question time you can explore outward from the entities mentioned, or query the summaries, which lets you ask what the main themes are across the whole collection. Plain retrieval can't do that second one.

It's expensive, since a model has to read everything. [HippoRAG](https://arxiv.org/abs/2405.14831), [LightRAG](https://arxiv.org/abs/2410.05779) and [RAPTOR](https://arxiv.org/abs/2401.18059) make different trade-offs (RAPTOR builds a tree of summaries, so it isn't strictly a graph).

The step that tends to go wrong is deciding that "EGFR", "epidermal growth factor receptor" and "ERBB1" are one thing. A missed merge raises no error. The graph simply has a hole in it, and you find out months later, if you find out.

## Where they clearly pay off

Biomedicine is the famous case. That a gene exists is of little use to anyone. That a variant in it makes a tumor respond to one drug, unless a second mutation is present, is the useful part, and real questions chain several facts like that together. The field already had standard vocabularies for genes, diseases and drugs, so the hardest part of building a graph was done before anyone started. It also needs provenance, because a finding from a large trial and one from a single lab study shouldn't carry the same weight.

Infrastructure is the everyday case: service maps, cloud permissions, package dependencies, data lineage. What breaks if this fails? What could have caused this outage? Those two are the same walk in opposite directions, downstream for the damage and upstream for the cause, so one graph answers both. Supply chains work the same way.

## Reasons not to

Single lookups are cheaper with ordinary search. Counting belongs in SQL. Dense, uniform relationships are a table. If the content changes constantly, rebuilding may cost more than you get back. And if you can't agree on the node types, or can't merge duplicates reliably, you aren't ready, however good the demo looked.

Should you go ahead, test the graph by itself before you test the answers. Take a hand-checked sample and see whether entities were merged correctly and edges are true. Then check that retrieval returns the right path, and only then that the answer sticks to it. Count edges by type over time too, since a sudden drop usually means an extraction job broke.

Before building anything, have a look at your data catalog. Tables, columns, owners, lineage and metric definitions, all linked to one another: it's a graph already. Giving an agent access to it, so it can find out what a column means and what feeds it, is graph retrieval with most of the construction already paid for.
