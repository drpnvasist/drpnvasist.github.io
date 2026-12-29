# Monthly collector. Runs on your own PC, then pushes the new data to GitHub, which republishes the site.
# Run by hand:  powershell -ExecutionPolicy Bypass -File update-calls.ps1
# Scheduled by: setup-monthly-task.ps1

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$env:PYTHONDONTWRITEBYTECODE = "1"   # stops Python leaving changed files that block "git pull"
$log = Join-Path $PSScriptRoot "update-calls.log"
Start-Transcript -Path $log -Force | Out-Null

# git and python do not stop a script when they fail, so check every step
function Assert-Ok([string]$step) {
    if ($LASTEXITCODE -ne 0) { throw "$step failed. The site has NOT been updated." }
}

$code = 0
try {
    git pull --rebase --autostash;                       Assert-Ok "Getting the latest copy from GitHub"
    python -m pip install -q -r requirements.txt;        Assert-Ok "Installing Python packages"
    python scraper/scrape_cfps.py;                       Assert-Ok "Collecting calls"
    python scraper/build_homepages.py
    python scraper/build_topics.py

    git add site/data/cfps.js site/data/cfps.json scraper/springer_ids.json site/data/homepages.js scraper/homepages.json site/data/topics.js scraper/topics.json
    Assert-Ok "Preparing the data files"
    git diff --staged --quiet
    if ($LASTEXITCODE -ne 0) {
        git commit -m ("Monthly update " + (Get-Date -Format "yyyy-MM-dd")); Assert-Ok "Saving the update"
    }
    # The collection takes a while, so pick up anything uploaded in the meantime. Push even when
    # nothing is new, so that an update left behind by an earlier failed run still goes out.
    git pull --rebase --autostash;                       Assert-Ok "Merging newer changes from GitHub"
    git push;                                            Assert-Ok "Pushing to GitHub"
    Write-Host "Pushed. GitHub will republish the site in a few minutes."
} catch {
    Write-Host "ERROR: $_" -ForegroundColor Red
    $code = 1
} finally {
    Stop-Transcript | Out-Null
}
exit $code
