@echo off
chcp 65001 >nul
cd /d "%~dp0"
start "wreg local site" /min node local-server.mjs
timeout /t 1 /nobreak >nul
start "" http://127.0.0.1:4177/
echo 已启动 wreg 个人网站本地预览。
echo 如需停止，可关闭标题为 wreg local site 的窗口。
pause
