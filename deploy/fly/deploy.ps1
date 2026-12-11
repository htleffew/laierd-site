$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $RepoRoot

if (-not (Get-Command flyctl -ErrorAction SilentlyContinue)) {
    $flyBin = Join-Path $env:USERPROFILE ".fly\bin"
    if (Test-Path (Join-Path $flyBin "flyctl.exe")) {
        $env:PATH = "$flyBin;$env:PATH"
    }
}

$env:DOCKER_BUILDKIT = "0"

flyctl deploy `
    --config deploy/fly/fly.toml `
    --dockerfile deploy/fly/Dockerfile `
    --app laierd-site `
    --depot=false `
    --ha=false `
    --remote-only `
    --yes

if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}

$up = Invoke-WebRequest -UseBasicParsing -Uri "https://laierd-site.fly.dev/up"
$ds = Invoke-WebRequest -UseBasicParsing -Uri "https://laierd-site.fly.dev/dead-signal/"
Write-Output ("/up -> HTTP {0}; /dead-signal/ -> HTTP {1}" -f $up.StatusCode, $ds.StatusCode)
