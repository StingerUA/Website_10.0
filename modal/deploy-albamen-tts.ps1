$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host " ALBAMEN — CHATTERBOX TTS DEPLOYMENT" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Get-Command modal -ErrorAction SilentlyContinue)) {
    Write-Host "Modal CLI not found. Installing it..." -ForegroundColor Yellow
    python -m pip install --upgrade modal
}

if (-not (Get-Command modal -ErrorAction SilentlyContinue)) {
    throw "Modal CLI could not be installed or found."
}

$pythonFile = Join-Path $PSScriptRoot "albamen_chatterbox_tts.py"
if (-not (Test-Path $pythonFile)) {
    throw "Deployment file not found: $pythonFile"
}

# Keep the private route token outside Downloads/package folders. Reusing it
# prevents every subsequent deployment from invalidating the Cloudflare URL.
$tokenDirectory = Join-Path $env:LOCALAPPDATA "Albamen"
$tokenFile = Join-Path $tokenDirectory "albamen_tts_route_token"

if (Test-Path $tokenFile) {
    $token = (Get-Content -LiteralPath $tokenFile -Raw).Trim()
    if ($token -notmatch '^[a-f0-9]{64}
try {
    Write-Host "Deploying a separate Modal app on Tesla T4..." -ForegroundColor Cyan
    Write-Host "The existing Albamen GGUF model app will not be changed." -ForegroundColor DarkGray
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
        Write-Host "Deployment finished, but the endpoint URL was not detected." -ForegroundColor Yellow
        Write-Host "Open Modal Dashboard > Apps > albamen-chatterbox-tts and copy its web endpoint." -ForegroundColor Yellow
        Write-Host "Append this path to that URL: /api/tts/$token"
        Write-Host "The stable token is saved locally at: $tokenFile" -ForegroundColor DarkGray
    } else {
        $baseUrl = $urlMatches[$urlMatches.Count - 1].Value.TrimEnd("/")
        $privateUrl = "$baseUrl/api/tts/$token"

        Write-Host ""
        Write-Host "============================================" -ForegroundColor Green
        Write-Host " DEPLOYMENT COMPLETED" -ForegroundColor Green
        Write-Host "============================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "Private TTS endpoint (keep it secret):" -ForegroundColor Yellow
        Write-Host $privateUrl -ForegroundColor White
        Write-Host "Stable token file: $tokenFile" -ForegroundColor DarkGray
        Write-Host ""
        Write-Host "Copy the full URL and send it in this chat." -ForegroundColor Cyan
    }
}
finally {
    Remove-Item Env:\ALBAMEN_TTS_ROUTE_TOKEN -ErrorAction SilentlyContinue
    $token = $null
    $randomBytes = $null
}
) {
        throw "The saved TTS route token is invalid: $tokenFile. Do not delete it until the Cloudflare URL has been updated."
    }
    Write-Host "Reusing the existing private TTS route token from LocalAppData." -ForegroundColor DarkGray
} else {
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
    Write-Host "Created a new private TTS route token in LocalAppData." -ForegroundColor DarkGray
}

$env:ALBAMEN_TTS_ROUTE_TOKEN = $token

try {
    Write-Host "Deploying a separate Modal app on Tesla T4..." -ForegroundColor Cyan
    Write-Host "The existing Albamen GGUF model app will not be changed." -ForegroundColor DarkGray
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
        Write-Host "Deployment finished, but the endpoint URL was not detected." -ForegroundColor Yellow
        Write-Host "Open Modal Dashboard > Apps > albamen-chatterbox-tts and copy its web endpoint." -ForegroundColor Yellow
        Write-Host "Append this path to that URL: /api/tts/$token"
    } else {
        $baseUrl = $urlMatches[$urlMatches.Count - 1].Value.TrimEnd("/")
        $privateUrl = "$baseUrl/api/tts/$token"

        Write-Host ""
        Write-Host "============================================" -ForegroundColor Green
        Write-Host " DEPLOYMENT COMPLETED" -ForegroundColor Green
        Write-Host "============================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "Private TTS endpoint (keep it secret):" -ForegroundColor Yellow
        Write-Host $privateUrl -ForegroundColor White
        Write-Host ""
        Write-Host "Copy the full URL and send it in this chat." -ForegroundColor Cyan
    }
}
finally {
    Remove-Item Env:\ALBAMEN_TTS_ROUTE_TOKEN -ErrorAction SilentlyContinue
    $token = $null
    $randomBytes = $null
}
