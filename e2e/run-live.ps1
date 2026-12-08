# Roda o teste contra a API local com o navegador visível e devagar.
# Pede e-mail e senha aqui (a senha não aparece na tela nem fica salva).
param([int]$SlowMo = 700)

if (-not $env:E2E_EMAIL) { $env:E2E_EMAIL = Read-Host 'E-mail da conta de teste' }
if (-not $env:E2E_PASSWORD) {
    $secure = Read-Host 'Senha' -AsSecureString
    $env:E2E_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
}
$env:E2E_SLOWMO = "$SlowMo"
try {
    npx playwright test e2e/live --headed --workers=1
} finally {
    Remove-Item Env:E2E_PASSWORD, Env:E2E_SLOWMO -ErrorAction SilentlyContinue
}
