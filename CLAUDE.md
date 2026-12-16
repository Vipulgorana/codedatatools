# CLAUDE.md

All contributor rules live in [AGENTS.md](AGENTS.md). Read it first; it is binding for Claude Code.

Claude-Code-specific notes only:

- Start each session by reading `AGENTS.md` (including §1a precedence), then `docs/check_list.txt` and `docs/TASKS.md` to find the current prompt and its tasks, then the authoritative doc listed in `README.md` for that area.
- The Google Stitch MCP server (project `5490626456366120637`) may be used **read-only** (`list_*`, `get_*`, `download_file`) to check visual details. Never call `generate_*`, `edit_screens`, `update_*`, `apply_design_system`, `create_*`, `upload_design_md` or `delete_project`.
- Treat Stitch HTML as visual reference only. Production markup follows `docs/DESIGN.md §7` and `docs/ARCHITECTURE.md`.
- Use the scratchpad for experiments; do not leave benchmark or probe files in `src/`.
- Do not run `pnpm add` without satisfying AGENTS.md R3.

## Project continuity and planning

Planning and prompt generation are migrating to Claude following Prompt 13J.

For project onboarding, roadmap planning, architecture reviews and development prompt generation, consult:
- docs/PROJECT_HANDOVER.md
- docs/PROJECT_CONTEXT.md
- docs/EXECUTION_ROADMAP.md
- docs/PROMPT_GENERATION_RULES.md
- docs/SEO_RESEARCH.md
- docs/BUSINESS_STRATEGY.md

Historical execution reports are available under evidence/.

These documents provide supplementary context. Preserve the existing authority and precedence rules defined in AGENTS.md. Resolve discrepancies against current repository evidence and flag unresolved conflicts.

When operating as a planner:
- Generate implementation-ready prompts without modifying the repository unless explicitly requested.
- Independently review execution reports against repository evidence.
- Preserve architecture, design, security, privacy, accessibility, performance, SEO and AEO requirements.
- Challenge unsupported assumptions and identify regressions.
- Maintain founder approval boundaries.
- Generate concise, token-efficient prompts with acceptance criteria, verification requirements, recovery checkpoints and stopping conditions.
- Consult relevant documents selectively to minimize unnecessary context consumption.
- Never assume previous conversations are available.