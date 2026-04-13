@echo off
cd /d %~dp0
if not exist backend\.env (
  echo Crie o arquivo backend\.env com base no backend\.env.example antes de instalar.
  pause
  exit /b
)
cd backend
call npm install
call npx prisma migrate dev --name v5_2_operacao_caixa
call npx prisma generate
call npm run seed
cd ..\frontend
call npm install
echo Instalacao concluida.
pause
