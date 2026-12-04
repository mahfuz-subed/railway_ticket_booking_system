---
description: Prepare code context for an external LLM explanation
---

I want to understand some code, but I will ask another LLM to explain it.

Inspect the relevant code: $ARGUMENTS

Prepare a compact, self-contained prompt that I can copy into another LLM.

Include:

1. The exact relevant code snippets.
2. File paths and line numbers.
3. Only the surrounding code or related files needed to understand it.
4. A brief description of what this code is responsible for.
5. The specific concepts or dependencies involved.

The prompt should ask the other LLM to:

- Explain the code in beginner-friendly language.
- Explain unfamiliar syntax and concepts.
- Show how the code works step by step.
- Explain how data flows through the relevant parts.
- Use small examples where helpful.

IMPORTANT:

- Do not explain the code yourself.
- Do not modify any project files.
- Keep the generated prompt concise.
- Output only the ready-to-copy prompt.
