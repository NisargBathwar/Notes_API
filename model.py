
from pydantic import BaseModel


class NotesCreate(BaseModel):
    id : int
    title : str 
    content : str 
    owner_id : int

class User(BaseModel):
    id : int 
    username : str
    hashed_password : str