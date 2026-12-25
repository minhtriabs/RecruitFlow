# Runs one check of SPECIFICATION section 6 in apps/api and prints only its summary.
# The full output goes to a log file in %TEMP%; its path is printed so it can be read in parts.
# Usage (from any folder):
#   powershell -NoProfile -File D:\2026\recruitment-talent-saas\.claude\codex-handoff\tools\run-check.ps1 -Check test:api
#   powershell -NoProfile -File ...\run-check.ps1 -Check test:api -Slow
#   powershell -NoProfile -File ...\run-check.ps1 -Check cleanup
# ASCII only: Windows PowerShell 5.1 reads scripts without a BOM as ANSI.
param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('typecheck', 'test', 'test:api', 'db:test', 'db:test:plan', 'cleanup')]
  [string]$Check,
  [switch]$Slow
)

$api = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\apps\api')).Path
$name = 'rf-check-' + ($Check -replace ':', '-')
if ($Slow) { $name += '-slow' }
$log = Join-Path $env:TEMP ($name + '.log')

Push-Location $api
try {
  if ($Slow) { $env:RUN_SLOW_TESTS = '1' } else { Remove-Item Env:RUN_SLOW_TESTS -ErrorAction SilentlyContinue }
  if ($Check -eq 'cleanup') {
    & node --import tsx tests/support/check-disposable-databases.ts *>&1 | Out-File -FilePath $log -Encoding utf8
  } else {
    & pnpm $Check *>&1 | Out-File -FilePath $log -Encoding utf8
  }
  $code = $LASTEXITCODE
} finally {
  Remove-Item Env:RUN_SLOW_TESTS -ErrorAction SilentlyContinue
  Pop-Location
}

$label = "pnpm $Check"
if ($Check -eq 'cleanup') { $label = 'cleanup check (read only)' }
if ($Slow) { $label += ' (RUN_SLOW_TESTS=1)' }
"check: $label"
"working directory: $api"
"exit code: $code"
"full log: $log"
'--- summary ---'
if ($Check -eq 'cleanup') {
  Get-Content -LiteralPath $log -Encoding UTF8
} else {
  Select-String -LiteralPath $log -Pattern '\b(tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) [0-9.]+\s*$' |
    Select-Object -Last 8 | ForEach-Object { $_.Line }
  $failing = Select-String -LiteralPath $log -Pattern 'failing tests|error TS[0-9]+|ERR_PNPM|not ok' | Select-Object -First 15
  if ($failing) { '--- failures or errors ---'; $failing | ForEach-Object { $_.Line } }
}
