$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot

if (-not $env:JAVA_HOME) {
    $jdkRegistryPath = "HKLM:\SOFTWARE\JavaSoft\JDK"
    $jdkVersion = (Get-ItemProperty -Path $jdkRegistryPath -ErrorAction SilentlyContinue).CurrentVersion
    if ($jdkVersion) {
        $env:JAVA_HOME = (Get-ItemProperty -Path (Join-Path $jdkRegistryPath $jdkVersion) -ErrorAction SilentlyContinue).JavaHome
    }

    if (-not $env:JAVA_HOME) {
        $jdkRoot = Join-Path $env:ProgramFiles "Java"
        $jdk = Get-ChildItem -LiteralPath $jdkRoot -Directory -ErrorAction SilentlyContinue |
            Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName "bin\javac.exe") } |
            Sort-Object Name -Descending |
            Select-Object -First 1
        if ($jdk) {
            $env:JAVA_HOME = $jdk.FullName
        }
    }

    if (-not $env:JAVA_HOME) {
        throw "Could not determine JAVA_HOME. Install JDK 25 and set JAVA_HOME."
    }
}

if (-not (Test-Path -LiteralPath (Join-Path $env:JAVA_HOME "bin\javac.exe"))) {
    throw "JAVA_HOME does not point to a JDK: $env:JAVA_HOME"
}

Set-Location $projectRoot
& (Join-Path $projectRoot "mvnw.cmd") spring-boot:run
exit $LASTEXITCODE
