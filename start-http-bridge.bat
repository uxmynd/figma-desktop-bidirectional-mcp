@echo off
echo Starting HTTP Bridge on port 3056...
echo.
echo   1. Open Figma and load the plugin
echo   2. Click "Connect" in the plugin UI
echo   3. Copy the channel ID
echo   4. Use it with Claude or any AI tool
echo.
echo HTTP Endpoints (after server start):
echo   POST http://localhost:3056/join-channel
echo   POST http://localhost:3056/command
echo   GET  http://localhost:3056/status
echo.
echo ============================================
echo.

:: Start Websocket Broker in background
start /B node "%~dp0dist\server\broker.js"

:: Wait 2 seconds for broker to initialize
timeout /t 2 /nobreak >nul

:: Start HTTP Bridge (foreground)
node "%~dp0dist\server\http-bridge.js"

pause