# Progression

Application Flask personnelle de suivi du poids et du tour de ventre.

## Lancer localement

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

Ouvrez `http://127.0.0.1:5000`. Les données sont conservées dans `progression.db`.

## Avant publication

Définissez `SECRET_KEY` avec une longue valeur aléatoire et `HTTPS_ONLY=1`. Pour changer le mot de passe, fournissez `APP_PASSWORD_HASH` sous la forme `sel_hex$pbkdf2_sha256_hex` (260000 itérations). Ne versionnez pas la base SQLite contenant les données personnelles.
