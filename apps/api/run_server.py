import uvicorn
import sys
import os

# Set PGCLIENTENCODING to latin1 to avoid UnicodeDecodeError on Windows/Fr
os.environ["PGCLIENTENCODING"] = "latin1"

# Ensure valid path import
sys.path.append(os.getcwd())

# Log file path
log_file = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'server_error_sync.log')
sys.stderr = open(log_file, 'w', encoding='utf-8', buffering=1)

if __name__ == "__main__":
    try:
        from app.main import app
        uvicorn.run("app.main:app", host="0.0.0.0", port=8013, reload=True)
    except Exception as e:
        sys.stderr.write(f"Startup Error: {e}\n")
