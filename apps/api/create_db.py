import sys
import io

# Force UTF-8 for stdout/stderr to avoid cp1252 issues on Windows
try:
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')
except AttributeError:
    # Python < 3.7
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
from sqlalchemy.engine import make_url
from app.core.config import settings

def create_database():
    # Parse URL directly from settings (which handles .env priority)
    url = make_url(settings.SYNC_DATABASE_URL)
    
    user = url.username
    password = url.password
    host = url.host
    port = url.port
    target_db = url.database
    
    try:
        # Force libpq encoding via env var
        import os
        os.environ["PGCLIENTENCODING"] = "latin1"
        
        print(f"Connecting to postgres on {host}:{port} as {user}...")
        con = psycopg2.connect(
            dbname='postgres', 
            user=user, 
            host=host, 
            password=password, 
            port=port
        )
        con.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        
        cur = con.cursor()
        
        # Check if exists
        cur.execute(f"SELECT 1 FROM pg_database WHERE datname = '{target_db}'")
        exists = cur.fetchone()
        
        if not exists:
            print(f"Creating database {target_db}...")
            cur.execute(f"CREATE DATABASE {target_db}")
            print("Database created successfully.")
        else:
            print(f"Database {target_db} already exists.")
            
        cur.close()
        con.close()
        
    except Exception as e:
        print(f"Error creating database: {repr(e)}")

if __name__ == "__main__":
    create_database()
