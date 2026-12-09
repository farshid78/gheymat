# Gheymat Project Rules for Freebuff

## Project identity
- Project: Gheymat / قیمت‌یاب
- Main repository: https://github.com/farshid78/gheymat
- The checked-out repository and its current source files are authoritative. Never assume the stack, architecture, HTML role, data sources, or build commands before inspecting the repository.

## Mandatory skill use
Before starting a task, identify the matching project skill(s) from `AGENT_ROUTING.md` and read each selected `skills/<skill-name>/SKILL.md` completely. If the Freebuff Skill Loader has these project skills registered, load them by their exact names as well. If they are not registered or the loader is unavailable, read the files directly from the repository; do not claim that a skill was loaded unless it actually was.

Always pair code changes with `gheymat-qa-debugging` and the relevant technical skill. For a full repository audit, start with `gheymat-project-audit`.

## Non-negotiable engineering rules
1. Inspect the current branch, commit, `git status`, repository structure, and existing user changes before editing.
2. Preserve user changes. Never overwrite an existing `AGENTS.md`; merge these rules with existing project rules and preserve all valid instructions.
3. Do not rebuild the project from scratch, create a parallel implementation, or change architecture without a documented technical reason and migration plan.
4. Do not remove working functionality to simplify a change. Check callers, dependencies, and regression impact before modifying or deleting files.
5. Do not invent source APIs, live prices, test results, build results, APKs, commits, or workflow runs.
6. Clearly distinguish real data from fixtures, mocks, cached/stale values, unsupported sources, and unverified assumptions.
7. A feature is not complete merely because its class, screen, button, or method exists. Verify the complete path from user action through logic and data to the visible result.
8. Do not claim a test, build, install, runtime check, GitHub Actions run, or artifact upload succeeded unless it was actually executed and its result inspected.
9. Report unavailable tools, credentials, Android SDK/Emulator, external services, or GitHub permissions as `Blocked` or `Not Tested`; never convert missing evidence into a pass.
10. Do not commit, push, tag, publish, release, delete data, rewrite Git history, or change repository secrets unless the user explicitly authorizes that exact action.

## Project outputs
The user's intended deliverables include a functional HTML output and an Android APK built by the repository's GitHub Actions workflow. First inspect the actual project and establish how HTML is intended to work; do not invent a web app or assume the HTML and APK share the same implementation. Verify the APK comes from the current workflow run and current source revision, not an old/local artifact.

## Required verification report
For each task, report:
- files inspected and changed;
- root cause and fix for each confirmed defect;
- commands/tests actually run and their exact outcomes;
- regression checks;
- HTML status, where relevant;
- GitHub Actions run and APK artifact status, where relevant;
- items that remain blocked, untested, or partially working.

Use `PASS`, `PASS WITH LIMITATIONS`, `FAIL`, or `NOT VERIFIED` only when supported by explicit evidence.
