param([string]$CeruneRepo)
$ErrorActionPreference = 'Stop'
$script = Join-Path $PSScriptRoot 'deck.mjs'
if ($CeruneRepo) {
    & node $script build $CeruneRepo
} else {
    & node $script build
}
if ($LASTEXITCODE -ne 0) { throw 'Deck build failed.' }

