@echo off
cd /d "C:\Users\danie\Desktop\PROYECTOS\PARTNER PROYECT\TORNEOS\Ruleta de premios\ruleta-premios"
start npm run dev
timeout /t 4
start http://localhost:5173
pause
