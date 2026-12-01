---
title: "How a base model becomes an assistant"
description: "How fine-tuning, reward models and reinforcement learning turn a next-token predictor into something you can talk to."
date: 2026-12-07
mode: professional
---

Give a freshly pretrained model the words "The president of the United States in 2006 was" and it might finish the sentence. It might also carry on into a quiz, because text that looks like that often continues that way. All it has learned to do is predict what comes next.

The steps that turn it into something you can talk to are called post-training. I'll go through them in the order they usually happen.

One idea helps with all of it. Post-training mostly draws out what pretraining put in. In Formula 1 terms, pretraining is the engine and chassis, and post-training is the aerodynamics and setup that let you use the power in a corner. How far that goes is argued about. The [LIMA](https://arxiv.org/abs/2305.11206) paper took the view that nearly all the knowledge comes from pretraining and alignment teaches style. Reasoning models complicate that, since they work through problems in a way base models rarely do unprompted.

## Examples first

Supervised fine-tuning shows the model conversations, anywhere from tens of thousands to around a million, with the kind of reply you'd like.

Each conversation is flattened into one sequence with special tokens marking who is speaking, ending with a marker that means "assistant, your turn". And because you want it to learn to write answers, the tokens of the user's question are left out of the loss. In PyTorch code you'll see them labeled `-100`, which is the value the loss function is told to skip.

This gets you a model that behaves like an assistant on requests resembling its examples. People ask for an unlimited range of other things.

## A model that scores answers

So you train a second network to judge. Take a language model, replace the final layer with one that outputs a single number, and you have a reward model.

Its training data is comparisons. Ask ten people whether an answer is a 6 or a 7 and you'll get noise, but ask which of two answers is better and they agree more often. The Bradley-Terry model turns a pile of "A beat B" into scores.

Some reward models look only at the final result, which suits math and code. A solution with nine good steps and one bad one then gets nothing. Process reward models score each step, and OpenAI's [Let's Verify Step by Step](https://arxiv.org/abs/2305.20050) found that supervising the process did significantly better on hard math problems. You can also use a general model as the judge, which is quicker to set up.

## Practice

Now the reinforcement learning. The model writes an answer, the reward model scores it, and the weights are nudged toward higher scores, over and over.

It's an odd form of RL, since the prompt doesn't react to anything. You get one prompt, one answer and one score, which is closer to a slot machine than a game of chess.

PPO is the algorithm behind [InstructGPT](https://arxiv.org/abs/2203.02155). It keeps four models in memory: the one being trained, a frozen copy of it, the reward model, and a value model that estimates how good things look partway through. GRPO, from [DeepSeekMath](https://arxiv.org/abs/2402.03300), gets rid of the value model by generating several answers to each prompt and scoring each against the group's average. Students would recognize it as grading on a curve. [Back to Basics](https://arxiv.org/abs/2402.14740) argues that older REINFORCE-style methods are enough for this setting and that much of PPO's machinery isn't needed.

## Cheating, and the leash

A reward model is an approximation, and the model in training will find where it's wrong. Maybe the reward model likes a certain phrase, so that phrase starts turning up everywhere. Maybe people rated agreement highly, so the model learns to flatter them and go along with false premises. [Gao et al.](https://arxiv.org/abs/2210.10760) measured the general pattern: push hard enough and true quality rises and then falls, while the reward keeps climbing.

The usual defense is a KL penalty. Compare the model's word choices with those of the frozen copy and charge it for drifting. Too small a penalty and it cheats. Too large and it learns nothing.

## Checking in place of judging

For some tasks you can do without the reward model. Run the code against tests. Compare the number with the known answer. The [Tülu 3](https://arxiv.org/abs/2411.15124) paper named this reinforcement learning with verifiable rewards, and it has two big attractions: a checker never gets tired, and it's harder to flatter.

[DeepSeek-R1](https://arxiv.org/abs/2501.12948) showed long chains of reasoning, including going back to fix mistakes, coming out of this kind of training. Post-training used to take a small share of the compute spent on a model. Labs working on reasoning have been raising that share on purpose.

A newer pattern is to train specialists from the same base, say one for code and one for conversation, and combine them afterward, by averaging their weight changes or by training a student to imitate them. In on-policy distillation the student makes its own attempts and the teachers correct those ([Agarwal et al.](https://arxiv.org/abs/2306.13649) is a good introduction).

If post-training mostly draws things out, you have to wonder what else is in there. Long, self-correcting reasoning only became easy to see once a training signal rewarded it. I'd be surprised if it's the last thing found that way.
