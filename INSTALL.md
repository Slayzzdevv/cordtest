# Instructions d'installation

## Problème PowerShell

Si vous rencontrez l'erreur "running scripts is disabled on this system", suivez ces étapes:

### Solution 1: Commande rapide (recommandé)

Ouvrez PowerShell en tant qu'administrateur et exécutez:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Puis confirmez avec `Y`.

### Solution 2: Utiliser le script fourni

1. Clic droit sur PowerShell → "Exécuter en tant qu'administrateur"
2. Naviguez vers le dossier du projet:
   ```powershell
   cd C:\Users\Slayzz\Downloads\slayzzcord
   ```
3. Exécutez le script:
   ```powershell
   .\fix-powershell.ps1
   ```

### Solution 3: Utiliser CMD à la place

Si PowerShell pose problème, utilisez l'invite de commande (CMD) à la place:

```cmd
npm install
npm start
```

## Installation normale

Une fois le problème résolu:

```bash
npm install
npm start
```

L'application sera accessible sur http://localhost:3000

