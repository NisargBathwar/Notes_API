# Notes API

A REST API for personal notes. Users register and log in, and each user can only see and change their own notes. It can also generate a short AI summary of a note.

**Live demo:** https://notes-api-y36y.onrender.com
*(Hosted on a free plan, so the first load can take up to a minute.)*

## Features

- User registration and login
- Passwords hashed with Argon2
- JWT access tokens that expire after 30 minutes (HTTP Bearer)
- Create, read, update and delete notes
- Per-user access: users can only view, edit, delete or summarise their own notes
- AI note summary using the Gemini API
- Simple web UI for trying the API

## Tech Stack

- Python
- FastAPI
- PostgreSQL
- SQLAlchemy
- PyJWT (JSON Web Tokens)
- pwdlib with Argon2 (password hashing)
- Google Gemini API (`google-genai`)
- Simple HTML/JS frontend
- Deployed on Render

## Setup

1. Clone the repository and open the folder.
2. Create and activate a virtual environment:
   ```
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install the packages:
   ```
   pip install fastapi uvicorn sqlalchemy psycopg2-binary python-dotenv pyjwt "pwdlib[argon2]" google-genai
   ```
4. Create a PostgreSQL database.
5. Create a `.env` file in the project folder:
   ```
   DATABASE_URL=postgresql+psycopg2://USER:PASSWORD@localhost:5432/DATABASE_NAME
   SECRET_KEY=your-long-random-secret
   GEMINI_API_KEY=your-gemini-api-key
   ```
   Never commit this file.
6. Run the server:
   ```
   uvicorn main:app --reload
   ```
7. Open `http://127.0.0.1:8000/docs` to try the API.

## Authentication

1. Register with `POST /notes/RegisterUser`.
2. Log in with `POST /notes/LoginUser` to get an `access_token`.
3. In `/docs`, click **Authorize** and paste the token.
4. Protected endpoints read the token from the `Authorization: Bearer <token>` header.

## Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/notes/RegisterUser` | No | Create a new user |
| POST | `/notes/LoginUser` | No | Log in and get a token |
| GET | `/notes/Current_User` | Yes | Get the logged-in user |
| GET | `/notes` | Yes | List your notes |
| POST | `/notes/add` | Yes | Create a note |
| PUT | `/notes/update?id=` | Yes | Update one of your notes |
| DELETE | `/notes/delete?id=` | Yes | Delete one of your notes |
| GET | `/notes/{id}/summary` | Yes | AI summary of one of your notes |

## AI Summary

The summary endpoint finds the note, checks that it belongs to the logged-in user, and sends its title and content to the Gemini API to get a short summary. Other users' notes return 404, and errors from the AI service are returned as a clean error instead of crashing the API.

**Privacy note:** the note text is sent to a third-party API (Google Gemini) to generate the summary, so don't use it with sensitive information. The free tier has usage limits.

## Deployment

Deployed on Render. Environment variables (`DATABASE_URL`, `SECRET_KEY`, `GEMINI_API_KEY`) are set in Render's settings, and the `.env` file is never committed.

## What I Learned

- Token-based authentication, from login to verifying a token on each request
- Why passwords are hashed and not stored
- Tying data to a user so people can't access each other's notes
- Using FastAPI dependencies for the database session and the current user
- Calling an external AI API safely: keys in environment variables, ownership checks before sending data, and error handling
- Deploying a FastAPI and PostgreSQL app and managing secrets through environment variables
