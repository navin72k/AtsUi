# Deployment diagnostic for the AtsUI site. Run in an elevated PowerShell on
# the IIS machine and share the output. Read-only: it changes nothing.

Import-Module WebAdministration -ErrorAction SilentlyContinue

Write-Host "`n=== Sites and bindings ===" -ForegroundColor Cyan
Get-Website | Select-Object Name, State, PhysicalPath,
    @{n = 'Bindings'; e = { ($_.bindings.Collection | ForEach-Object { $_.protocol + '://' + $_.bindingInformation }) -join '  ' } } |
    Format-List

Write-Host "=== Applications and virtual directories ===" -ForegroundColor Cyan
Write-Host "The API's URL path is its ALIAS (path column), not its folder name." -ForegroundColor Yellow
Get-WebApplication | Select-Object @{n = 'Site'; e = { $_.GetParentElement().Attributes['name'].Value } }, path, physicalPath | Format-Table -AutoSize
Get-WebVirtualDirectory | Select-Object path, physicalPath | Format-Table -AutoSize

Write-Host "=== URL Rewrite / ARR modules ===" -ForegroundColor Cyan
$modules = Get-WebGlobalModule | Where-Object Name -match 'Rewrite|ApplicationRequestRouting'
if ($modules) { $modules | Select-Object Name, Image | Format-Table -AutoSize }
else { Write-Host "NONE INSTALLED - the <rewrite> section will 500.19 and no proxying is possible" -ForegroundColor Red }

Write-Host "=== ARR proxy enabled? (must be True to forward API calls) ===" -ForegroundColor Cyan
try {
    $proxy = Get-WebConfiguration -Filter 'system.webServer/proxy' -PSPath 'MACHINE/WEBROOT/APPHOST'
    if ($null -eq $proxy) { Write-Host "section missing - ARR not installed" -ForegroundColor Red }
    else { Write-Host ("enabled = {0}" -f $proxy.enabled) -ForegroundColor $(if ($proxy.enabled) { 'Green' } else { 'Red' }) }
} catch { Write-Host "could not read system.webServer/proxy: $($_.Exception.Message)" -ForegroundColor Red }

Write-Host "`n=== Deployed files ===" -ForegroundColor Cyan
$root = (Get-Website -Name 'AtsUI').physicalPath
Write-Host "AtsUI physical path: $root"
if (Test-Path $root) {
    Get-ChildItem $root | Select-Object Name, Length, LastWriteTime | Format-Table -AutoSize
    foreach ($f in 'index.html', 'ServierConfig.json', 'web.config') {
        $exists = Test-Path (Join-Path $root $f)
        Write-Host ("  {0,-20} {1}" -f $f, $(if ($exists) { 'present' } else { 'MISSING' })) -ForegroundColor $(if ($exists) { 'Green' } else { 'Red' })
    }
} else { Write-Host "path does not exist" -ForegroundColor Red }

Write-Host "`n=== Deployed web.config: does it contain the proxy rule? ===" -ForegroundColor Cyan
$cfg = Join-Path $root 'web.config'
if (Test-Path $cfg) {
    $xml = [xml](Get-Content $cfg -Raw)
    $rules = $xml.configuration.'system.webServer'.rewrite.rules.rule
    if ($rules) { $rules | ForEach-Object { Write-Host ("  rule: {0}  ->  {1}" -f $_.name, $_.action.url) } }
    else { Write-Host "  NO <rewrite> RULES - this is the no-rewrite stopgap or an old build" -ForegroundColor Red }
} else { Write-Host "  web.config MISSING - rebuild and redeploy" -ForegroundColor Red }

Write-Host "`n=== api.baseURL (must be empty to stay same-origin) ===" -ForegroundColor Cyan
$json = Join-Path $root 'ServierConfig.json'
if (Test-Path $json) {
    $c = Get-Content $json -Raw | ConvertFrom-Json
    Write-Host ("  baseURL     = '{0}'" -f $c.api.baseURL)
    Write-Host ("  proxyTarget = '{0}'  (dev only)" -f $c.server.proxyTarget)
} else { Write-Host "  ServierConfig.json MISSING" -ForegroundColor Red }
