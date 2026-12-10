@echo off
cd /d "%~dp0"
echo Desligando o StudyFlow (os dados continuam salvos)...
docker compose down
pause
