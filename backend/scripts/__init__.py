import sys
from pathlib import Path

# app 폴더가 src 안에 있다.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
