# Helper: adiciona origin (com token) e faz push inicial.
# Requer .env.local contendo GITHUB_TOKEN.
# Uso: powershell -ExecutionPolicy Bypass -File ./scripts/git-push.ps1

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

# Carrega GITHUB_TOKEN de .env.local
$envFile = Join-Path $root ".env.local"
if (-not (Test-Path $envFile)) {
    Write-Error ".env.local não encontrado em $root"
    exit 1
}

$token = $null
foreach ($line in Get-Content $envFile) {
    if ($line -match "^\s*GITHUB_TOKEN\s*=\s*(.+?)\s*$") {
        $token = $matches[1]
    }
}

if (-not $token) {
    Write-Error "GITHUB_TOKEN não encontrado em .env.local"
    exit 1
}

$owner = "bigugiro"
$repo  = "bigu"
$remoteUrl = "https://${owner}:${token}@github.com/${owner}/${repo}.git"

# Configura o remote (substitui se já existir)
if ((git remote) -contains "origin") {
    git remote set-url origin $remoteUrl
} else {
    git remote add origin $remoteUrl
}

Write-Host "→ Empurrando branch main para ${owner}/${repo}..."
git push -u origin main

# Reescreve o remote sem o token, por segurança
git remote set-url origin "https://github.com/${owner}/${repo}.git"
Write-Host "✓ Push concluído. Remote sem token: $(git remote get-url origin)"
Write-Host ""
Write-Host "Próximos: configure as credenciais persistentes do GitHub (Credential Manager)"
Write-Host "ou use 'gh auth login' para autenticar em pushes futuros."
