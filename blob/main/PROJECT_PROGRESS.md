Gheymat — Project Progress & Continuity

Project Identity

- Project: Gheymat
- Repository: https://github.com/farshid78/gheymat
- Purpose: Product price discovery, comparison, and price tracking
- Architecture: Local-first, no dedicated backend currently available

Development Contract

Development is incremental and cumulative.

Every new stage MUST continue from the actual integrated repository produced by all previous stages.

Never recreate the project from scratch.
Never discard working features without documented justification.
Never claim a file, commit, test, or build exists unless verified.

Current Status

- Current stage: 2
- Last completed stage: Stage 2 — Data Models and Architecture Contracts
- Next stage: Stage 3 — Local Database and Persistence
- Overall status: Stage 1 completed; WebView host + HTML source of truth

Completed Stages

- Stage 1 — Baseline and Architecture (CI build success)
- Stage 2 — Data Models and Architecture Contracts (CI build success; commit 8c5d3f3)

Architecture Decisions

- To be documented after repository inspection.
- Existing technology choices must be inspected before modification.
- Avoid introducing unnecessary frameworks or dependencies.

Implemented Features

- To be audited and documented.

Repository Changes

For each stage, record:

- New files
- Modified files
- Removed files and justification
- Architectural changes
- Migration notes

Testing

Record actual test results:

- Unit tests
- Integration tests
- UI tests
- Lint
- Debug APK build
- Regression checks

Do not mark unexecuted tests as passed.

Known Issues

- APK not yet built locally; CI build required.
- Data models, storage, and price collection are future stages.

Stage Completion Record

For every completed stage:

Stage:

Status:

Summary:

Files Added:

Files Modified:

Files Removed:

Tests Executed:

Tests Passed:

Tests Failed:

Known Issues:

Commit SHA:

Next Stage:

Instructions for AI Agents

Before starting any stage:

1. Read this file.
2. Inspect the actual repository and current branch.
3. Verify the latest completed stage and commit.
4. Review relevant source files and tests.
5. Continue from the existing integrated project.

After completing a stage:

1. Run applicable tests and builds.
2. Perform regression checks.
3. Update this file with factual results.
4. Commit changes if repository write access is available.
5. Report the commit SHA only if verified.
6. Stop and wait for approval before starting the next stage.

The project must remain one integrated, evolving codebase throughout development.
