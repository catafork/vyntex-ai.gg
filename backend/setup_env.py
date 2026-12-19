"""Cross-platform local setup helper for VYNTEX AI backend/.env.

Creates backend/.env (gitignored) without printing or committing secrets.

Usage:
    python backend/setup_env.py          # Interactive setup (hidden key input)
    python backend/setup_env.py --check  # Verify whether GEMINI_API_KEY is set
"""
import getpass
import os
import subprocess
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
ENV_PATH = BASE_DIR / ".env"
DEFAULT_MODEL = "gemini-3.5-flash-lite"


def read_env_values(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.is_file():
        return values
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        values[key.strip()] = val.strip().strip('"').strip("'")
    return values


def is_git_ignored(path: Path) -> bool | None:
    try:
        result = subprocess.run(
            ["git", "check-ignore", "-q", str(path)],
            cwd=BASE_DIR.parent,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
        if result.returncode == 0:
            return True
        if result.returncode == 1:
            return False
        return None
    except OSError:
        return None


def check_status() -> int:
    env_values = read_env_values(ENV_PATH)
    has_key = bool(
        (os.getenv("GEMINI_API_KEY") or "").strip()
        or env_values.get("GEMINI_API_KEY", "").strip()
    )
    model = (
        (os.getenv("GEMINI_MODEL") or "").strip()
        or env_values.get("GEMINI_MODEL", "").strip()
        or DEFAULT_MODEL
    )
    ignored = is_git_ignored(ENV_PATH)
    print(f"backend/.env exists: {ENV_PATH.is_file()}")
    print(f"GEMINI_API_KEY configured: {has_key}")
    print(f"GEMINI_MODEL: {model}")
    if ignored is not None:
        print(f"backend/.env ignored by Git: {ignored}")
    if not has_key:
        print("Next step: run `python backend/setup_env.py` to configure your local key.")
        return 1
    return 0


def main() -> int:
    if "--check" in sys.argv[1:]:
        return check_status()

    existing = read_env_values(ENV_PATH)
    current_key = existing.get("GEMINI_API_KEY", "").strip()
    current_model = existing.get("GEMINI_MODEL", "").strip() or DEFAULT_MODEL

    if current_key:
        answer = input(
            "backend/.env already contains a GEMINI_API_KEY. Replace it? [y/N]: "
        ).strip().lower()
        if answer not in ("y", "yes"):
            print("Keeping existing backend/.env unchanged.")
            return 0

    print("Enter your Google Gemini API key (input is hidden and stays local):")
    api_key = getpass.getpass("GEMINI_API_KEY: ").strip()
    if not api_key:
        print("No API key entered. Nothing was changed.", file=sys.stderr)
        return 1

    model_input = input(f"GEMINI_MODEL [{current_model}]: ").strip()
    model = model_input or current_model

    extra_lines: list[str] = []
    if ENV_PATH.is_file():
        for raw_line in ENV_PATH.read_text(encoding="utf-8").splitlines():
            stripped = raw_line.strip()
            if stripped.startswith("# Local backend secrets") or not stripped:
                continue
            if "=" in stripped:
                k = stripped.split("=", 1)[0].strip()
                if k in ("GEMINI_API_KEY", "GEMINI_MODEL"):
                    continue
            extra_lines.append(raw_line)

    lines = [
        "# Local backend secrets - NEVER commit this file to Git",
        f"GEMINI_API_KEY={api_key}",
        f"GEMINI_MODEL={model}",
        *extra_lines,
    ]
    ENV_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")

    # Restrict file permissions on POSIX systems (best-effort on Windows)
    try:
        os.chmod(ENV_PATH, 0o600)
    except OSError:
        pass

    ignored = is_git_ignored(ENV_PATH)
    print("Saved backend/.env successfully.")
    if ignored is True:
        print("Verified: backend/.env is ignored by Git.")
    elif ignored is False:
        print("WARNING: backend/.env is NOT ignored by Git! Check .gitignore before committing.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
