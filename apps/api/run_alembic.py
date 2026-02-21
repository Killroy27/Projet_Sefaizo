import subprocess
import sys
import os

# Ensure we are in the right directory
os.chdir(os.path.dirname(os.path.abspath(__file__)))

cmd = [sys.executable, '-m', 'alembic', 'revision', '--autogenerate', '-m', 'Debug']

try:
    print(f"Running command: {cmd}")
    res = subprocess.run(cmd, capture_output=True)
    
    stdout = res.stdout.decode('cp1252', errors='replace')
    stderr = res.stderr.decode('cp1252', errors='replace')
    
    with open('error.log', 'w', encoding='utf-8') as f:
        f.write("STDOUT:\n")
        f.write(stdout)
        f.write("\nSTDERR:\n")
        f.write(stderr)
        
    print("Done. Check error.log")
    
except Exception as e:
    with open('error.log', 'w', encoding='utf-8') as f:
        f.write(f"Script Error: {e}")
