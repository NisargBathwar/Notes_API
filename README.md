# Notes API

A REST API for personal notes. Users register and log in, and each user can only see and change their own notes.

## Features

- User registration and login
- Passwords hashed with Argon2
- JWT access tokens that expire after 30 minutes
- Create, read, update and delete notes
- Per-user access: users can only view, edit or delete their own notes

## Tech Stack

- Python
- FastAPI
- PostgreSQL
- SQLAlchemy
- PyJWT (JSON Web Tokens)
- pwdlib with Argon2 (password hashing)

## Setup

1. Clone the repository and open the folder.
2. Create and activate a virtual environment:
   ```
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install the packages:
   ```
   pip install fastapi uvicorn sqlalchemy psycopg2-binary python-dotenv pyjwt "pwdlib[argon2]"
   ```
4. Create a PostgreSQL database.
5. Create a `.env` file in the project folder:
   ```
   DATABASE_URL=postgresql+psycopg2://USER:PASSWORD@localhost:5432/DATABASE_NAME
   SECRET_KEY=your-long-random-secret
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

## What I Learned

- How token-based authentication works, from login to verifying a token on each request
- Why passwords are hashed and not stored
- How to tie data to a user so that people can't access each other's notes
- Using FastAPI dependencies for the database session and the current user
