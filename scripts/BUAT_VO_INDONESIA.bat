@echo off
chcp 65001 >nul
echo ============================================================
echo  Generator Voice Over Neural Bahasa Indonesia - Villa Yuliana
echo ============================================================
echo.
python -m pip install --quiet edge-tts
python "%~dp0generate_vo_indonesia.py"
echo.
pause
