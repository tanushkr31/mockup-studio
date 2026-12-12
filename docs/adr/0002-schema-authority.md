# ADR 0002 — Schema authorities

Accepted for R0 · 2026-12-12

FastAPI's generated OpenAPI document is authoritative for HTTP endpoints and their transport models, including the shared error envelope. Generate the frontend's HTTP types from that document. Keep versioned JSON Schema under `schemas/` for persisted layouts, asset and template manifests, persisted job payloads, and WebSocket events. Each artifact family has its own schema version and can evolve independently of the HTTP API.

Validate stored and imported documents against their schema at the backend boundary. Generate shared document and event types for TypeScript from their JSON Schemas. Where an HTTP route carries a versioned document, reference the document contract in the generated HTTP schema and validate the same schema server-side. This gives each payload one editable definition. Alembic revisions remain the authority for SQLite tables.

T02 verifies generated types and example documents against their respective authorities. T09 and T11 exercise template version compatibility and event reconciliation in their workflows.
