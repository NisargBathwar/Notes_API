# Noted — AI Notes App

A notes app with account-based access, full CRUD, and Gemini-powered summaries. Each signed-in user can view and manage their own notes.

## Features

- Register and sign in with username and password
- Password hashing with Argon2
- JWT authentication with 30-minute access tokens
- Create, view, edit, search, and delete notes
- Generate an AI summary for a note with Gemini
- Responsive frontend served by the same app as the API

## Tech Stack

- Python, FastAPI, SQLAlchemy
- PostgreSQL
- JWT with PyJWT
- Argon2 password hashing with `pwdlib`
- Google Gen AI SDK and Gemini API
- HTML, CSS, and JavaScript
- Render

## Run Locally

1. Clone the repository and open the project folder.
2. Create and activate a virtual environment:

   ```bash
   python3 -m venv venv
   source venv/bin/activate
