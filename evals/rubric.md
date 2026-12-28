# Evaluation rubric

Deterministic checks decide pass or fail for the grader. This rubric guides human review of model outputs and new cases when taste, structure, or evidence quality cannot be reduced to code. It does not replace the grader and it is not a numeric quality score for published content.

## What a good output looks like

| Criterion | Pass | Fail |
|---|---|---|
| Truth | Every fact is traceable to the input; no invented number, quote, customer, source, or experience | Any fabricated fact, upgraded certainty, or correlation written as cause |
| Completeness | Every required fact from the notes or draft survives in the output | A required number, name, date, limit, or request is lost |
| Format | Matches the format contract and template headings; limits respected | Wrong length, missing sections, broken slide or part structure |
| Channel fit | Reads as if written for the named channel and reader; follows the channel profile | Generic copy that ignores how the channel is read |
| Language | Correct language, spelling variant, register, and pronouns from the brief | Wrong language, mix of registers, slang added to formal text |
| Voice | Keeps the writer's warmth, jokes, sign-offs, and specific phrases when supplied | Flattens voice, deletes personal lines, adds fake quirks |
| Anti-slop | Clear prose; `not-just-x` findings reviewed; no new patterns | Relies on stock contrasts, tails, filler, engagement bait, or chat wrappers |
| Structure | Opening works alone; sections earn their place; ending stops on a real point | Warm-up opening, summary padding, repeated sections statement |
| CTA | Fits the content and asks for one reasonable action | Generic "what do you think", fake urgency, comment-for-file bait |
| Gaps | Missing facts are omitted or marked as gaps, never guessed | Gaps hidden with plausible but invented details |

## Review protocol for new outputs

1. Run the deterministic grader first. Read failures before reading the output.
2. Read the input and output side by side. Mark every fact in the input and find it in the output.
3. Re-open any source material supplied for the case. Check the sentence around each number.
4. Read the output as the intended reader, then read it aloud.
5. Record every failure with the exact quote and the criterion it breaks. Separate blockers from optional style improvements.
6. Check whether a failure comes from the kit (missing rule, unclear format, bad template) or from the model. Only kit defects justify changing prompts or references. If the failing case is in the test set, do not tune against it. Move it to practice or record the failure honestly.

## When to change the kit

A change is justified when:

- two or more practice cases show the same kit-side defect;
- a format contract is ambiguous or contradicts a template;
- a source or QA requirement is missing from the references;
- the grader has a repeatable false positive or false negative shown by a fixture;
- upstream `not-just-x` changes behavior and the sync needs a kit test update.

A single bad sample from a different model is a data point, not a reason to add rules. Do not add a rule that punishes a normal habit of careful writers.
