---
title: "Getting people to read what they approve"
description: "How to design approvals, handoffs and pauses so that a person in the loop is paying attention."
date: 2026-12-21
mode: professional
---

On the architecture diagram there's a box labeled "human review", and everyone relaxes a little. Six weeks later one person is clicking Approve two hundred times a day, about as carefully as you'd read a cookie banner.

At that point you'd be better off with no review. Nobody is checking, and you have a log that says somebody did.

So the number to design around is how many approvals a person can give real attention to. I'd guess it's closer to ten a day than a hundred, though it depends on the work. Everything else follows from getting the volume under that.

## Which things get a pause

Anything you can't undo. Anything that leaves the company, like an email or a payment. Expensive operations. Cases where the agent itself has reason to doubt, such as weak retrieval or a failed check. And any consequential action taken while there's outside content in the context, because of [prompt injection](/blog/prompt-injection-is-architectural/).

Let low-stakes items through automatically and sample them later. Batch the routine ones. If the queue keeps growing anyway, adding reviewers won't fix it, and the filter needs another look.

## What the reviewer sees

A reviewer shouldn't have to reconstruct what's about to happen. Show the action itself ("send this email to 340 customers"), with the text. Show what differs from the usual or from the last version. Put the agent's sources one click away.

Then give them a third button. Approve and Reject are both dead ends when the draft is nearly right, so people approve it and wince. Let them edit.

Keep those edits, as a before-and-after pair. I can't think of better feedback than an expert showing you precisely what was wrong and what right looks like, and plenty of systems save the final version and drop the rest.

## Pausing for hours

An approval might come back after lunch or on Monday. The agent has to resume where it stopped with its state intact, so the state has to be saved somewhere that survives a restart.

This is easy if your agent is a defined flow, where every step boundary is a natural place to save. It's hard if it's an open-ended loop, where "where were we?" has no clean answer. That tips me toward explicit flows for anything with approvals in it. A loop is less work up front, which is why demos use them, and it's a fair choice early on. You can also put a small loop inside the one step that needs to explore and keep the rest fixed. ([Agent loops, and how they fail](/blog/agent-loops-and-how-they-fail/) goes through the trade-offs.)

## Handing over

Sometimes the agent should give up and pass the case to a person. Think about what that person receives. In the bad version it's a name and "customer needs help", and the customer explains everything again from the beginning.

A decent handoff has the original question, what the agent tried, what it found, and why it stopped. Cricket has a version of this: the batter coming in gets a few words from the one already out there about what the ball is doing. It takes five seconds and saves an over of finding out the hard way.
