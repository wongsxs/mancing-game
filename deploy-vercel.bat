@echo off
echo.
echo 🚀 MANCING Game - Vercel Deployment Setup
echo ===========================================
echo.

REM Check if Git installed
where git >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Git is not installed. Please install Git first.
    pause
    exit /b 1
)

REM Check if Vercel CLI installed
where vercel >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ⚠️  Vercel CLI not found. Installing...
    echo.
    call npm install -g vercel
)

echo ✅ Prerequisites verified
echo.

REM Initialize Git if not already
if not exist ".git" (
    echo 📦 Initializing Git repository...
    call git init
    call git add .
    call git commit -m "Initial commit - MANCING Game Frontend"
) else (
    echo ✅ Git repository already initialized
)

echo.
echo 📝 Next steps:
echo 1. Create GitHub repository at https://github.com/new
echo 2. Run: git remote add origin https://github.com/YOUR_USERNAME/mancing-game.git
echo 3. Run: git push -u origin main
echo 4. Run: vercel
echo.
echo 🌐 Or deploy directly:
echo    vercel --env APPS_SCRIPT_URL=YOUR_URL
echo.
echo.
echo.
pause
