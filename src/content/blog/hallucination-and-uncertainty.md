---
title: "How to tell when a model is making things up"
description: "Detecting made-up answers from the outside, measuring whether a model knows when it's unsure, and checking that citations hold up."
date: 2026-10-12
mode: professional
---

Ask a model something it doesn't know and you usually get an answer anyway, in the same tone as the ones it does know. I wanted to understand what the research offers for telling the two apart, and whether the model has any idea itself.

## Two problems under one name

People say "hallucination" for two different things. An answer is unfaithful if the context it was given doesn't support it. It's unfactual if it's wrong about the world. You can have one without the other: a faithful summary of a document that happens to be wrong, or a true statement that appeared in none of the sources.

In a RAG system I'd worry about faithfulness first. A claim nobody can trace is a liability even when it turns out to be right.

## Catching it

If you can see inside the model, token probabilities give you something to work with. Low confidence on the important tokens is a weak but real signal, and [Kadavath et al.](https://arxiv.org/abs/2207.05221) found that models "mostly" know what they know. Some researchers train small probes on the internal activations. Neither helps much when all you have is an API.

With only an API, you can ask the same question ten times. That's the idea behind [SelfCheckGPT](https://arxiv.org/abs/2303.08896): a model that knows a fact tends to repeat it, and one that's inventing gives you different details each time.

Comparing the answers word by word doesn't work, since "Paris" and "the capital is Paris" look different and mean the same. [Semantic entropy](https://www.nature.com/articles/s41586-024-07421-0) first groups answers that entail each other, then measures how spread out the groups are:

```
semantic entropy = − Σ p(group) · log p(group)

10 answers, 1 group            0.00
10 answers, split 7 and 3      0.61
10 answers, 5 groups of 2      1.61
```

I like this one a lot. It needs nothing from the model except samples. The price is ten generations per question, so it's something you'd run on a sample of traffic or on high-stakes answers.

The third approach is to check against evidence. [FActScore](https://arxiv.org/abs/2305.14251) breaks a long answer into small facts, looks each one up and reports the share that's supported. RAG faithfulness metrics work the same way. All of it assumes retrieval found the right document to begin with, so check that before blaming the generator.

## Does the model know it's unsure?

Suppose a model says "90% sure" on 100 questions and gets 72 right, then "60% sure" on another 100 and gets 58 right. It's well calibrated in the second case and badly overconfident in the first. Expected Calibration Error averages those gaps, weighted by how many predictions fall in each group. Here it comes out at 0.10, and a perfectly calibrated model would score zero.

The other number you'll see is the Brier score, the squared difference between the stated probability and what happened. Say 0.9 and be wrong, and you score 0.81. Say 0.5 every time and you score 0.25 whatever happens. Lower is better, so it rewards being decisive as long as you're right.

Asking the model directly is tempting and doesn't work well. "Rate your certainty from 0 to 100" returns a number, but I wouldn't route or escalate on it. Training for helpfulness can make things worse: the [GPT-4 technical report](https://arxiv.org/abs/2303.08774) shows a base model that was well calibrated and a post-trained version that was noticeably less so. For classification-style outputs there's an old fix that still does the job, temperature scaling, where you divide the logits by one learned number. [Guo et al.](https://arxiv.org/abs/1706.04599) showed how far that gets you.

A model can be calibrated and still useless for your purpose. If it says "70%" on every question and is right 70% of the time, it's perfectly calibrated and tells you nothing about which answers to distrust. AUROC measures that second property, so look at both.

For an agent, a decent uncertainty signal is what makes it possible to decline or hand over to a person. Of the methods here, semantic entropy is the one I'd try first.

## Citations

A cited answer looks checked, which is exactly the danger. The link may go to a document that says something adjacent, or nothing of the kind.

[ALCE](https://arxiv.org/abs/2305.14627), a benchmark from Princeton, scores this in two directions using an entailment model. Citation recall asks whether each claim is backed by the passages it cites. Citation precision asks whether each citation is doing any work, or whether some are padding. Both build on the [AIS framework](https://arxiv.org/abs/2112.12870), which is worth reading for how carefully it defines "supported".

If you already run an LLM judge for faithfulness, try semantic entropy on the same answers and look at where the two disagree. I'd expect that list to teach you more than either score does.
