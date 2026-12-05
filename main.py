
from fastapi import FastAPI , HTTPException , Depends
from model import NotesCreate , User
from database import engine , SessionLocal 
import database_models
from database_models import  UserDB
from sqlalchemy.orm import Session
from auth import verifyPassword , hashPassword , create_access_token , verify_access_token
from sqlalchemy.exc import IntegrityError , SQLAlchemyError
from fastapi.security import HTTPAuthorizationCredentials , HTTPBearer
from test_gemini import summarize_note

app = FastAPI()

database_models.Base.metadata.create_all(bind = engine)

notes_list = [
    NotesCreate(id = 1 ,title="Maths" , content="Maths Notes" , owner_id=1),
    NotesCreate(id = 2 , title="English" , content="English Notes" , owner_id=2),
    NotesCreate(id = 3 , title="Gujarati" , content="Gujarati Notes" , owner_id=3)
]

def get_db():
    db = SessionLocal()

    try : 
        yield db
    finally : 
        db.close()


def init_db():
    db = SessionLocal()

    try : 
        count = db.query(database_models.Notes).count()

        if count == 0 :
            for note in notes_list:
                db.add(database_models.Notes(**note.model_dump()))
            db.commit()
    finally:
        db.close()

init_db()

security = HTTPBearer()

def get_current_user(data : HTTPAuthorizationCredentials = Depends(security) , db : Session = Depends(get_db)):

    token = data.credentials
    payload = verify_access_token(token)

    if payload is None : 
        raise HTTPException(status_code=401 ,detail="Invalid Token")

    
    username = payload.get("sub")

    if username is None : 
        raise HTTPException(status_code=401 , detail="Invalid Token")

    user = db.query(database_models.UserDB).filter(database_models.UserDB.username == username).first()

    if user is None : 
        raise HTTPException(status_code=401 , detail="User Not Found")

    return user

@app.get("/notes/Current_User")
def current_user(cu : database_models.UserDB = Depends(get_current_user)):
    return {"id" : cu.id , "username" : cu.username}
    

@app.get("/")
def welcome():
    return "Welcome to Notes App"

@app.get("/notes"  ,response_model=list[NotesCreate]  , status_code=200)
def get_Notes(db : Session = Depends(get_db) , cu : database_models.UserDB = Depends(get_current_user)):
    list = db.query(database_models.Notes).filter(database_models.Notes.owner_id == cu.id).all()

    return list


@app.post("/notes/add" , response_model=NotesCreate  , status_code=200)
def add_Notes(notes : NotesCreate  , db : Session = Depends(get_db) , cu : database_models.UserDB = Depends(get_current_user)):

    new = database_models.Notes(
        title = notes.title,
        content = notes.content , 
        owner_id = cu.id
    )
    db.add(new)
    db.commit()
    db.refresh(new)

    return new

@app.put("/notes/update" , response_model=NotesCreate , status_code=200)
def update_Notes(id : int , ud_note : NotesCreate , db : Session = Depends(get_db) , cu : database_models.UserDB = Depends(get_current_user)):

    update_note = db.query(database_models.Notes).filter(database_models.Notes.id == id).first()

    if update_note is None : 
        raise HTTPException(status_code=404 , detail="Not Found")

    if update_note.owner_id != cu.id :
        raise HTTPException(status_code=401 , detail="Not Authorized to updte this note")

    update_note.title = ud_note.title
    update_note.content = ud_note.content

    db.commit()
    db.refresh(update_note)

    return update_note


        
@app.delete("/notes/delete"  ,status_code=200)
def delete_Notes(id : int , db : Session = Depends(get_db) , cu : database_models.UserDB = Depends(get_current_user)):

    de = db.query(database_models.Notes).filter(database_models.Notes.id == id).first()

    if de is None :
        raise HTTPException(status_code=404 , detail="Not Found")

    if de.owner_id != cu.id : 
        raise HTTPException(status_code=401 , detail="Not Authorized")

    db.delete(de)
    db.commit()

    return {"note deleted"}


@app.post("/notes/RegisterUser" ,status_code=201)
def register_user(user : User , db : Session = Depends(get_db)):

    try : 
        new_user = database_models.UserDB(
                id = user.id , 
                username = user.username , 
                hashed_password = hashPassword(user.hashed_password)
            )
        
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400 , detail="Already Exists")
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=400 , detail="SQL ERROR")


@app.post("/notes/LoginUser")
def login_user(user : User , db : Session = Depends(get_db)):

    exists = db.query(database_models.UserDB).filter(database_models.UserDB.username == user.username).first()

    if exists is None :
        raise HTTPException(status_code=401 , detail="Invalid Email Or Password")

    verification = verifyPassword(user.hashed_password , exists.hashed_password)

    if verification is False : 
        raise HTTPException(status_code=401 , detail="Invalid Email Or Password")

    access_token = create_access_token(data={"sub" : exists.username})

    return {"access_token": access_token , "token_type" : "bearer"}

@app.get("/notes/{id}/summary")
def get_ai_summary(id : int , db : Session = Depends(get_db) , cu : database_models.UserDB = Depends(get_current_user)):

    note = db.query(database_models.Notes).filter(database_models.Notes.id == id , database_models.Notes.owner_id == cu.id).first()

    if note is None : 
        raise HTTPException(status_code=404 , detail="Not Found")

    
    summary = summarize_note(note.title , note.content)

    if not summary : 
        raise HTTPException(status_code=502 , detail="Failed to Generate Summary")

    return summary
