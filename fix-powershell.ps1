# Script pour résoudre le problème d'exécution PowerShell
# Exécutez ce script en tant qu'administrateur

Write-Host "Configuration de la politique d'execution PowerShell..." -ForegroundColor Yellow

# Vérifier la politique actuelle
$currentPolicy = Get-ExecutionPolicy
Write-Host "Politique actuelle: $currentPolicy" -ForegroundColor Cyan

# Définir la politique pour l'utilisateur actuel
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser -Force

Write-Host "Politique mise a jour avec succes!" -ForegroundColor Green
Write-Host "Vous pouvez maintenant utiliser npm." -ForegroundColor Green

