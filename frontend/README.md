# Noted frontend

A responsive web UI for the Notes API: account registration and sign-in, private note CRUD, search, and Gemini summaries.

## Deploy on Render

This repo includes a Render Blueprint. From Render, create a Blueprint for this repository and use the root `render.yaml`. The service runs `web_app.py`, which serves this frontend at `/` and mounts the existing API under `/api`. The API docs will be at `/api/docs`.

The Expense Tracker Blueprint already uses the workspace's one free Render Postgres database. To avoid provisioning a second free database, reuse that database's internal connection string for `DATABASE_URL` during Notes Blueprint setup. The Notes API uses separate tables. Render generates `SECRET_KEY`. During setup, also provide `API_KEY`, your Gemini API key. Keep both values private.

The build installs packages from `requirements.txt`.

## Notes about the current API

The existing Pydantic request models require an `id` and `owner_id` when saving notes, and require an `id` for account registration. The UI sends placeholders for the note fields that the API overwrites, and generates a registration id to work with the current API shape. Improving those request models later would let the server own these IDs cleanly.
