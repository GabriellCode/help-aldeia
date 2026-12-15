@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

title Help Aldeia - Iniciar Plataforma Completa
cd /d "%~dp0"

echo ============================================================
echo   HELP ALDEIA - PLATAFORMA FULL-STACK
echo   React.js + Java Spring Boot + PostgreSQL/PostGIS
echo ============================================================
echo.

where docker >nul 2>&1
if errorlevel 1 (
    echo [ERRO] Docker nao encontrado no PATH.
    echo Instale ou abra o Docker Desktop e tente novamente.
    echo.
    pause
    exit /b 1
)

docker info >nul 2>&1
if errorlevel 1 (
    echo [INFO] Docker Engine nao esta ativo. Abrindo o Docker Desktop...
    if exist "%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe" (
        start "" "%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe"
    ) else if exist "C:\Program Files\Docker\Docker\Docker Desktop.exe" (
        start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    ) else (
        echo [AVISO] Abra o Docker Desktop manualmente e pressione qualquer tecla quando iniciar.
        pause >nul
    )

    echo [INFO] Aguardando o Docker Engine ficar pronto...
    set /a tentativas=0
    :wait_docker
    set /a tentativas+=1
    docker info >nul 2>&1
    if not errorlevel 1 goto docker_ready
    if !tentativas! GEQ 60 (
        echo [ERRO] Tempo esgotado aguardando o Docker Desktop iniciar.
        pause
        exit /b 1
    )
    timeout /t 2 /nobreak >nul
    goto wait_docker
)

:docker_ready
echo [OK] Docker Engine conectado!
echo.

if not exist ".env" (
    if exist ".env.example" (
        echo [INFO] Criando .env a partir de .env.example...
        copy /y ".env.example" ".env" >nul
    )
)

REM Remove eventual container avulso antigo do site para evitar conflito de nome
docker rm -f help-aldeia-site >nul 2>&1

echo [INFO] Construindo e subindo PostgreSQL/PostGIS, Backend Spring Boot e Site React...
echo       ^(Na primeira execucao pode levar alguns minutos para compilar o backend Java.^)
echo.
docker compose up -d --build
if errorlevel 1 (
    echo.
    echo [ERRO] Falha ao subir os containers. Verifique as mensagens acima.
    pause
    exit /b 1
)

echo.
echo [INFO] Aguardando a API responder em http://localhost:8080/api/v1/health ...
set /a api_wait=0
:wait_api
set /a api_wait+=1
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:8080/api/v1/health' -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 goto api_ready
if !api_wait! GEQ 60 goto api_ready
timeout /t 2 /nobreak >nul
goto wait_api

:api_ready
echo [OK] Backend Spring Boot ativo!
echo [INFO] Aguardando o site responder em http://localhost:5173 ...
set /a web_wait=0
:wait_web
set /a web_wait+=1
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:5173' -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 goto web_ready
if !web_wait! GEQ 45 goto web_ready
timeout /t 2 /nobreak >nul
goto wait_web

:web_ready
echo.
echo ============================================================
echo   HELP ALDEIA NO AR!
echo ============================================================
echo   Site:          http://localhost:5173
echo   API Swagger:   http://localhost:8080/swagger-ui.html
echo   Equipe Help:   admin@helpaldeia.com.br / HelpAldeia@2026
echo ============================================================
echo.

start "" "http://localhost:5173"

echo Para parar todos os servicos depois, execute: parar-site.bat
echo.
pause
endlocal
