$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host " ALBAMEN - CHATTERBOX TTS DEPLOYMENT" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Get-Command modal -ErrorAction SilentlyContinue)) {
    Write-Host "Modal CLI not found. Installing it..." -ForegroundColor Yellow
    python -m pip install --upgrade modal
}

if (-not (Get-Command modal -ErrorAction SilentlyContinue)) {
    throw "Modal CLI could not be installed or found."
}

# Support both layouts: script and Python file in one folder, or both in modal\.
$pythonCandidates = @(
    (Join-Path $PSScriptRoot "albamen_chatterbox_tts.py"),
    (Join-Path (Join-Path $PSScriptRoot "modal") "albamen_chatterbox_tts.py")
)
$pythonFile = $pythonCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $pythonFile) {
    throw "albamen_chatterbox_tts.py was not found beside this script or in the modal subfolder."
}

# Keep the private route token in the user's profile, not inside Downloads.
$tokenDirectory = Join-Path $env:LOCALAPPDATA "Albamen"
$tokenFile = Join-Path $tokenDirectory "albamen_tts_route_token"

if (Test-Path -LiteralPath $tokenFile) {
    $token = (Get-Content -LiteralPath $tokenFile -Raw).Trim()
    if ($token -notmatch '^[a-f0-9]{64}$') {
        throw "The saved TTS route token is invalid: $tokenFile"
    }
    Write-Host "Reusing the saved private TTS route token." -ForegroundColor DarkGray
}
else {
    $randomBytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($randomBytes)
        $token = [System.BitConverter]::ToString($randomBytes).Replace("-", "").ToLowerInvariant()
    }
    finally {
        $rng.Dispose()
    }

    [System.IO.Directory]::CreateDirectory($tokenDirectory) | Out-Null
    [System.IO.File]::WriteAllText(
        $tokenFile,
        $token,
        (New-Object System.Text.UTF8Encoding($false))
    )
    Write-Host "Created a new private TTS route token in your Windows profile." -ForegroundColor DarkGray
}

$env:ALBAMEN_TTS_ROUTE_TOKEN = $token

try {
    Write-Host "Deploying the separate Albamen Chatterbox app on Tesla T4..." -ForegroundColor Cyan
    Write-Host "The existing Albamen GGUF model service will not be changed." -ForegroundColor DarkGray
    Write-Host "Python file: $pythonFile" -ForegroundColor DarkGray
    Write-Host ""

    $deployOutput = & modal deploy $pythonFile 2>&1
    $exitCode = $LASTEXITCODE
    $deployOutput | ForEach-Object { Write-Host $_ }

    if ($exitCode -ne 0) {
        throw "Modal deployment failed with exit code $exitCode."
    }

    $joinedOutput = ($deployOutput | ForEach-Object { "$_" }) -join [Environment]::NewLine
    $urlMatches = [regex]::Matches($joinedOutput, 'https://[A-Za-z0-9.-]+\.modal\.run')
    if ($urlMatches.Count -eq 0) {
        $urlMatches = [regex]::Matches($joinedOutput, 'https://[A-Za-z0-9.-]+\.modal\.direct')
    }

    if ($urlMatches.Count -eq 0) {
        Write-Host ""
        Write-Host "Deployment completed, but the endpoint URL was not detected automatically." -ForegroundColor Yellow
        Write-Host "Open Modal Dashboard > Apps > albamen-chatterbox-tts and copy the web endpoint." -ForegroundColor Yellow
        Write-Host "Append this route to the endpoint: /api/tts/$token" -ForegroundColor Yellow
        Write-Host "Token saved at: $tokenFile" -ForegroundColor DarkGray
    }
    else {
        $baseUrl = $urlMatches[$urlMatches.Count - 1].Value.TrimEnd("/")
        $privateUrl = "$baseUrl/api/tts/$token"

        Write-Host ""
        Write-Host "============================================" -ForegroundColor Green
        Write-Host " DEPLOYMENT COMPLETED" -ForegroundColor Green
        Write-Host "============================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "Private TTS endpoint. Copy it into Cloudflare secret ALBAMEN_MODAL_TTS_URL:" -ForegroundColor Yellow
        Write-Host $privateUrl -ForegroundColor White
        Write-Host ""
        Write-Host "The token is saved locally at: $tokenFile" -ForegroundColor DarkGray
        Write-Host "Do not send the URL or token in chat or publish it." -ForegroundColor Yellow
    }
}
finally {
    Remove-Item Env:\ALBAMEN_TTS_ROUTE_TOKEN -ErrorAction SilentlyContinue
    $token = $null
    $randomBytes = $null
}
