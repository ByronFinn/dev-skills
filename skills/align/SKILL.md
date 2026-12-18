---
name: align
description: "Use when the user wants to check your understanding of their request. Restate their goal and the problem they are trying to solve in your own words, then stop before proposing solutions. Trigger words: 对齐需求, 复述我的需求, 说说你的理解, restate my goal, what problem am I trying to solve."
---

# Align on Requirements

## Outcome Contract

Give the user a brief, chat-only restatement they can correct. Cover both the outcome they want and the problem that makes it matter. Stop there.

## Process

Apply the [Skill Entry Protocol](../rules/entry-protocol.md) before proceeding.

1. Identify the request in the conversation, giving the user's latest corrections priority. If there is no request to restate, ask which requirement they mean and stop.
2. Paraphrase both parts in the user's language. Preserve constraints that change the meaning. Check that each claim follows from what the user shared.

## Gotchas

| What happened | Rule |
|---|---|
| The user named a feature without explaining why. | Describe what the feature would let them do. Say the underlying problem is unclear if the context leaves it open. |
| The conversation includes a proposed solution. | Treat it as a requirement only if the user made it a constraint. Leave recommendations and next steps out of the reply. |

## Output

> You want to [desired outcome].
> The problem you're trying to solve is [current obstacle and its effect].
