@echo off
cd /d %~dp0
start "RestaurantePro Backend" cmd /k "cd /d %~dp0backend && npm run dev"
start "RestaurantePro Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 6 >nul
start http://localhost:3000/login
