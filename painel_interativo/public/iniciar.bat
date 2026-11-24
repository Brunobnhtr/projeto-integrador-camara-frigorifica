@echo off
title Gemeo Digital 3D - Servidor Local
echo ============================================================
echo   Iniciando o Gemeo Digital 3D (Cabine Climatizada SENAI)
echo ============================================================
echo.

cd /d "%~dp0"

where python >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo [OK] Python detectado. Abrindo no navegador...
    start http://localhost:8000
    python -m http.server 8000
    goto fim
)

where py >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo [OK] Python (py) detectado. Abrindo no navegador...
    start http://localhost:8000
    py -m http.server 8000
    goto fim
)

where npx >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo [OK] Node.js detectado. Abrindo com npx serve...
    start http://localhost:3000
    npx serve -l 3000
    goto fim
)

echo [INFO] Utilizando servidor nativo do Windows (PowerShell)...
start http://localhost:8000
powershell -NoProfile -ExecutionPolicy Bypass -Command "$listener = New-Object System.Net.HttpListener; $listener.Prefixes.Add('http://localhost:8000/'); $listener.Start(); Write-Host 'Servidor ativo em http://localhost:8000/ (Pressione Ctrl+C para encerrar)'; while($listener.IsListening){ $context = $listener.GetContext(); $req = $context.Request; $res = $context.Response; $path = '.' + [System.Uri]::UnescapeDataString($req.Url.AbsolutePath); if($path -eq './'){$path = './index.html'}; if([System.IO.File]::Exists($path)){ $bytes = [System.IO.File]::ReadAllBytes($path); $ext = [System.IO.Path]::GetExtension($path).ToLower(); $types = @{'.html'='text/html; charset=utf-8';'.js'='application/javascript; charset=utf-8';'.css'='text/css';'.svg'='image/svg+xml';'.json'='application/json';'.mp3'='audio/mpeg';'.glb'='model/gltf-binary'}; $res.ContentType = if($types.ContainsKey($ext)){$types[$ext]}else{'application/octet-stream'}; $res.ContentLength64 = $bytes.Length; $res.OutputStream.Write($bytes, 0, $bytes.Length) } else { $res.StatusCode = 404 }; $res.OutputStream.Close() }"

:fim
pause
