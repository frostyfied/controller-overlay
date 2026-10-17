[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

$projectRoot = $PSScriptRoot
$packagePath = Join-Path $projectRoot 'package.json'
$distPath = Join-Path $projectRoot 'dist'

if (-not (Test-Path -LiteralPath $packagePath)) {
    throw "package.json was not found in $projectRoot"
}
$package = Get-Content -LiteralPath $packagePath -Raw | ConvertFrom-Json
$version = $package.version
$productName = $package.build.productName

Push-Location $projectRoot
try {
    Write-Host 'Building the portable executable and NSIS installer...'
    & npm run dist
    if ($LASTEXITCODE -ne 0) {
        throw "electron-builder failed with exit code $LASTEXITCODE"
    }

    $artifacts = @(
        (Join-Path $distPath "$productName $version.exe"),
        (Join-Path $distPath "$productName Setup $version.exe")
    )
    foreach ($artifact in $artifacts) {
        if (-not (Test-Path -LiteralPath $artifact)) {
            throw "Expected build artifact was not created: $artifact"
        }
    }

    Write-Host 'Build complete:'
    $artifacts | ForEach-Object { Write-Host "  $_" }
}
finally {
    Pop-Location
}
