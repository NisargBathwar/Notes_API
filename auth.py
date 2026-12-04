from pwdlib import PasswordHash
import os
from datetime import datetime , timedelta , timezone 
import jwt
from dotenv import load_dotenv
from fastapi import HTTPException , status

load_dotenv()
password_hash = PasswordHash.recommended()

SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = "HS256"
TIME_TO_EXPIRE = 30


def hashPassword(password : str):
    return password_hash.hash(password)

def verifyPassword(plain: str , hashed_pass : str):
    return password_hash.verify(plain , hashed_pass)


def create_access_token(data : dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=TIME_TO_EXPIRE)
    to_encode.update({"exp" : expire})

    return jwt.encode(to_encode , SECRET_KEY , ALGORITHM)

def verify_access_token(token : str):
    try : 
       payload =  jwt.decode(token , SECRET_KEY , algorithms=[ALGORITHM])
       return payload
    except jwt.PyJWTError: 
        raise HTTPException(status_code=401 , detail="Invalid Or Expired Token")

