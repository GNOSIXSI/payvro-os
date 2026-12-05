# ADR-0002 — Source-available core: PAYVRO OS (public, FSL-1.1-ALv2) and a separate hosted service

- Status: Accepted

## Context

Facts
- The core that decides "this was paid" must be readable by the people who rely on it.
- A hosted service for businesses that do not want to install anything is possible, and lives in a separate private repository.

Inference
- A business deciding whether to trust software that says "this was paid" benefits from being able to read the code that decides it.

## Decision

Two repositories.

| | PAYVRO OS | PAYVRO Cloud |
|---|---|---|
| Repo | `GNOSIXSI/payvro-os`, public, FSL-1.1-ALv2; converts to Apache-2.0 after two years | `GNOSIXSI/payvro-cloud`, private |
| For | The owner or developer who installs it with their own agent, also locally | Any business that wants to charge without installing anything |
| Tenancy | One business per install (ADR-0003) | Many businesses, one deployment |
| Contains | The whole engine, base templates, DEMO mode, install flow | What only exists because many businesses share one service |

The engine — verification, state machine, bitácora, pey client — is always in OS and available under FSL-1.1-ALv2. Cloud consumes it and never forks it (ADR-0008). Public copy describes the repository as código disponible (fair-code).

What goes where: if a business running alone needs it to charge and release safely, it belongs in OS. If it exists only because many businesses share one service (isolation, billing, staff tooling) or because it costs money per use (messaging, a hosted agent), it belongs in Cloud.

## Consequences

- Security fixes to the engine are public by construction. Cloud must be able to take a new engine version within a day (ADR-0008 makes that a one-command sync).
- OS can never depend on anything private. Cloud can depend on OS.
- Nothing about the hosted service's customers, prices or provider conversations is written in this repo.
- The name PAYVRO and its logos are not licensed by FSL-1.1-ALv2; `TRADEMARKS.md` states the boundary.
