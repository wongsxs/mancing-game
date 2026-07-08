#!/bin/bash

echo "🚀 MANCING Game - Vercel Deployment Setup"
echo "==========================================="
echo ""

# Check if Git installed
if ! command -v git &> /dev/null; then
    echo "❌ Git is not installed. Please install Git first."
    exit 1
fi

# Check if Vercel CLI installed
if ! command -v vercel &> /dev/null; then
    echo "⚠️  Vercel CLI not found. Installing..."
    npm install -g vercel
fi

echo "✅ Prerequisites verified"
echo ""

# Initialize Git if not already
if [ ! -d ".git" ]; then
    echo "📦 Initializing Git repository..."
    git init
    git add .
    git commit -m "Initial commit - MANCING Game Frontend"
else
    echo "✅ Git repository already initialized"
fi

echo ""
echo "📝 Next steps:"
echo "1. Create GitHub repository at https://github.com/new"
echo "2. Run: git remote add origin https://github.com/YOUR_USERNAME/mancing-game.git"
echo "3. Run: git push -u origin main"
echo "4. Run: vercel"
echo ""
echo "🌐 Or deploy directly:"
echo "   vercel --env APPS_SCRIPT_URL=YOUR_URL"
echo ""
