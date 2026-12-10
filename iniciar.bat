@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Iniciando o StudyFlow (banco de dados, API e app)...
echo.
docker info >nul 2>&1
if errorlevel 1 (
  echo Abrindo o Docker Desktop...
  docker desktop start >nul 2>&1
)
set /a tentativas=0
:docker
docker info >nul 2>&1
if not errorlevel 1 goto subir
set /a tentativas+=1
if %tentativas% GEQ 60 (
  echo.
  echo O Docker nao respondeu. Abra o Docker Desktop, espere ele ficar pronto e rode este arquivo de novo.
  pause
  exit /b 1
)
echo Aguardando o Docker ficar pronto...
timeout /t 3 /nobreak >nul
goto docker
:subir
echo Na primeira vez demora alguns minutos, porque as imagens sao montadas.
echo.
docker compose up --build -d
if errorlevel 1 (
  echo.
  echo Nao foi possivel iniciar. Veja a mensagem acima.
  pause
  exit /b 1
)
echo.
echo Aguardando a API ficar pronta...
:api
timeout /t 3 /nobreak >nul
curl -fs http://localhost:8081/actuator/health >nul 2>&1 || goto api
start "" http://localhost:8080
echo.
echo Pronto! O app abriu em http://localhost:8080
echo Conta de demonstracao: demo@studyflow.app / estudar123
echo Para desligar, rode parar.bat
echo.
pause
