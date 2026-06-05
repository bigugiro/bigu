# Helper: adiciona origin (com token) e faz push inicial.
# Requer .env.local contendo GITHUB_TOKEN.
# Uso: powershell -ExecutionPolicy Bypass -File ./scripts/git-push.ps1

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

$envFile = Join-Path $root ".env.local"
if (-not (Test-Path $envFile)) {
    Write-Error ".env.local nao encontrado em $root"
    exit 1
}

$token = $null
foreach ($line in Get-Content $envFile) {
    if ($line -match "^\s*GITHUB_TOKEN\s*=\s*(.+?)\s*$") {
        $token = $matches[1]
    }
}

if (-not $token) {
    Write-Error "GITHUB_TOKEN nao encontrado em .env.local"
    exit 1
}

$owner = "bigugiro"
$repo  = "bigu"
$remoteUrl = "https://${owner}:${token}@github.com/${owner}/${repo}.git"

if ((git remote) -contains "origin") {
    git remote set-url origin $remoteUrl
} else {
    git remote add origin $remoteUrl
}

Write-Host "Empurrando branch main para ${owner}/${repo}..."
git push -u origin main
$exit = $LASTEXITCODE

# Reescreve o remote sem o token, mesmo se o push falhar
git remote set-url origin "https://github.com/${owner}/${repo}.git"

if ($exit -ne 0) {
    Write-Error "Push falhou (exit $exit). Remote limpo."
    exit $exit
}

Write-Host "OK. Remote sem token: $(git remote get-url origin)"
