@echo off
echo.
echo  ==============================================
echo   Ledokol DevKit Lite
echo   8 skills, no API calls, small model friendly
echo  ==============================================
echo.

:: Check Node.js
where /q node
if %errorlevel% neq 0 (
    echo  [X] Node.js not found.
    echo      Download from: https://nodejs.org
    echo.
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('where node') do set NODE_PATH=%%i
echo  [OK] Node.js: %NODE_PATH%

:: Install
echo.
echo  Installing dependencies...
cd /d "%~dp0"
call npm install --silent 2>nul
if %errorlevel% neq 0 (
    call npm install
    if %errorlevel% neq 0 (
        echo  [X] npm install failed
        pause
        exit /b 1
    )
)
echo  [OK] Dependencies installed

:: Show config
set "IDX_PATH=%~dp0index.js"
set "IDX_PATH=%IDX_PATH:\=\\%"
set "NODE_ESC=%NODE_PATH:\=\\%"

echo.
echo  ==============================================
echo   Last step - paste this into LM Studio:
echo   Program tab, Edit mcp.json
echo  ==============================================
echo.
echo  {
echo    "mcpServers": {
echo      "ledokol-devkit-lite": {
echo        "command": "%NODE_ESC%",
echo        "args": ["%IDX_PATH%"]
echo      }
echo    }
echo  }
echo.
echo  Then: Ctrl+S, Restart plugin
echo.
echo  System prompts:
echo    claude-mode.txt      - everyday use
echo    claude-code-mode.txt - programming
echo    Copy contents into LM Studio System Prompt field.
echo.
echo  Commands (lite):
echo    //lcoder  //lrev  //lsecu  //lplan
echo    //lmanager  //lsave  //lrecall  //lcompact
echo.
echo  No API server needed.
echo.
pause
