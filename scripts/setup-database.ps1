$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $root

Write-Host "Pushing Prisma schema..."
npm run db:push

Write-Host "Seeding default pricing and app settings..."
npm run db:seed

Write-Host "Database ready."