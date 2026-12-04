
from sqlalchemy.orm import declarative_base
from sqlalchemy import Column , Integer , String , Float 

Base = declarative_base()

class Notes(Base):

    __tablename__ = "notes_db"

    id  = Column(Integer , primary_key=True , index=True)
    title = Column(String)
    content = Column(String)
    owner_id = Column(Integer)

class UserDB(Base):

    __tablename__ = "user_db"

    id = Column(Integer , primary_key=True , index=True)
    username = Column(String)
    hashed_password = Column(String)
