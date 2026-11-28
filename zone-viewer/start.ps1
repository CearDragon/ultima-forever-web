$ErrorActionPreference = 'Stop'
$viewerDirectory = $PSScriptRoot
$nodeExecutable = (Get-Command node.exe).Source
$serverArgument = '"' + (Join-Path $viewerDirectory 'server.cjs') + '"'
Start-Process -FilePath $nodeExecutable -ArgumentList @($serverArgument, '--open') -WorkingDirectory $viewerDirectory -WindowStyle Hidden
