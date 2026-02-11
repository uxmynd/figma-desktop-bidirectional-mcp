@echo off
echo Starting WebSocket Broker on port 3055...
echo.
echo   1. Open Figma and load the plugin
echo   2. Click "Connect" in the plugin UI
echo   3. Copy the channel ID
echo   4. Use it with your AI tool or HTTP bridge
echo.
echo Press Ctrl+C to stop.
echo ============================================
echo.
node "%~dp0dist\server\broker.js"
pause
