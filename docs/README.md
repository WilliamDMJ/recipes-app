# Peekachef briefing documents

These four documents describe Peekachef: who it is for, what it does, how it looks and how it is built. They follow the method from the ESCP *Digital Product Design* workshop (Berlin, 28 October 2026), which builds an app from briefing documents with an AI coding agent.

| Document | What it answers | Why it helps |
| --- | --- | --- |
| [evidence.md](evidence.md) | What do we know about the people who will use the app, and how do we know it? | Stops us building on guesses. Every feature should trace back to a real problem. |
| [product.md](product.md) | What are we building and why? Strategy, scope, structure and skeleton, plus user stories. | One place that says what "done" means, so features don't drift and nothing is forgotten. |
| [design.md](design.md) | How does the app look and behave? Colours, type, components and rules. | Every new screen looks like the same app, without re-deciding colours and button sizes each time. |
| [architecture.md](architecture.md) | How is it built? The technology, where data lives and what talks to what. | Anyone (or any AI agent) can change the code without breaking how the parts fit together. |

## Why write documents for a personal app?

It is tempting to skip documents when you are the only user. They still pay off here, for three reasons:

1. **The AI agents that build Peekachef start from zero each time.** Each new coding session reads the repository, not the conversation that came before it. These files are the brief they read first, so they keep the same goals, rules and style without being told again. `AGENTS.md` points to them.
2. **Writing it down shows the gaps.** Filling in the user stories table showed which features have no test, which screens have no empty state, and which questions (for example, whether photos may leave the phone) are still open.
3. **It makes a later release much easier.** If Peekachef ever goes to the App Store, a lot of the thinking an investor, tester or designer would ask for is already here.

## The model behind product.md

The workshop uses Jesse James Garrett's *Elements of User Experience*. It stacks five planes, from abstract to concrete. Each plane depends on the one below it, so you decide them bottom-up:

```
  5 Surface    Visual design          -> design.md
  4 Skeleton   Interface, navigation  -> product.md section 4
  3 Structure  Interaction, info arch -> product.md section 3
  2 Scope      Features, content      -> product.md section 2
  1 Strategy   User needs, goals      -> product.md section 1 (backed by evidence.md)
```

If a decision on a higher plane feels hard, the answer is usually missing from a lower one. For example, "which button goes first on the home screen?" (skeleton) is easy once strategy says the main job is "decide what to cook in under a minute".

## Keeping them current

Update the matching document in the same pull request as the change it describes: a new feature adds a user story to `product.md`, a new colour goes in `design.md`, a new library goes in `architecture.md`.
