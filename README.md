# 🧪 OpenLIMS

<p align="center">
  <strong>Open-source, self-hosted Laboratory Information Management System for practical lab workflows.</strong>
</p>

<p align="center">
  <a href="#installation">Install OpenLIMS</a>
  ·
  <a href="#-features">Features</a>
  ·
  <a href="#-architecture">Architecture</a>
  ·
  <a href="#-local-development">Local Development</a>
</p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/version-v0.78.16-blue">
  <img alt="License" src="https://img.shields.io/badge/license-Apache%202.0-green">
  <img alt="Backend" src="https://img.shields.io/badge/backend-Django%20REST%20Framework-darkgreen">
  <img alt="Frontend" src="https://img.shields.io/badge/frontend-React%20%2B%20Vite-61DAFB">
  <img alt="Database" src="https://img.shields.io/badge/database-PostgreSQL-336791">
  <img alt="Assistant" src="https://img.shields.io/badge/assistant-OpenLIMS%20%7C%20OpenAI%20%7C%20Ollama-purple">
</p>

**Getting started:** [Installation guide](#installation) · [Guía de instalación en español](README_ES.md#instalación-paso-a-paso)

## OpenLIMS for iPhone

[View OpenLIMS on the App Store](https://apps.apple.com/app/id6845803420)

## Try the local demo

Requires Docker Engine/Desktop with Compose v2, Python 3.10+ and curl on Linux, macOS or WSL2. **These downloads become available when publication or recovery of the v0.78.1 release completes.** No application source build is required.

```bash
curl -fsSL https://github.com/Mokey2002/OpenLIMS/releases/download/v0.78.1/openlims-demo.sh -o openlims-demo.sh && sh openlims-demo.sh
```

The launcher creates `./openlims-demo`, prints the local URL and generated director password, and binds the demo to `127.0.0.1:8080`. Its data and configuration remain in that installation. Set `OPENLIMS_DEMO_DIRECTORY` or `OPENLIMS_DEMO_PORT` to choose another directory or port.

```bash
./openlims-demo/openlims doctor
./openlims-demo/openlims stop
./openlims-demo/openlims start
./openlims-demo/openlims update --version v0.78.1
```

For updates, select a newer **published** release; selecting the installed version performs health checks without changing data. See the [demo, production and update guide](docs/prebuilt-releases-demo-updates-v0780.md). The source-build installation below remains available.

---

## Overview

### Recent three releases

| Version | Improvements | Details |
| --- | --- | --- |
| **v0.78.16** | Open projects directly from My Work and keep project links visible when another dashboard section fails to load. | [Projects on My Work and Dashboard](#projects-on-my-work-and-dashboard) |
| **v0.78.15** | Open the seeded requester portal in one click from the shared sign-in page. | [One-click requester demo](#one-click-requester-demo) |
| **v0.78.14** | Share requests and reports within client teams. Verify the server session before opening the workspace. | [Client team access](#client-team-access) |

### Projects on My Work and Dashboard

After signing in, open a project from **Projects** beside **Your priorities** on
**My Work**, even when you have no assigned work. Directors can access all
projects. Other staff see the projects they belong to. The card shows up to six
projects and links to **View all projects**. **Plan → Dashboard** loads its
project list independently from samples, work items, and recent activity.
The project workspace loads audit events when you open **Activity**.

### One-click requester demo

On `/login`, choose **Open requester demo** under **Demo Accounts** to open
the portal as `demo-requester`. That button creates a requester session for
the seeded **Requester Portal Demo** project. You can view the example
requests and released PDF, print labels, and submit a test.

The local demo launcher enables one-click sign-in when it runs this version.
For a source-based evaluation installation, set
`OPENLIMS_REQUESTER_DEMO_ENABLED=true` in `deploy/.env` and rebuild the stack.
To populate the example account, project, and requests, run the full
`seed_demo` command in the API container.

```bash
docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.prod.yml up -d --build
docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.prod.yml exec api python manage.py seed_demo
```

Demo visitors share this account, so use fictional records. The server checks
that the setting is still enabled and the account still has requester-only
access to its demo project on each request.

### v0.78.14 — Client team access

The shared `/login` page has a **Requester sign-in** link at the top.
`/login?return_to=%2Frequester` opens that form directly.

#### Client team access

Lab directors can create named client teams under **Projects → Team → Client
teams**. Add each requester account to the project first, then select the
account and save its team permissions.

| Permission | What the account can do |
| --- | --- |
| **Submit requests** | Submit for the team, track requests it submitted, and print their submission labels. |
| **View team requests and results** | Open requests assigned to the team and download released reports, including reports for its own team requests. |

Grant either or both permissions. Assigned requesters choose a team that allows
submission for new requests in the project. Requesters without a client team
assignment in the project can submit individually. Only the submitting account
can print a request's labels.

To share an existing portal request, open it under **Receive → Workflow
Requests** and choose **Client team sharing**. Choose a team in the same project
where the submitting account already has team access. Select **Private to the
requester** to limit the request and its released reports to that account.
Clear both permission boxes and choose **Save access** to revoke a member's
team permissions. Shared visibility also requires current project membership.

### v0.78.13 — Kafka integration

#### Kafka requester events

OpenLIMS can publish new requester portal activity to an Apache Kafka cluster.
Create the topic `openlims.requester.v1` and give the OpenLIMS producer permission
to write to it. The Celery worker must be able to reach the brokers' advertised
addresses. Add these settings to `deploy/.env` for a source installation or to
the installation's `.env` for a prebuilt release. This example uses SASL over TLS.

```dotenv
OPENLIMS_KAFKA_BOOTSTRAP_SERVERS=kafka.example.org:9093
OPENLIMS_KAFKA_TOPIC=openlims.requester.v1
OPENLIMS_KAFKA_SECURITY_PROTOCOL=SASL_SSL
OPENLIMS_KAFKA_SASL_MECHANISM=SCRAM-SHA-512
OPENLIMS_KAFKA_SASL_USERNAME=openlims
OPENLIMS_KAFKA_SASL_PASSWORD='replace-with-producer-password'
COMPOSE_PROFILES=kafka
```

The security protocol defaults to `PLAINTEXT` for local brokers. Set
`OPENLIMS_KAFKA_BOOTSTRAP_SERVERS` to enable the integration and include `kafka`
in the Compose profiles to start its scheduler. For a prebuilt release, run
`./openlims start` from the installation directory. For a production-style
source installation, run the following command.

```bash
docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.prod.yml up -d --build
```

| Event | Queued when | JSON `data` fields |
| --- | --- | --- |
| `request.submitted` | A new portal request is submitted. | Empty object |
| `sample.received` | Staff record the first accession for a submitted sample. | `sample_id` |
| `report.released` | A director releases a report for a portal request. | `report_id` |

Each message is UTF-8 JSON with `schema_version` (currently `1`), `event_id`,
`event_type`, `occurred_at` (ISO 8601), `request_id`, `project_id`, and `data`.
Identifiers are public UUIDs. The topic is for trusted integrations that can read
events across projects. Requester systems can retrieve a released PDF with
authorized credentials at
`GET /api/v1/requester-requests/{request_id}/reports/{report_id}/download/`.

The same PostgreSQL transaction saves the workflow change and its outbox event.
The scheduler dispatches a Celery task every 15 seconds. The worker reads the
outbox, publishes in order per request, and uses `request_id` as the Kafka key.
Pending events survive a broker outage and retry when Kafka recovers. Delivery
is at least once, so use `event_id` to deduplicate. Inspect the `worker` and
`kafka-scheduler` logs to diagnose delivery issues.

### v0.78.12 — Requester demo

#### Requester demo

The full `seed_demo` command adds the `demo-requester` account and the
**Requester Portal Demo** project. The [one-click demo](#one-click-requester-demo)
opens the portal. In the portal, open **SUB-DEMO-0001**
to print a submission label or **SUB-DEMO-0002** to see recorded receipt and
download the released PDF. Lab staff can find the same requests under
**Receive → Workflow Requests**. The project also includes a published **Sample
condition check** test for trying a new submission.

### v0.78.11 — Requester sign-in

#### Requester sign-in

Open `/login` and use **Requester sign-in** with the account provided by your lab. **Continue to requester portal** opens your test requests. If you arrived through a bookmarked request, sign-in returns you to that request. **Lab sign-in** and **Demo Accounts** are on the same page.

### v0.78.10 — Requester portal

#### Requester portal

1. A director creates or invites a **Requester (portal only)** in **Admin → Users**, then adds the account to the appropriate project. Internal lab users can open **Receive → Requester portal** with their existing accounts.
2. In **Workflow Requests → Tests in the requester portal**, publish an active request type with an active default pipeline. Use a project-specific request type when the test should only be listed for that project.
3. Requesters use **Requester sign-in** on `/login` or open `/requester` directly. In the portal, choose a project and test, and enter one reference per sample. Download the PDF, print at actual size on 100 × 50 mm labels, and attach each label to the matching sample.
4. Staff scan the submission label in **Receive sample**, register the tube in the preselected project, and record physical receipt. Once the submitted samples are received, a director can approve the request and start the test workflow.
5. Requesters track receipt and request status in **My test requests**. Staff upload reports in **Workflow Requests**, and a director releases each report. The requester can then download it from the portal.

Portal accounts are assigned to projects by the lab and can access their own requests in those projects. On upgrade, apply migration `workflow_requests.0002_requester_portal` and rebuild both the API and web images. The web image blocks direct media URLs for workflow request reports.

### v0.78.9 — Navigation and import guidance

#### Navigation and import guidance

Imports and Workflow Designer show descriptions on hover or keyboard focus. The import details page explains what Run analysis and Download QC report do. The staging form includes expandable examples for Source system and External ID.

### v0.78.8 — Instrument export QC with Snakemake

#### Instrument export QC

1. Open a completed instrument file import in **Imports** and choose **Run analysis**. The form shows the saved export and, for Excel, the sheet used for import.
2. Choose the numeric reading column. To check plate coverage, also choose a well column and a 96- or 384-well layout. Use one plate per export or Excel sheet.
3. Run QC and open the report from the same import. It lists blank, non-numeric, or non-finite readings, and reports invalid, repeated, and missing well positions when plate coverage is selected. Report row numbers count data rows after the header, as in the import report.

The dedicated `qc-worker` runs the bundled, versioned workflow with Snakemake 9.14.6. Each run records the import, selected columns, input fingerprint, and workflow version. Technicians and administrators with import access can retry a failed analysis using the saved inputs. Viewers with import access can download finished reports.

For a source deployment, rebuild the backend images, start `qc-worker`, and apply migration `imports.0010_instrumentqcrun`. The standard Compose startup applies the migration through the API service.

### v0.78.7 — Staged instrument result imports

Rebuild the backend to install the Excel reader and apply migration `imports.0009_importrowreceipt`. The footer shows **v0.78.7**.

#### Instrument result imports

1. In **Imports**, select an instrument profile and optional project. Upload a UTF-8 CSV, TSV, or text export using the profile's delimiter, or choose an `.xlsx` workbook. For a multi-sheet workbook, preview to list its sheets, select one, and preview that sheet.
2. For safe retries, enter a stable **Source system** and provide an `external_id` column. Each ID identifies one source row within that instrument and source system. Identical rows are skipped. Changed data under an existing ID is reported as a conflict and never overwrites measurements. Review conflicts against the upstream source before assigning an ID to a genuinely new row.
3. Queue the import after reviewing the preview. Open its details to download the full row report. For a rejected keyed row, choose **Correct row**, edit its fields, and queue the correction. The child import links to the original row and leaves the original report intact.

Instrument API clients can opt in with a top-level `source_system` and an `external_id` on each row. API requests still require a unique `run_id` per instrument. The same external key works across uploads and API requests. Older imports and uploads without a source system retain their existing result mapping behavior and have no external receipts. Excel imports read stored cell values. Recalculate and save formula cells in Excel before upload.

### v0.78.6 — Barcode sample accessioning

**Receive → Receive sample** supports USB keyboard scanners and manual entry. Existing barcodes open the accessible sample; new codes start registration with a receiving project, sample type, and the lab’s published required fields. Unique identifiers and serialized receipt/confirmation requests prevent duplicate records on retries or concurrent scans.

Physical receipt records the receiving account, server time and reason separately from registration. Download Code 128 PDFs in 100 × 50 mm, 75 × 35 mm or A4 sizes, attach the label, then scan it again to confirm the selected tube. Wrong-label scans do not change records. Read-only and project permissions apply throughout, existing custody receipts are preserved, and the assistant is not involved.

Version/footer **v0.78.6**. Run migration `samples.0017_sampleaccession`; no dependency change. See the [barcode accessioning guide](docs/barcode-accessioning-v0786.md) for setup and audit details. The demo command remains pinned to v0.78.1.

**OpenLIMS** is an open-source, self-hosted Laboratory Information Management System built to support practical lab workflows such as sample tracking, project organization, collaborative experiment notebooks, inventory custody, internal workflow requests, instrument data ingestion, sequence analysis, local BLAST search, mass spectrometry review, legacy data migration, audit trails, reporting, role-based access control, and an assistant with optional OpenAI or local Ollama support that remains read-only unless a user explicitly confirms a supported action.

The project is designed as a lightweight, configurable, production-style foundation for research labs, small biotech teams, core facilities, and developer teams that need more structure than spreadsheets but do not want the cost or complexity of a traditional enterprise LIMS.

> **Status:** OpenLIMS is currently a production-style prototype. It is not yet a fully validated clinical, diagnostic, or regulated production LIMS.

**Current development version:** `v0.78.16`.

## Personal favorites

Open **Favorites** and choose **Pin current page** or **Unpin current page**. Pins belong to your account in that browser; they do not sync between browsers or computers. The old shared list is no longer used: re-pin your pages once after upgrading.

## Deployment Access

Hosted deployment addresses and access credentials are intentionally not
published in the repository. Authorized users should obtain access details
directly from the repository owner.

---

## ✨ Features

| Area | Capabilities |
|---|---|
| **My Work** | Project shortcuts, assigned work, workflow requests, experiments, QC, alerts, notifications, and overdue items |
| **Samples** | Sample lifecycle tracking, aliquots and parent/child lineage, custody, statuses, attachments, custom fields, reason-for-change logging |
| **Pipelines** | Dependency graphs, parallel and conditional steps, optional work, controlled retries, project/sample-type defaults, assignment by sample/batch/project, failure blocking, QC gates |
| **Analyses & procedures** | Admin-configurable analysis types, required result schemas, versioned procedures, SOP links, expected duration |
| **Projects** | Project workspaces, project-scoped visibility, membership, cross-project sample linking, unified sample-to-report workflow view |
| **Notebook** | Scoped collaborative notebooks, block experiments, immutable revisions, comments, assignments, review/sign-off, locking, cloning, and provenance-rich PDF export |
| **Inventory** | Site-to-well location hierarchy, generic barcodes, plate maps, reagent/lot metadata, immutable scan ledger, reservations, alerts, and cycle-count reconciliation |
| **Workflow Requests** | Configurable internal assay forms, triage/approval, SLAs, pipeline assignment, resource reservation, batch/plate grouping, requester messages, execution status, and approved reports |
| **Requester portal** | Project-scoped test requests, printable sample labels, receipt and status tracking, released reports, and separate submission and results permissions for client teams |
| **Imports** | Instrument CSV imports, flexible header detection, direct instrument/API ingestion |
| **Migration** | Legacy CSV migration profiles, reusable field mappings, preview/dry-run, queued imports, row review |
| **External IDs** | Preserve legacy sample IDs and aliases from older systems |
| **Sequences** | FASTA import workflows, sequence workspaces, sequence metadata and features |
| **Registry** | Configurable biological entity types, immutable versions, aliases, relationships, duplicate detection, review/registration, and physical-material links |
| **Molecular Biology** | Strict DNA/RNA/protein validation, circular topology, revision diff/restore, biochemical tools, virtual digests, construct assembly, feature libraries, and FASTA/GenBank interchange |
| **Alignments** | Clustal Omega alignment jobs with downloadable output |
| **BLAST** | Local BLAST database building and blastn/blastp search |
| **Mass Spec** | mzML, mzXML, mzData, featureXML, consensusXML, mzID/mzIdentML review using pyOpenMS |
| **Audit** | Audit events, barcode-scanned custody transfers, reason-for-change tracking, CSV exports |
| **Reports** | Project summaries, sample inventory, QC review, import summaries, audit activity, comparison and investigation CSV/PDF artifacts |
| **Visual analytics** | Investigation workbench, multi-sample/project/batch comparisons, result trends, outlier review, workflow bottlenecks, automatic charts |
| **Assistant** | OpenLIMS Rules, optional OpenAI or Ollama, clarification choices, visible removable context, investigation and comparison follow-ups, confirmed actions with expiring user-bound tokens and audit events |
| **Jobs** | Celery/Redis background jobs and real-time WebSocket updates |
| **Security** | HttpOnly browser JWT cookies, CSRF protection, refresh rotation/blacklisting, logout invalidation, role-based permissions, and Bearer JWT support for API clients |
| **Access requests** | Self-service project/role requests, administrator preview and approval queue, withdrawal/history, in-app notifications and atomic audited grants |
| **Localization** | Director-controlled, instance-wide English or Spanish UI, including the sign-in screen and workflow pages |
| **Shared foundation** | Stable public IDs, reusable links and attachments, versioned APIs, OpenAPI documentation, common project permissions and audit payloads, and server-enforced guarded module feature flags |

---

## 🧭 Table of Contents

- [Installation](#installation)
- [Server deployment](#server-deployment)
- [Core Concepts](#-core-concepts)
- [OpenLIMS Assistant](#-openlims-assistant)
- [Architecture](#-architecture)
- [Permissions](#-permissions)
- [Local Development](#-local-development)
- [Optional Local Ollama Assistant](#-optional-local-ollama-assistant)
- [Testing](#-testing)
- [Deployment Notes](#-deployment-notes)
- [Current Project Status](#-current-project-status)
- [Roadmap](#-roadmap)

---

## 🧬 Core Concepts

### Samples

Samples are the central records in OpenLIMS. A sample can be assigned to a project, placed in a container, linked to results, connected to sequence records, used in BLAST or alignment workflows, associated with mass spectrometry runs, and connected to external IDs from legacy systems.

Supported sample statuses:

| Status |
|---|
| `RECEIVED` |
| `IN_PROGRESS` |
| `QC` |
| `REPORTED` |
| `ARCHIVED` |

OpenLIMS supports controlled status changes with a required reason for change, helping create a stronger chain-of-custody and audit trail.

### Projects

Projects act as shared workspaces for lab teams. They can contain samples, sequence workspaces, imports, BLAST jobs, alignments, mass spectrometry runs, notes, migration jobs, and project activity.

Project membership controls what non-admin users can see and modify.

### Cross-Project Sample Linking

A sample has one primary project, but it can also be linked to additional projects. This supports cases where a sample belongs to one study or team but needs to be visible to another project without transferring ownership.

```text
Sample: S-ALPHA-001
Primary Project: PRJ-ALPHA
Linked Projects: PRJ-BETA, PRJ-GAMMA
```

Linked projects provide visibility, while primary project ownership controls modification and import permissions.

### Sample Lineage and Chain of Custody

OpenLIMS records directed relationships between source and derived samples for
aliquots, splits, derived materials, and pooled components. Lineage links reject
self-links and cycles, retain the amount and unit when supplied, and require an
audited reason. A derived sample can be created directly from the Traceability
workspace while inheriting the source project, linked-project visibility, batch,
and applicable default workflow.

Barcode or sample-ID scans can record receipt, check-out, check-in, transfer,
storage movement, processing, and disposal. Each custody event preserves the
previous and new container and custodian, the operator, scan value, timestamp,
and handling reason. Disposal clears physical custody and archives the sample.

### Inventory

OpenLIMS models storage from a physical site down to an individual well:

```text
Site → Building → Laboratory → Room → Freezer → Shelf → Rack → Box → Well
```

Locations, containers, samples, reagent lots, and registered materials can have
generic barcode identities. Scanned operations create immutable transactions
for receive, move, transfer, count, consume, adjust, quarantine, disposal, and
return. Every quantity transaction records the actor, reason, unit, before and
after values, and linked experiment, request, or work item when supplied.

Inventory items and lots retain vendor, catalog, manufacturer, received/opened
and expiration dates, cost, storage conditions, chemical identity, hazards,
GHS classifications, SDS/COA files, and disposal guidance. Plate maps support
well-level placement, while reservations, expiration/reorder alerts, cycle
counts, and reconciliation keep available stock auditable.

---

## 📥 Instrument Imports

Open **Receive → Imports** to preview and import CSV or Excel results. Hover over or keyboard-focus **Imports** for a short description. **Plan → Workflow Designer** has a similar tooltip for reusable workflow templates.

In the staging form, expand **About Source system** and **About External ID** for examples of values to reuse when exporting the same rows again. On a completed file import, **Run analysis** opens the QC column selector. **Download QC report** saves a CSV of flagged rows and wells when a report is available.

OpenLIMS also supports direct API ingestion.

Instrument profiles define:

- Instrument code and name
- Delimiter
- Sample ID column
- Column mappings
- Value types
- Numeric limits
- Allowed values
- Header row behavior
- Auto-detection of true CSV headers

### Flexible CSV Imports

Some instrument exports include metadata rows before the real CSV header. OpenLIMS can scan for the sample ID column and detect the actual header row.

```csv
Instrument,Example Analyzer
Run ID,RUN-001
Operator,Peter
sample_id,result,operator,qc_status
S-ALPHA-001,pass,Peter,PASS
```

---

## 🔁 Data Migration Toolkit

OpenLIMS includes a data migration toolkit for bringing legacy lab database exports into OpenLIMS in a safer, reviewable way.

```text
SISBI / legacy PostgreSQL, MySQL, SQLite, or CSV
   ↓
Migration profile
   ↓
Read-only datasets and field mapping
   ↓
Preview / dry run
   ↓
Confirm import
   ↓
Projects, inactive users, samples, metadata, work items, and historical results
```

The migration toolkit supports:

- Migration profiles
- Reusable field mappings
- Saved mapping templates that can be applied to another compatible profile
- CSV upload
- Director-managed read-only PostgreSQL, MySQL/MariaDB, and SQLite sources
- Schema/table inspection without arbitrary SQL
- Separate datasets for projects, users, samples, and historical results
- Preview / dry-run before import
- Required-field, data-type, relationship, status, and timestamp validation
- A source-and-mapping fingerprint that blocks a changed source after preview
- Per-job conflict policies: skip, merge blank fields, overwrite mapped fields, or create unique copies
- Project creation or matching
- Inactive user creation with unusable passwords and safe non-admin roles
- Sample creation or matching
- External sample IDs and aliases
- Custom field values
- Work items and results
- Migration job history
- Paginated migration row review
- Skipped/error row filtering
- CSV export for migration review
- Reconciliation reports with source, action, status, and entity totals
- Director-controlled rollback of tracked creations and updates

Database passwords are never stored in OpenLIMS. Configure the password in an
environment variable, enter only that variable's name in the connection, and
use a source account that has `SELECT` permission only. Remote hosts must also
be listed in `MIGRATION_DB_ALLOWED_HOSTS`. Each dataset has a row safety limit;
the final commit re-reads and fingerprints the source before writing anything.
Conflict policy is part of that fingerprint. Each committed job records the
objects it created and the original values it changed, allowing a director to
perform a guarded rollback. Rollback is blocked if later related data would be
put at risk.

### External Sample IDs and Aliases

OpenLIMS can preserve legacy identifiers from older databases or spreadsheets.

```text
Sample: S-UW-001
Source System: UW Legacy DB
Label: legacy_specimen_id
External ID: SP-00921
```

---

## 🤖 OpenLIMS Assistant

OpenLIMS includes an assistant for finding, explaining and summarizing accessible lab records. Supported changes use a preview and explicit confirmation before execution.

The assistant can help users ask questions such as:

- Show what needs attention across accessible lab work
- Find a sample by sample ID
- Summarize a project
- Show failed migration jobs
- Show skipped migration rows
- Explain why a migration job failed
- Identify the current logged-in OpenLIMS user

The assistant uses permission-checked backend tools as the source of truth. External models do not receive unrestricted database access. Workflow questions and query edits are read-only; supported lab changes are validated and executed by the backend only after confirmation.

The attention summary is permission-filtered and checks samples that have
remained in an active status for more than three days, missing sample
information, QC review states, aged open work items, failed instrument
imports, failed BLAST and alignment jobs, and admin-only system health
warnings. Inventory quantity, reservation, reorder, and expiry alerts are also
included when they need attention.

Sample summaries (`Summarize sample S-100`) include recorded work priorities,
QC check and review counts, and the five most recently recorded results with values,
units, and timestamps. Overall counts include older results; work attention counts
exclude completed/cancelled items. These summaries use current permission-filtered
records without an external model and offer workflow guidance and history follow-ups.
They do not assess release readiness or replace an authorized QC review.

The summary also shows up to three work items and three results needing attention,
including older QC failures outside the recent-results list. Work entries identify
the recorded owner, deadline, and flags; result entries show recorded QC reasons,
review notes, and compare values with configured reference limits without inferring a failure's cause.
Failures and rejected results come before pending reviews, with oldest records first
within each result group. Displayed counts identify omitted records, and long QC
reasons and review notes are marked as excerpts. Suggested result questions reload current records
and recheck access.

### Sample explanations and follow-ups

These explanations work with OpenLIMS Rules in both chat views. Replace `S-100`
with an exact accessible sample ID; quote an ID containing spaces.

| Ask directly | Or follow a selected sample with | Answer |
|---|---|---|
| `Explain sample S-100` | `Explain that more simply` | Short explanation of recorded flags and the first suggested check. |
| `Show evidence for sample S-100` | `Why does this sample need attention?` / `Show the evidence` | Current counts, bounded priority records, owners/deadlines, QC reasons, review notes, values, reference limits, and timestamps. |
| `What should I check first for sample S-100?` | `What should I check first?` | Review suggestions ordered by recorded failures/QC decisions, pending review, overdue work, then missing assignees. |
| `What is still unknown about sample S-100?` | `What don't we know?` | Missing values, unevaluated checks, missing notes/limits, invalid ranges, and the limits of the evidence. |

Spanish forms include `Explica la muestra S-100`, `Explícalo más simple`,
`Muestra la evidencia`, `¿Qué debo revisar primero?`, and `¿Qué no sabemos?`.
`In Spanish` / `In English` retains the current explanation focus. `Thanks` keeps
the selected sample; `same for S-102` repeats the current explanation for that
sample, and `Back to the previous sample` restores a recent supported read.
`Forget this conversation` clears context. A missing or conflicting selection
asks for one sample ID. Stable IDs survive renames, access is rechecked on every
read, and linked-project viewers can read without gaining modification rights.

Counts can overlap: unfinished-work flags exclude completed/cancelled items,
while result counts include historical records. Evidence shows up to three
flagged work items and three flagged results; when no results are flagged it
shows up to three recent results instead. Unknowns inspect the five recent
results and up to three priority results, deduplicated, rather than scanning
every result. QC notes are limited to 240 characters with an excerpt marker.
Reference comparisons describe configured inclusive limits and preserve unknown
or invalid values; an out-of-range value does not invent a recorded QC failure
or establish its cause. Review approval and QC check outcomes remain separate.

Recommendations do not assess every workflow dependency, prove release readiness,
or execute changes. Use `What next for sample S-100?` for the existing pipeline
guidance and an authorized reviewer for QC decisions. Neither a transcript nor
record snapshots are saved by these explanations; read-topic memory contains
only IDs and allow-listed read operations. OpenAI/Ollama can dispatch the same
permission-checked `sample_explanations` feature, whose evidence is not rewritten
by a model. No database migration or new model configuration is required.

### Workflow questions and follow-ups

Start with an exact project code, then refine the question:

| Ask | Behavior |
|---|---|
| `Which samples in project DEMO-360 are overdue and unassigned on the same step?` | Both conditions must match one step of one pipeline run. |
| `Which samples in project DEMO-360 are assigned to me and overdue on the same step?` | Finds your assigned work with an overdue condition on that same step. |
| `Only assigned to maria` | Replaces the filters with one exact, active project username. |
| `Also assigned to me` | Adds your ownership to an AND query while preserving scope. |
| `Which samples in project DEMO-360 are assigned to me and due tomorrow on the same step?` | Finds your available work with a deadline tomorrow on that same step. |
| `Also due today` | Adds today’s deadline window to an AND query. |
| `Only due within 7 days` | Replaces the filters with deadlines in the next 168 hours. |
| `Match any condition` | Explicitly switches AND to OR while keeping the project and scope. |
| `Remove the overdue filter` | Removes that requirement; it does not exclude overdue samples. |
| `Across the sample` | Allows the conditions to match different steps or runs of a sample. |
| `Refresh results` | Rereads current records and permissions from page one. |

When there are no matches, the answer reports counts for each condition among the
samples checked in that request. Counts can overlap and must not be added. A
partial scan, including the last page of a paginated search, is not a complete
project total. If more samples remain, use `Next page` before concluding there
are no matches in the project. No active pipeline does not prove work is complete.

An unclear follow-up keeps the previous query only when its filters, scope and
project access remain valid. Recovery choices apply to that previous query, not
the rejected edit. Named assignees use exact, case-sensitive usernames of active
project members; `me` means the authenticated user. Only one assignee is supported
per query. Assigned work belongs to unfinished steps in active/blocked runs,
including QC-waiting work; it is not a claim that the assignee is a QC reviewer.
Use same-step scope when overdue/QC must apply to that person’s step. Mixed
AND/OR, negation, arbitrary dates and nested conditions remain unsupported. These bounded workflow routes work with OpenLIMS
Rules and do not require OpenAI or Ollama.

Deadline filters apply to available active work on ready/in-progress steps with
satisfied dependencies. Today and tomorrow are calendar days in the server’s
active timezone (UTC by default), shown with exact start/end timestamps in each
answer. Today can include already-overdue work from earlier today; the next seven
days begin now and cover 168 hours. Start is inclusive and end is exclusive.
Undated, completed/cancelled or dependency-blocked work does not match deadline
filters. Refresh and pagination use current dates and records, not a frozen snapshot.

### Assistant Modes

| Mode | Description |
|---|---|
| **OpenLIMS Rules** | Built-in rule-based search and summaries with no external model required |
| **OpenAI** | Optional external LLM summaries and general conversation using server-side API configuration |
| **Ollama** | Optional local LLM summaries and general conversation using a self-hosted Ollama container |

If an LLM is unavailable, the assistant falls back to **OpenLIMS Rules** mode.

The rules layer also handles common conversational requests such as greetings,
help, the current application date, and the current application time. If a
question is unrelated to OpenLIMS but can be answered conversationally, the
constrained route classifier can send it to a separate general-conversation
prompt. That prompt receives no database records or tool output and cannot run
an OpenLIMS action. Requests that appear to require unsupported laboratory data
or application operations remain explicit unsupported requests instead of being
answered as general chat.

### General conversation and follow-ups

With an OpenAI or Ollama provider configured, enable
`OPENLIMS_ASSISTANT_LLM_ENABLED=true` and
`OPENLIMS_ASSISTANT_LLM_ROUTING_ENABLED=true`. In either chat view, try:

```text
Explain photosynthesis
Explain that more simply
Give me an example
Explain that in Spanish
What were we talking about?
```

Common explanation, example, language, and recap follow-ups reuse verified general
history without another classifier call. Other unmatched questions give the
classifier that history to interpret references. The model receives separate
system/user/assistant messages and guidance to answer directly, adapt detail and
language, explain with examples, and distinguish facts from uncertainty. Answer
quality still depends on the configured model; regression tests simulate provider
responses and do not establish equivalence to ChatGPT or a live-model quality score.

General memory keeps at most four question/answer pairs and 12,000 characters;
individual messages over 4,000 characters are excerpted with a marker. It expires
30 minutes after the last successful general answer. `Thanks` and `Okay` preserve
the context without adding filler; empty/failed model responses preserve the last
successful history for a retry. `Start over`, `Reset conversation`, or
`Forget this conversation` clears chat context. Switching to a lab tool clears
the active general transcript, while existing sample/project topic references
remain governed by their own memory rules.

The transcript is carried in a signed, user-bound **readable, not encrypted** token
in the current chat context; this feature adds no database transcript storage or
migration. Retained general messages are sent to the configured provider when
needed. Tool answers and lab record snapshots are not automatically added to
general memory or its answer prompt. General chat has no record/tool access;
lab requests continue through permission checks and supported changes still
require explicit confirmation. Rules-only mode remains available without a model.

The UI displays the active engine/model, such as:

```text
Using: OpenLIMS Rules
Using: OpenAI · gpt-5
Using: Ollama · llama3.2:1b
```

---

## 🧫 Sequence, BLAST, and Mass Spec Workflows

### Sequence Workspaces

Users can:

- Create sequence records
- Link sequences to samples and projects
- Store sequence metadata
- Add sequence features
- Import FASTA files
- Use sequences in alignment and BLAST workflows

```text
Sample → FASTA Import → Sequence Workspace → Alignment Job → BLAST Search
```

### Clustal Omega Alignments

OpenLIMS can queue Clustal Omega alignment jobs asynchronously. Alignment jobs store input FASTA, aligned FASTA, sequence count, alignment summary, status, and downloadable output.

### Local BLAST Search

OpenLIMS includes local BLAST support using NCBI BLAST+.

Users can:

- Upload FASTA files as local BLAST databases
- Build BLAST databases
- Run blastn searches
- Run blastp searches
- View parsed BLAST hits
- Inspect identity, e-value, rank, accession, and aligned regions

### Mass Spectrometry Workflows

OpenLIMS includes mass spectrometry support using pyOpenMS and OpenMS-compatible formats.

Supported workflows include:

- mzML, mzXML, and mzData upload
- featureXML parsing
- consensusXML parsing
- mzID / mzIdentML identification summaries
- TIC preview charts
- Spectra counts
- MS1/MS2 counts
- Retention time ranges
- m/z ranges
- Peak summaries
- Detected features
- Protein and peptide summaries
- Run comparison by project, sample, or manual selection

---

## 🧾 Audit Trail and Reports

OpenLIMS records important activity as audit events, including:

- Sample created
- Sample status changed
- Sample linked/unlinked from project
- Container assigned
- Attachment uploaded
- Results imported
- Migration imported
- FASTA imported
- Alignment queued or completed
- BLAST database built
- BLAST search completed
- Mass spec run uploaded or processed
- Settings changed

For controlled sample status changes, OpenLIMS records actor, before/after state, changed fields, reason for change, and timestamp.

Reports and CSV exports include:

- Project summaries
- Sample inventory
- QC review
- Import summaries
- Alignment summaries
- BLAST summaries
- Audit activity

---

## ⚡ Real-Time Job Updates

Background jobs run through Celery and Redis. OpenLIMS uses Django Channels and WebSockets to update the frontend when jobs change status.

Supported live-update workflows include:

- CSV imports
- Alignment jobs
- BLAST database builds
- BLAST searches
- Mass spec processing

---

## 🔐 Permissions

OpenLIMS uses role-based permissions and project-scoped access control. Browser sessions use HttpOnly JWT cookies with CSRF protection, refresh-token rotation, and logout invalidation. Bearer JWT authentication remains supported for scripts and non-browser API clients.

| Role | Purpose |
|---|---|
| **Admin / Director** | System administration; project-scoped sample access |
| **Tech** | Lab workflow access for assigned projects |
| **Viewer** | Read-only access |

### Sample Access Rules

| Role | Sample Visibility | Modify Samples |
|---|---|---|
| **Admin / Director** | Member primary/linked projects, plus samples with no projects | Yes, for visible samples |
| **Tech** | Member primary/linked projects, plus samples with no projects | Primary-project membership or ownership of an unassigned sample, subject to visibility |
| **Viewer / QC reviewer** | Member primary/linked projects, plus samples with no projects | No general sample editing; QC permissions remain separate |

Linked-project access allows a user to see a sample, but it does not automatically grant edit or import permissions.
No-project visibility requires both an empty primary project and no linked projects. Creatorship and assignment do not override project restrictions. Administrators can manage memberships, but must join a project to view its samples. Personal table preferences never expand this scope.

---

## 🏗 Architecture

| Layer | Technology |
|---|---|
| **Frontend** | React + Vite |
| **Production Web** | Nginx |
| **Backend API** | Django REST Framework |
| **Database** | PostgreSQL |
| **Background Jobs** | Celery |
| **Broker / Cache** | Redis |
| **Real-Time Updates** | Django Channels + Daphne |
| **Alignments** | Clustal Omega |
| **BLAST** | NCBI BLAST+ |
| **Mass Spec** | pyOpenMS |
| **Assistant** | OpenLIMS Rules, optional OpenAI, optional Ollama |
| **Reverse Proxy / TLS Edge** | Caddy or another trusted reverse proxy when used |
| **Deployment** | Docker Compose (development and production) |

High-level architecture:

```text
React Frontend / Production Nginx
   ↓
Django REST Framework API
   ↓
PostgreSQL

Redis
   ↓
Celery Worker
   ↓
Imports / Migrations / Alignments / BLAST / Mass Spec Jobs

Daphne + Django Channels
   ↓
WebSocket job updates

OpenLIMS Assistant
   ↓
Safe read-only backend tools
   ↓
Optional OpenAI or local Ollama summary
```

### Main Django Apps

| App | Responsibility |
|---|---|
| `samples` | Sample lifecycle, access control, attachments, transitions |
| `projects` | Projects, membership, project posts |
| `inventory` | Locations and containers |
| `imports` | Instrument profiles, CSV imports, direct instrument ingestion |
| `migration_toolkit` | Legacy CSV migration profiles, field mappings, dry-run previews, imports, and external IDs |
| `results` | Work items and structured results |
| `events` | Audit trail and audit export |
| `notifications` | User notifications |
| `custom_fields` | Configurable fields |
| `sequences` | Sequence records and features |
| `alignments` | Clustal Omega alignment jobs |
| `blast` | BLAST databases, jobs, and hits |
| `mass_spec` | Mass spec uploads, processing, summaries, and comparison |
| `settings_app` | Admin settings |
| `assistant` | Read-only assistant tools, OpenAI/Ollama summaries, and assistant status |
| `core` | Users, roles, permissions, search, shared utilities |

---

## Installation

### 1. Check what you need

Use a terminal on Linux or macOS, or an Ubuntu terminal in WSL2 on Windows. Install **Git**, **Docker with the Compose v2 plugin**, and **OpenSSL** first. Start Docker Desktop if you use it. These commands should succeed:

```bash
git --version
docker info
docker compose version
openssl version
```

This guide is for a **new installation on your own computer**, opened at **http://localhost:8080**. It builds the application from source and runs the frontend, API, database, and background worker in Docker. You do not need to install Python, Node.js, PostgreSQL, OpenAI, or Ollama separately. The first build downloads dependencies and can take several minutes.

For a shared lab server, also follow [Server deployment](#server-deployment). Do not overwrite an existing installation's environment file or database credentials.

### 2. Download OpenLIMS

```bash
git clone https://github.com/Mokey2002/OpenLIMS.git
cd OpenLIMS
cp deploy/.env.prod.example deploy/.env
chmod 600 deploy/.env
```

Run all remaining Docker commands from this **OpenLIMS folder**.

### 3. Set your local configuration

Run the following command **three times** to generate separate values for the Django secret, database password, and instrument key:

```bash
openssl rand -hex 32
```

Open `deploy/.env` in a text editor. Replace the existing values below; leave the other settings as they are. Replace each `REPLACE_...` placeholder with a generated value. Use the **same database password in both lines** that contain it.

```env
DJANGO_SECRET_KEY=REPLACE_DJANGO_SECRET
DJANGO_DEBUG=0
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
CSRF_TRUSTED_ORIGINS=http://localhost:8080,http://127.0.0.1:8080
OPENLIMS_PUBLIC_URL=http://localhost:8080
OPENLIMS_HTTP_PORT=8080

JWT_COOKIE_SECURE=false
CSRF_COOKIE_SECURE=false
SESSION_COOKIE_SECURE=false
SECURE_SSL_REDIRECT=false

POSTGRES_PASSWORD=REPLACE_DATABASE_PASSWORD
DATABASE_URL=postgres://openlims:REPLACE_DATABASE_PASSWORD@db:5432/openlims
INSTRUMENT_API_KEY=REPLACE_INSTRUMENT_KEY

OPENLIMS_ASSISTANT_LLM_ENABLED=false
OPENLIMS_EMAIL_ENABLED=false
```

The cookie settings above are for **local HTTP only**. Keep `POSTGRES_DB=openlims` and `POSTGRES_USER=openlims` from the template. Keep this file private; it contains your installation's secrets.

### 4. Build and start the application

```bash
docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.prod.yml up -d --build
docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.prod.yml ps
```

Wait for `db`, `redis`, and `api` to show healthy, and for `web`, `worker`, and `qc-worker` to be running. The API applies database migrations and collects static files automatically. If it is still starting, check its progress:

```bash
docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.prod.yml logs --tail=80 api
```

### 5. Create your administrator account

```bash
docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.prod.yml exec api python manage.py createsuperuser
```

Choose your username, email, and password when prompted. Password characters are not displayed while you type. There is **no default administrator password**.

A `createsuperuser` account has effective **admin** access in OpenLIMS without manual group assignment. Its username may be `root` or any other name; access follows the Django account permissions. If an older installation shows “No assigned role” for a superuser, update/rebuild the API and web frontend with this patch and sign in again. A regular account named `root` still needs an administrator to grant the appropriate role.

### 6. Sign in and check the installation

Open **http://localhost:8080** and sign in with the account you just created. Open **http://localhost:8080/api/health/** to check the API.

For an empty lab installation, you are ready to create your own projects and users. To explore connected example records instead, optionally run:

```bash
docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.prod.yml exec api python manage.py seed_demo
```

Use demo data only on an evaluation installation. It adds example records and enables the Registry and Notebook features. It does **not** create or change passwords: keep using your administrator account. New demo identities are non-login accounts.

### Stop and start again

Stop the installation without deleting its data:

```bash
docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.prod.yml stop
```

Start it again:

```bash
docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.prod.yml up -d
```

Database records and uploaded files are stored in Docker volumes. Keep the same Compose project name (`openlims`). **Do not use `down -v` to restart:** it removes the data volumes.

### Troubleshooting

| Problem | What to check |
|---|---|
| Cannot connect to Docker | Start Docker Desktop or ask your server administrator to grant Docker access. Confirm `docker info` works. |
| Port 8080 is already in use | Choose another `OPENLIMS_HTTP_PORT`, update both local origins and `OPENLIMS_PUBLIC_URL` to that port, then rerun the start command. |
| Page does not load or shows 502 | Check `ps` and the API logs above. The web service waits for a healthy API. |
| Sign-in check returns HTTP 400 | If the API logs show `Invalid HTTP_HOST header`, add the browser hostname to `DJANGO_ALLOWED_HOSTS` and recreate the API service. |
| Login fails or returns CSRF 403 | Use the exact configured browser address. Local HTTP needs the three secure-cookie settings set to `false`. |
| Database authentication fails | The password in `DATABASE_URL` must match `POSTGRES_PASSWORD`. Changing the environment file does not reset a password in an existing database volume. |
| A dependency download fails | Check network access and retry the build. Do not delete the database or volumes to fix download errors. |

## Server deployment

For access from other computers, use your server's real hostname and a trusted HTTPS reverse proxy. Before starting the same stack:

- Set `DJANGO_ALLOWED_HOSTS` to the hostname, without a scheme or path. Include `127.0.0.1` for the internal API health check.
- Set `CSRF_TRUSTED_ORIGINS` and `OPENLIMS_PUBLIC_URL` to the browser's exact HTTPS address, including a nonstandard port if used.
- Set `JWT_COOKIE_SECURE`, `CSRF_COOKIE_SECURE`, and `SESSION_COOKIE_SECURE` to `true`. Keep `DJANGO_DEBUG=0`.
- Have the proxy preserve `Host`, send `X-Forwarded-Proto: https`, and forward WebSockets under `/ws/`. Restrict direct access to port 8080 to the proxy/trusted network.
- Arrange backups of the database, uploaded files, and private configuration before using real lab data.

Then follow steps 4–6 using your HTTPS address. SMTP and external AI are optional. See [Deployment Notes](#-deployment-notes) for more detail. The separate [guided installer](deploy/installer/README.md) is an initial implementation requiring published image digests; it is not needed for this source-based setup and is not an upgrade tool.

### When the server IP changes

If users open OpenLIMS by IP, update the old address in `deploy/.env`. Use the
bare IP in `DJANGO_ALLOWED_HOSTS`. Use the exact browser origin, including scheme
and any port, in `CSRF_TRUSTED_ORIGINS` and `OPENLIMS_PUBLIC_URL`. For example,
an instance reached at `http://203.0.113.10:8080` would use these values.

```dotenv
DJANGO_ALLOWED_HOSTS=203.0.113.10,localhost,127.0.0.1
CSRF_TRUSTED_ORIGINS=http://203.0.113.10:8080
OPENLIMS_PUBLIC_URL=http://203.0.113.10:8080
```

Apply the changes by recreating the API service.

```bash
docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.prod.yml up -d api
```

For a prebuilt installation, edit its `.env` and run `./openlims start`. If users
open a DNS hostname, update its DNS record to point to the new IP and retain
the browser hostname in the OpenLIMS settings.

## 💻 Local Development

For editing source code with live reload, use this alternative **instead of** the installation stack above. Use a fresh checkout and environment file; do not replace an existing installation's configuration. You also need Node.js 22.12 or newer with npm (the locked Vite dependency also accepts Node.js 20.19–20.x).

```bash
cp deploy/.env.example deploy/.env
docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.yml up -d --build db redis api worker qc-worker assistant-monitor
```

The development API runs migrations automatically. Once it is running, create an administrator:

```bash
docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.yml exec api python manage.py createsuperuser
```

Start the frontend in a second terminal and leave it running:

```bash
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**. The API is at **http://localhost:8000**, and Django admin is at **http://localhost:8000/admin/**. The development Compose file does not start a frontend container. Demo data is optional: run `seed_demo` using the development API service, then sign in with your own administrator account.

---

## 🦙 Optional Local Ollama Assistant

OpenLIMS can run the assistant with a local Ollama model instead of an external LLM provider.

Enable the assistant in `deploy/.env`:

```env
OPENLIMS_ASSISTANT_LLM_ENABLED=true
OPENLIMS_ASSISTANT_LLM_PROVIDER=ollama
OPENLIMS_ASSISTANT_LLM_ROUTING_ENABLED=true
OPENLIMS_ASSISTANT_LLM_ROUTING_MIN_CONFIDENCE=0.65
OLLAMA_BASE_URL=http://ollama:11434
OLLAMA_MODEL=llama3.2:1b
OLLAMA_TIMEOUT_SECONDS=25
```

OpenLIMS first uses normalized deterministic routes. If no route matches, the
configured model may return a constrained, confidence-gated route hint from a
fixed allowlist. OpenLIMS then runs the normal permission checks, frozen
previews, and confirmation requirements. Invalid, low-confidence, or
unavailable model classifications fall back to an honest rule-based response.

Start the Ollama container:

```bash
docker compose -p openlims -f deploy/docker-compose.yml up -d ollama
```

Pull a small model:

```bash
docker compose -p openlims -f deploy/docker-compose.yml exec ollama ollama pull llama3.2:1b
```

Restart the API and frontend:

```bash
docker compose -p openlims -f deploy/docker-compose.yml restart api frontend
```

The Assistant page will show which engine is active: **OpenLIMS Rules**, **OpenAI**, or **Ollama**.

---

## 🧪 Testing

Run CI image-pull regression tests from the repository root (Python 3, no Docker required):

```bash
python3 -m unittest discover -s scripts -p 'test_ci_pull_images.py'
```

CI image pulls make up to three attempts for transient registry/network errors,
including Docker daemon `context deadline exceeded`, with 15- and 30-second backoff.
After primary retries are exhausted, an explicitly configured fallback registry
uses the same retry limits. Permanent errors fail immediately; failed fallback
pulls are never tagged as successful images.

Run backend tests:

```bash
docker compose -p openlims -f deploy/docker-compose.yml exec api pytest -v
```

Run Django checks:

```bash
docker compose -p openlims -f deploy/docker-compose.yml exec api python manage.py check
```

Run frontend build:

```bash
cd frontend
npm ci
npm run build
```

Run Playwright browser tests after starting a testable OpenLIMS environment:

```bash
cd frontend/e2e
npm ci
npx playwright install chromium
npm test
```

The CI workflow also validates `makemigrations --check`, production Compose configuration, the production frontend build, secure-cookie authentication, CSRF behavior, `/api/v1/` browser traffic, workflow navigation, logout/session invalidation, and the v0.29 performance/pagination regressions.

---

## 🩺 Health Check

OpenLIMS includes a health endpoint:

```bash
curl http://localhost:8000/api/health/
```

The health check verifies:

- Database
- Redis/cache
- Clustal Omega
- blastn
- blastp
- makeblastdb
- pyOpenMS

---

## 🔖 Frontend Version Footer

The sign-in page, lab workspace, and requester portal use `OPENLIMS_VERSION` in
their footers. It comes from the generated `frontend/src/version.js` file.
The current application version is **v0.78.16**.

Footer source:

```jsx
OpenLIMS {OPENLIMS_VERSION}
```

Before frontend dev/build, `frontend/scripts/write-version.mjs` generates the
version file using this order: `VITE_OPENLIMS_VERSION`, the root `VERSION` file,
the latest reachable Git tag, the existing generated version, then `development`.
For a normal version bump, update the root `VERSION` and regenerate
`frontend/src/version.js`; keep this badge and both README release notes aligned.
An explicit `VITE_OPENLIMS_VERSION` overrides the normal release version.

---

## 🚀 Deployment Notes

OpenLIMS can run locally, on a private lab server, on a VM, or on cloud infrastructure.

`deploy/docker-compose.prod.yml` provides the production-style stack with reusable PostgreSQL connections, optional Redis-backed Django caching, gzip compression, immutable hashed-asset caching, route-level frontend code splitting, and larger bounded API pages. The production stack runs Django under Daphne, serves the built React frontend through Nginx, keeps PostgreSQL and Redis internal by default, persists database/cache/media/static data, includes health checks, and exposes the web service on `${OPENLIMS_HTTP_PORT:-8080}`. Ollama remains optional through the `llm` Compose profile.

For a new installation, follow the [installation steps](#installation) and [server configuration](#server-deployment), including administrator creation. Keep an existing installation's `deploy/.env`; do not copy the template over it. Use `--env-file deploy/.env` with the production Compose commands so the configured host port is read consistently.

A typical production-style deployment uses:

```text
Trusted TLS reverse proxy / load balancer (optional when TLS is terminated upstream)
   ↓
Nginx React frontend
   ↓
Django API / Daphne ASGI
   ↓
PostgreSQL

Redis
   ↓
Celery Worker
```

For real-time updates, the production web tier forwards WebSocket traffic under `/ws/*` to the Django/Daphne API service.

### Performance settings

The production environment template enables the recommended connection/cache settings:

```env
DB_CONN_MAX_AGE=60
CACHE_URL=redis://redis:6379/3
```

`DB_CONN_MAX_AGE` reuses healthy PostgreSQL connections instead of reconnecting for each request. Redis database 3 is reserved for Django application caching; Celery broker/results and Channels continue to use Redis databases 0, 1, and 2 respectively.

### Database Backup

Create a backup:

```bash
docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.prod.yml exec -T db pg_dump -U openlims openlims > openlims_backup.sql
```

This command backs up the database only. Back up uploaded files and private configuration separately. Test restoration on an isolated installation, not over live laboratory data. On that isolated installation, restore the database with:

```bash
cat openlims_backup.sql | docker compose --env-file deploy/.env -p openlims -f deploy/docker-compose.prod.yml exec -T db psql -U openlims openlims
```

---

## 📌 Current Project Status

OpenLIMS is a production-style LIMS prototype with many production-shaped patterns already in place:

- Dockerized services
- PostgreSQL database
- Redis and Celery background jobs
- Django Channels real-time updates
- Unified My Work dashboard with bounded server-side summary aggregation
- Single-request application session bootstrap for user, feature flags, and unread-notification count
- Scalable API pagination with 50-row defaults and up to 200-row intentional collection pages
- Route-level React code splitting and production gzip/immutable asset caching
- Production PostgreSQL connection reuse and optional Redis-backed Django cache
- Targeted indexes for assigned-work and unread-notification hot paths
- Workflow-oriented Plan → Receive → Execute → Review → Report navigation
- HttpOnly browser JWT cookies with CSRF protection, refresh rotation/blacklisting, and logout invalidation
- Bearer JWT support for scripts and API clients
- Role-based permissions
- Project-scoped access control
- Backend-enforced Notebook and Registry feature flags
- Versioned `/api/v1/` browser traffic with compatibility routes
- Collaborative experiment notebooks and immutable revisions
- Inventory transaction ledger and cycle-count reconciliation
- Internal workflow request intake and resource reservation
- Cross-project sample linking
- Data migration toolkit
- External sample IDs and aliases
- Audit event logging
- Reason-for-change logging
- Upload validation
- CSV and FASTA import workflows
- Flexible CSV header detection
- Instrument profile mapping
- Sequence workspaces
- Clustal Omega integration
- Local BLAST integration
- pyOpenMS mass spectrometry workflows
- Reports
- Global search
- OpenLIMS Assistant
- Optional OpenAI assistant summaries
- Optional Docker-based local Ollama assistant
- Assistant engine/model indicator in the UI
- Admin settings
- Director-controlled English/Spanish interface
- System health checks
- Production Compose deployment and Nginx frontend image
- Backend, production-build, Compose, Playwright, and performance regression CI checks

Remaining production-readiness work includes:

- Formal data-retention and archive rules across laboratory records
- SSO and optional MFA
- External/S3-compatible file storage
- More formal backup and restore automation
- Monitoring and alerting
- Expanded regression and load coverage
- Validation-readiness documentation
- Formal regulated-environment validation package

---

## 🗺 Roadmap

Planned and future improvements include:

- Formal record-retention and archive controls instead of destructive deletion for laboratory records
- SSO and optional MFA
- More advanced migration support for multi-file exports and system-specific API connectors
- Plate layouts and multi-sample pooling calculations on top of lineage records
- More advanced QC approval workflows
- External file storage support
- Monitoring and alerting
- Validation-readiness documentation
- Assistant calculations for safe counts, averages, percentages, and summaries
- Continued query-count, large-dataset, workflow, reporting, and browser performance regression improvements

See [`docs/performance_scalability_v029.md`](docs/performance_scalability_v029.md) for performance and scalability implementation notes and [`docs/product_hardening_v0281.md`](docs/product_hardening_v0281.md) for product-hardening notes.

---

## 🎯 Project Goals

OpenLIMS aims to be:

- Lightweight
- Self-hosted
- Configurable
- Open source and extensible for laboratory-specific workflows and integrations
- Practical for real lab workflows
- Easy to run locally or on low-cost cloud infrastructure
- Useful for small labs, research groups, and biotech teams
- A strong foundation for lab workflow automation

---

## 👤 Author

**Eduardo L**

LinkedIn: https://www.linkedin.com/in/edlemus/

---

## 📄 License

Copyright © 2026 Eduardo Lemus.

OpenLIMS is open-source software licensed under the
[Apache License 2.0](LICENSE). You may use, modify, and distribute the source
code in accordance with the license terms.

Third-party dependencies and bundled components remain subject to their own
licenses. See [`docs/licensing_history.md`](docs/licensing_history.md) for the
project's licensing history.
