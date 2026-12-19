# VYNTEX Full Windows Bundle

This bundle contains the complete upgraded source, all assets, the fresh dist production build and standalone demo, plus the original node_modules and backend/.venv Windows dependency folders copied from your own uploaded project ZIP. They are included for convenience and not newly installed or independently verified on Windows. Python virtual environments are tied to their creation path and Python version; the existing working environment on your PC is preferred. Built frontend and backend source were validated separately as described in COMMAND-CENTER-SETUP.md.

IMPORTANT: no .git metadata, private SQLite database, private environment settings, or Git credentials are included. Keep your existing .git and backend/db.sqlite3 and private .env. Backup your database before copying anything. Stop servers before replacing source files. If your dependencies already work, you can skip overwriting node_modules and backend/.venv. If the copied environment doesn't work, rebuild it with py -3.14 -m venv .venv and install requirements, and reinstall Node dependencies with npm.cmd ci.

Copy the contents to C:\Users\Asus\Downloads\vyntex-ai-tan (not a nested parent folder). Follow COMMAND-CENTER-SETUP.md for startup and tests.
