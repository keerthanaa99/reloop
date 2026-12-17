\# Code0 activity log



\## 1. Review of engine and lifecycle rules

\- Task: find gaps in sections 7 and 8 of docs/BLUEPRINT.md

\- Model: OpenRouter, Auto (free), Code-Zero agent

\- Prompt used: "Review docs/BLUEPRINT.md sections 7 and 8 only. Find missing

&#x20; edge cases, contradictions or unclear rules in the recommendation engine and

&#x20; lifecycle. For each finding, give an example input that shows the problem.

&#x20; Do not change any files."

\- What Code0 found: several possible issues, returned as working notes

\- What I checked: recalculated the router case by hand (repair -600, recycle

&#x20; -40, dispose -100) and compared the claims with sections 5 and 6

\- Accepted: define "repairable"; record re-assessments in history

\- Rejected: router choosing Repair (Recycle is higher); scrap shares needing to

&#x20; total 100% (they are per category); missing reason and user fields (both are

&#x20; in sections 5 and 6)

\- Outcome: asked Antigravity to clarify these rules in the blueprint and code

\- Other AI help: used Claude to cross-check the findings

\- Screenshots: code0-1.png



\## 2. Test coverage review of returns API

\- Task: find untested cases in returns.test.js and returns.service.js

\- Model: OpenRouter, Auto (free), Code-Zero agent

\- Prompt used: asked for up to 3 untested cases with input, expected result and

&#x20; code line

\- What Code0 found: repair-failed flow, successful override, unknown status

\- What I checked: compared each with blueprint sections 8 and 10 and the tests

\- Accepted: add a test for a successful override

\- Rejected: repair failure via /transitions (it happens through assessment);

&#x20; unknown status returning 409 (it is a validation error, 400)

\- Outcome: the override test was added and the suite passed (55 tests then)

\- Screenshot: code0-2.png



\## 3. Security review of the server

\- Task: find security problems in server/src

\- Model: OpenRouter, Auto (free), Code-Zero agent

\- Prompt used: asked for up to 4 findings with file, line, reproduction and fix

\- What Code0 found: rate limiting, repair cost validation, CORS wildcard,

&#x20; duplicate-ID message

\- What I checked: tried repair cost 0 in the app; reviewed which routes need a

&#x20; token and the existing validation test

\- Accepted: refuse CLIENT\_ORIGIN="\*"

\- Rejected: the other three (login is already limited; validator already blocks

&#x20; cost 0; duplicate message is visible only to signed-in users)

\- Outcome: CLIENT\_ORIGIN="\*" is now rejected, with a test; 61 tests pass.

\- Screenshot: code0-3.png













