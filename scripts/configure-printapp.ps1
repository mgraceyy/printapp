param(
  [string]$EnvFile = (Join-Path (Join-Path $PSScriptRoot "..") ".env")
)

$ErrorActionPreference = "Stop"

function Get-Or-Set-EnvLine {
  param(
    [string[]]$Lines,
    [string]$Key,
    [string]$Value
  )

  $pattern = "^\s*$([regex]::Escape($Key))\s*="
  $index = 0..($Lines.Length - 1) | Where-Object { $Lines[$_] -match $pattern } | Select-Object -First 1

  if ($null -ne $index) {
    $Lines[$index] = "$Key=`"$Value`""
  } else {
    $Lines += "$Key=`"$Value`""
  }

  return $Lines
}

function Read-EnvMap {
  param([string]$Path)

  $map = @{}
  if (-not (Test-Path $Path)) {
    return $map
  }

  Get-Content $Path | ForEach-Object {
    if ($_ -match '^\s*([^#=]+?)\s*=\s*"?([^"#]*)"?\s*$') {
      $map[$matches[1].Trim()] = $matches[2].Trim()
    }
  }

  return $map
}

$envPath = Resolve-Path $EnvFile -ErrorAction SilentlyContinue
if (-not $envPath) {
  $rootDir = Join-Path $PSScriptRoot ".."
  $envPath = Resolve-Path (Join-Path $rootDir ".env.example")
  Copy-Item $envPath (Join-Path $rootDir ".env")
  $envPath = Resolve-Path (Join-Path $rootDir ".env")
}

$current = Read-EnvMap $envPath
$dashboardToken = if ($current["DASHBOARD_ACCESS_TOKEN"]) {
  $current["DASHBOARD_ACCESS_TOKEN"]
} else {
  -join ((48..57) + (97..122) | Get-Random -Count 32 | ForEach-Object { [char]$_ })
}

$lines = Get-Content $envPath
$lines = Get-Or-Set-EnvLine $lines "DASHBOARD_ACCESS_TOKEN" $dashboardToken
$lines = Get-Or-Set-EnvLine $lines "NEXT_PUBLIC_DASHBOARD_ACCESS_TOKEN" $dashboardToken
$lines = Get-Or-Set-EnvLine $lines "META_VERIFY_TOKEN" ($(if ($current["META_VERIFY_TOKEN"]) { $current["META_VERIFY_TOKEN"] } else { "printapp-verify-token" }))
$lines = Get-Or-Set-EnvLine $lines "LOCAL_STORAGE_DIR" ($(if ($current["LOCAL_STORAGE_DIR"]) { $current["LOCAL_STORAGE_DIR"] } else { "apps/api/uploads" }))
$lines | Set-Content $envPath -Encoding utf8

Write-Host ""
Write-Host "PrintApp .env updated at $envPath"
Write-Host ""
Write-Host "Generated dashboard token (save this):"
Write-Host "  $dashboardToken"
Write-Host ""
Write-Host "Still required before production:"
Write-Host "  DATABASE_URL"
Write-Host "  API_URL (public HTTPS URL of the API)"
Write-Host "  CORS_ORIGIN (your Vercel web URL)"
Write-Host "  NEXT_PUBLIC_API_URL (same as API_URL)"
Write-Host "  META_APP_SECRET"
Write-Host "  META_PAGE_ACCESS_TOKEN"
Write-Host "  PRINTNODE_API_KEY"
Write-Host "  R2_* (optional; local storage works without R2)"
Write-Host ""