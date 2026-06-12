param(
  [Parameter(Mandatory = $true)]
  [string]$Key,

  [Parameter(Mandatory = $true)]
  [string]$Value
)

$envPath = Join-Path (Join-Path $PSScriptRoot "..") ".env"
$lines = Get-Content $envPath
$pattern = "^\s*$([regex]::Escape($Key))\s*="
$index = 0..($lines.Length - 1) | Where-Object { $lines[$_] -match $pattern } | Select-Object -First 1

if ($null -ne $index) {
  $lines[$index] = "$Key=`"$Value`""
} else {
  $lines += "$Key=`"$Value`""
}

$lines | Set-Content $envPath -Encoding UTF8
Write-Host "Set $Key in .env"