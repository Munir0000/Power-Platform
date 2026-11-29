# Fills the IDs from .auth/targets.json (gitignored) into a temporary copy of table-data-capture.js and runs it
# in the open playwright-cli session "grnm". Run from the grn-order-screen-manual folder.
$t = Get-Content .auth/targets.json -Raw | ConvertFrom-Json
$s = Get-Content tests/table-data-capture.js -Raw
$s = $s.Replace('__ENV__', $t.env).Replace('__SOLUTION__', $t.solution).Replace('__ORDERS__', $t.orders).Replace('__PRODUCTS__', $t.products).Replace('__LINES__', $t.lines)
New-Item -ItemType Directory -Force showcase-raw | Out-Null
Set-Content showcase-raw/_table-data-run.js $s
npx --no-install playwright cli -s=grnm run-code --filename=showcase-raw/_table-data-run.js
Remove-Item showcase-raw/_table-data-run.js
