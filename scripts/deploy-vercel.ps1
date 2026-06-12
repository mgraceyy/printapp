param(
  [string]$ApiUrl = "",
  [string]$DashboardToken = ""
)

$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..")
$webDir = Join-Path $root "apps/web"

if (-not $ApiUrl) {
  $envFile = Join-Path $root ".env"
  $apiLine = Get-Content $envFile | Where-Object { $_ -match '^\s*NEXT_PUBLIC_API_URL\s*=' } | Select-Object -First 1
  if ($apiLine -match '=\s*"?([^"]+)"?') {
    $ApiUrl = $matches[1]
  }
}

if (-not $DashboardToken) {
  $envFile = Join-Path $root ".env"
  $tokenLine = Get-Content $envFile | Where-Object { $_ -match '^\s*NEXT_PUBLIC_DASHBOARD_ACCESS_TOKEN\s*=' } | Select-Object -First 1
  if ($tokenLine -match '=\s*"?([^"]+)"?') {
    $DashboardToken = $matches[1]
  }
}

if (-not $ApiUrl) {
  throw "NEXT_PUBLIC_API_URL is missing. Set API_URL in .env first."
}

Set-Location $webDir
Write-Host "Deploying PrintApp web to Vercel from $webDir"

vercel link --yes
vercel env rm NEXT_PUBLIC_API_URL production --yes 2>$null
vercel env rm NEXT_PUBLIC_DASHBOARD_ACCESS_TOKEN production --yes 2>$null
vercel env add NEXT_PUBLIC_API_URL production --value $ApiUrl --yes
if ($DashboardToken) {
  vercel env add NEXT_PUBLIC_DASHBOARD_ACCESS_TOKEN production --value $DashboardToken --yes
}

vercel --prod --yes
Write-Host "Done. Copy the production URL and set CORS_ORIGIN in .env to match it."