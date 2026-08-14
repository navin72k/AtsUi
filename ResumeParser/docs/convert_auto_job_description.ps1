$ErrorActionPreference = "Stop"
$docsDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$htmlPath = Join-Path $docsDir "Auto_Job_Description_Implementation_Guide.html"
$docxPath = Join-Path $docsDir "Auto_Job_Description_Implementation_Guide.docx"
$pdfPath = Join-Path $docsDir "Auto_Job_Description_Implementation_Guide.pdf"

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
    $document = $word.Documents.Open($htmlPath, $false, $false)
    $document.SaveAs2($docxPath, 16)
    $document.ExportAsFixedFormat($pdfPath, 17)
    $document.Close($false)
}
finally {
    $word.Quit()
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
}

Write-Output $docxPath
Write-Output $pdfPath
