---
title: "Why naive RAG breaks, and how to fix it"
description: "Most RAG failures happen before the model sees anything. What to check, and which fix goes with which failure."
date: 2026-09-21
mode: professional
---

The first version of a RAG system takes an afternoon. Split the documents, embed the pieces, fetch the nearest few for each question and paste them into the prompt. It demos well. Then people ask real questions, some of the answers are wrong, and everyone starts editing the prompt.

Before touching the prompt, look at what the model was given. Very often it did a reasonable job with the wrong text.

## Work out which failure you have

Take one bad answer and find the passage that should have produced it. Then ask where that passage was.

If it never came back, you have a recall problem. If it came back in position 14 and you only kept five, that's ranking. If it was there alongside eight irrelevant chunks, you're drowning it, and models do worse with facts [buried in the middle of a long context](https://arxiv.org/abs/2307.03172) than with facts at either end.

Two others show up constantly. Someone asks "how do I cancel my subscription?" and the answer lives in "Account Termination Policy", so the words don't match. Or someone asks about `ERR_4012` and the embedding treats it as roughly the same thing as `ERR_4021`, because embeddings are good at meaning and poor at exact strings.

## Chunking

A thousand characters with some overlap is how everyone starts. It also cuts tables in half and separates headings from the paragraphs they introduce. Splitting along the document's own structure, so that sections, tables and code blocks stay whole, is the first thing I'd change.

You can also split where the meaning shifts, by embedding sentence by sentence and starting a new chunk when one sentence stops resembling the last. Another option is to search over small chunks but hand the model the larger passage around whichever one matched.

[Contextual Retrieval](https://www.anthropic.com/news/contextual-retrieval) from Anthropic is a neat addition. Before embedding a chunk, a model writes a line or two saying where it came from ("From the Q3 report, section on operating margins"), and that gets embedded along with it. They reported 35% fewer retrieval failures from that alone, and 67% fewer with keyword search and reranking added.

## Picking an embedding model

Use the [MTEB leaderboard](https://huggingface.co/spaces/mteb/leaderboard) to get down to three candidates, then ignore it. Measure recall on your own questions, the ones where you know which chunk holds the answer. Vector size and price will probably settle it if two are close. If every model struggles with your vocabulary, fine-tuning one on your own question-and-passage pairs is a sensible next step.

## Search two ways and merge

Embedding search knows that "cancel" and "terminate" are related. Keyword search, usually BM25, knows that `ERR_4012` means exactly that. Run both.

The usual way to merge them is [Reciprocal Rank Fusion](https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf), which scores each document as the sum of 1/(60 + rank) over the lists it appears in. A document ranked third in both lists gets 0.0317. One ranked first in one list and missing from the other gets 0.0164. Agreement wins, there's almost nothing to tune, and it holds up well, which explains why you see it everywhere.

## Rerank what you found

Embedding search scores the question and the passage separately and compares two vectors. A reranker reads them together, so it's far more accurate and far too slow to run over a whole collection. Fetch 30 to 50 candidates, let the reranker sort them, and keep the best handful.

## Fix the question first, if it needs it

"What about the second one?" is meaningless to an index. A short model call can rewrite it to stand alone, split a two-part question into two searches, or try several phrasings. [HyDE](https://arxiv.org/abs/2212.10496) goes further and has the model draft a pretend answer, then searches for passages that look like the draft, on the theory that answers resemble documents more than questions do.

All of these cost a call and some latency, and a loose rewrite can drift away from what the person asked. I'd add them only after seeing questions that need them.

## The whole thing

```
documents → structure-aware chunks → (optional) a line of context per chunk
          → keyword index + vector index

question  → (optional) rewrite
          → keyword search and vector search, in parallel
          → merge with RRF → rerank → keep 5 to 8
          → filter, dedupe, order
          → answer with citations
```

Filter on date and document type early, since that shrinks the pool before the slow steps. Permission filters have to be there from day one.

## Then keep measuring

Any of these changes can make your system worse. Better chunking for long reports may be worse chunking for short FAQ entries. Keep about a hundred real questions with the chunks that answer them, and check recall@k and MRR after every change, along with answer quality. [Searching for Best Practices in RAG](https://arxiv.org/abs/2407.01219) is useful reading because it tests many of these choices against each other.

As for giant context windows, I don't think they make any of this obsolete. Pasting a million tokens into every request is slow and expensive, and it makes the drowning problem worse. I'd save the big window for tasks that really do need a whole document or codebase at once.
