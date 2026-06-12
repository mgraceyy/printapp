param(
  [int]$ApiPort = 4000
)

$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..")

Write-Host "Starting PrintApp API on port $ApiPort..."
$apiJob = Start-Job -ScriptBlock {
  param($Root, $Port)
  Set-Location $Root
  $env:PORT = "$Port"
  npm run dev:api
} -ArgumentList $root, $ApiPort

Start-Sleep -Seconds 4

Write-Host "Opening HTTPS tunnel to localhost:$ApiPort ..."
$npxJob = Start-Job -ScriptBlock {
  param($Port)
  npx --yes localtunnel --port $Port
} -ArgumentList $ApiPort

Start-Sleep -Seconds 8

$tunnelOutput = Receive-Job $npxJob -Keep
$tunnelUrl = ($tunnelOutput | Select-String -Pattern "https://[a-z0-9-]+\.loca\.lt" | Select-Object -First 1).Matches.Value

Write-Host ""
if ($tunnelUrl) {
  Write-Host "Public API URL: $tunnelUrl"
  Write-Host "Messenger webhook: $tunnelUrl/webhooks/messenger"
  Write-Host ""
  Write-Host "Set these in .env:"
  Write-Host "  API_URL=$tunnelUrl"
  Write-Host "  NEXT_PUBLIC_API_URL=$tunnelUrl"
} else {
  Write-Host "Tunnel URL not detected yet. Check localtunnel output:"
  $tunnelOutput | ForEach-Object { Write-Host $_ }
}

Write-Host ""
Write-Host "API job id: $($apiJob.Id). Tunnel job id: $($npxJob.Id)."
Write-Host "Stop with: Stop-Job $($apiJob.Id),$($npxJob.Id); Remove-Job $($apiJob.Id),$($npxJob.Id)"