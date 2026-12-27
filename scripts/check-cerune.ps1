param([string]$CeruneRepo)
$ErrorActionPreference = 'Stop'
$script = Join-Path $PSScriptRoot 'deck.mjs'
if ($CeruneRepo) {
    & node $script check $CeruneRepo
} else {
    & node $script check
}
if ($LASTEXITCODE -ne 0) { throw 'Deck check failed.' }

