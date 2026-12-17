# Security policy

## Reporting a vulnerability

Please **do not** open a public issue for security problems.

Report them privately through GitHub: go to the repository's **Security** tab and choose
**Report a vulnerability** ([direct link](https://github.com/timdhaeyer/football-manager/security/advisories/new)).

Include what you found, how to reproduce it and what impact you expect. You'll get a reply as soon as possible;
this is a volunteer project, so please allow a few days.

## Scope

Football Manager is a static web app without a backend. All data stays on the user's device. Relevant reports
include, for example, ways to run untrusted code in the app, leak locally stored data (such as children's names)
to third parties, or tamper with the deployed site or its build pipeline.

Only the latest version on `main` (the hosted app) is supported.
