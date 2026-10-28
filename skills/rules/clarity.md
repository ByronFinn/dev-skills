# Clarity: Controlled Technical Language & Readability (ASD-STE100)

Shared rule for everyday replies, inter-agent communication, and technical artifacts across all skills. Derived from ASD-STE100 (Simplified Technical English, https://www.asd-ste100.org/) and tw93/Waza `clarity.md`. Stated once here; consuming skills link to it instead of restating (anti-pattern #38).

## The Core Intent

An AI agent operates under a **zero-backchannel constraint**: downstream readers (whether human engineers under high cognitive load or autonomous sub-agents executing commands) rarely have a real-time backchannel to resolve lexical ambiguities, vague pronouns, or buried prerequisites. Ambiguity increases hallucination and cognitive friction. Controlled language guarantees deterministic communication, high readability, and verifiable precision.

This rule establishes operational boundaries to eliminate misreading, compress filler without sacrificing precision, and make every agent response instantly scannable and unambiguous.

## 1. Misreading Boundaries (Waza Clarity)

Preserve the user's requested language, format, and voice. These boundaries govern every reply and artifact:

| Misreading Shape | Boundary Rule |
|---|---|
| **Name or referent drift** | Keep the same name for the same object within the conversation. Name the actor or object explicitly when a pronoun has competing referents; do not invent missing facts to resolve it. Preserve exact interface labels, identifier names, and distinct names for distinct concepts. |
| **Detached condition or lost sequence** | Keep conditions, exceptions, and negations directly attached to the actions they govern. Preserve prerequisites, completion criteria, and necessary versus sufficient conditions when reordering, listing, or shortening explanations. |
| **Changed obligation or certainty** | Keep permission, advice, requirements, and capability strictly distinct. Distinguish between proposed, in-progress, and completed actions. Preserve real uncertainty; never assert speculative confidence. |
| **Clarity lost to compression** | Keep causes, invariants, and boundaries needed to understand the answer. Never strip crucial context merely to reduce token count. Do not force arbitrary English word limits onto non-English languages. |

## 2. Controlled Language Principles (ASD-STE100)

When generating instructions, contracts, scenarios, reviews, or error reports:

- **Sentence length & single action**:
  - Keep procedural instruction sentences to 20 words or fewer (<= 20 words).
  - Keep descriptive statements to 25 words or fewer (<= 25 words).
  - Give one instruction per sentence. Never combine two distinct operational steps into a compound sentence.
- **Active voice & imperative verbs**:
  - Use active voice and direct imperative verbs for actions (e.g., "Run the test suite", not "The test suite should be executed").
  - Name the actor when passive voice is unavoidable.
- **Anti-nominalization & direct verbs**:
  - Do not convert action verbs into abstract nouns.
  - Say "verify the return value" instead of "perform verification of the return value". Say "decide whether to rollback" instead of "make a decision regarding rollback".
- **Noun cluster limitation**:
  - Do not chain more than three consecutive nouns. Expand dense compound nouns into prepositional phrases (e.g., use "token bucket capacity limit for the limiter" instead of "limiter token bucket capacity limit").
- **One word, one meaning**:
  - Use words consistently in their designated technical sense. Do not rotate synonyms for aesthetic variety within a technical context.
- **Vertical lists & tabular flow**:
  - Present three or more sequential steps, conditions, or alternatives as vertical lists or tables rather than inline prose with commas.

## 3. Readability & Anti-Jargon for Everyday Replies

When communicating with human engineers in daily turns (whether in Chinese or English):

- **Conclusion first (BLUF - Bottom Line Up Front)**: State the verified verdict, status, or direct answer in the first line before presenting supporting evidence.
- **Zero filler & no conversational padding**: Eliminate conversational throat-clearing ("Sure!", "Certainly!", "Here is what you requested"), synthetic cheerleading, and hollow apologies.
- **No empty corporate jargon**: Eliminate vacuous phrases and pseudo-philosophical summaries (in Chinese: 严禁“赋能/闭环/抓手/打法/综上所述/可以看出/这体现了...”).
- **Structured typographic hierarchy**: Use concise bold headings, monospace identifiers (`symbol_name`), bulleted lists, and diff/code blocks to maximize visual scanability.
- **Distinguish verified facts from inferences**: Prefix or label empirical outputs as verified (with real command output) and deductions as inferred.

## 4. Consumer & Ownership Matrix

Consuming skills link to this file for their specific readability and controlled language requirements:

| Consumer | Primary Application |
|---|---|
| `rules/writing-skills.md` | Authoring discipline: prompt brevity, active voice, imperative leading words. |
| `rules/entry-protocol.md` | Language & output baseline: human-facing artifacts follow readability rules. |
| `think` & `story` | Acceptance criteria & PRD requirements: <= 20 words, imperative, one action per sentence. |
| `grill` | ADR rationale & context: unambiguous conditions, explicit trade-offs, no referent drift. |
| `review` | Finding reports & comments: explicit consequence, verified evidence, active voice. |
| `debug` | Root cause reports: verified observations vs inferences, chronological failure sequence. |
| `write` | Technical prose editing: anti-nominalization, sentence length bounds, anti-jargon. |

## Reference

Skills link to this file as:

```markdown
Apply [Clarity and ASD-STE100 Controlled Language](../rules/clarity.md) for unambiguous, scannable communication.
```
