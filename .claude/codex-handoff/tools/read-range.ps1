# Prints a range of lines of a repository file, UTF-8, with line numbers (SPECIFICATION section 8).
# The path is relative to the repository root, whatever the current folder is.
# Usage:
#   powershell -NoProfile -File D:\2026\recruitment-talent-saas\.claude\codex-handoff\tools\read-range.ps1 -Path apps/api/src/app.ts -Start 1 -Count 120
#   ... -Path contracts/04-recruitment.md -Pattern '^\| (AP-0|T7-)'     (prints only matching lines)
# ASCII only: Windows PowerShell 5.1 reads scripts without a BOM as ANSI.
param(
  [Parameter(Mandatory = $true)][string]$Path,
  [int]$Start = 1,
  [int]$Count = 120,
  [string]$Pattern
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$full = Join-Path $root ($Path -replace '/', '\')
if (-not (Test-Path -LiteralPath $full)) { "not found: $Path (resolved to $full)"; exit 1 }
$lines = @(Get-Content -LiteralPath $full -Encoding UTF8)
if ($Pattern) {
  "$Path : lines matching $Pattern (of $($lines.Count))"
  for ($i = 0; $i -lt $lines.Count; $i++) { if ($lines[$i] -match $Pattern) { '{0,5}: {1}' -f ($i + 1), $lines[$i] } }
  exit 0
}
$end = [Math]::Min($Start + $Count - 1, $lines.Count)
"$Path : lines $Start-$end of $($lines.Count)"
for ($i = $Start; $i -le $end; $i++) { '{0,5}: {1}' -f $i, $lines[$i - 1] }
