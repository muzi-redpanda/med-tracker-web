@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Starting medicine tracker...
start "" python serve.py
timeout /t 2 /nobreak >nul
start "" http://127.0.0.1:8080
