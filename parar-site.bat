@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Help Aldeia - Parar Plataforma

echo ============================================================
echo   HELP ALDEIA - ENCERRANDO SERVICOS
echo ============================================================
echo.

where docker >nul 2>&1
if not errorlevel 1 (
    docker compose down
    docker rm -f help-aldeia-site >nul 2>&1
    echo.
    echo [OK] Servicos encerrados. Os dados do PostgreSQL e uploads foram preservados.
) else (
    echo [INFO] Docker nao encontrado.
)

echo.
pause
