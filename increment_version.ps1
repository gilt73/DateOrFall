# Bumps the patch version in index.html and stamps it on every local asset (?v=X.Y.Z).
# GitHub Pages ignores header files, so the version in the URL is what refreshes cached images.
$file = Join-Path $PSScriptRoot 'index.html'
$utf8 = New-Object System.Text.UTF8Encoding($false)   # keep Hebrew intact, no BOM
$content = [System.IO.File]::ReadAllText($file, $utf8)

if ($content -notmatch '<span id="app-version">(\d+)\.(\d+)\.(\d+)</span>') {
    Write-Host 'Error: could not find the version tag in index.html' -ForegroundColor Red
    exit 1
}
$newVersion = '{0}.{1}.{2}' -f $matches[1], $matches[2], ([int]$matches[3] + 1)

$content = $content -replace '(<span id="app-version">)\d+\.\d+\.\d+(</span>)', "`${1}$newVersion`${2}"
$content = $content -replace '(<meta name="app-version" content=")\d+\.\d+\.\d+(")', "`${1}$newVersion`${2}"
$content = $content -replace '(\.(?:webp|png)\?v=)\d+\.\d+\.\d+', "`${1}$newVersion"

[System.IO.File]::WriteAllText($file, $content, $utf8)
$evening = Join-Path $PSScriptRoot 'evening.html'
$page = [System.IO.File]::ReadAllText($evening, $utf8)
$page = $page -replace '(<meta name="app-version" content=")\d+\.\d+\.\d+(")', "`${1}$newVersion`${2}"
$page = $page -replace '(\.(?:webp|png)\?v=)\d+\.\d+\.\d+', "`${1}$newVersion"
[System.IO.File]::WriteAllText($evening, $page, $utf8)

Write-Host "Version updated to $newVersion" -ForegroundColor Green
