# JeevanBandh AI Deployment Commands

These commands publish the existing JeevanBandh AI web/PWA build without changing the healthcare workflows.

## 1. Local validation

```powershell
npm install
npm run build
```

The web bundle is created in `dist/`.

## 2. Initialize Git and push to GitHub

```powershell
git init
git add .
git commit -m "Prepare JeevanBandh AI for Firebase PWA deployment"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/jeevanbandh-ai.git
git push -u origin main
```

## 3. Firebase project setup

```powershell
npm install -g firebase-tools
firebase login
firebase use jeevanband-ai
firebase deploy --only hosting,firestore:rules,firestore:indexes
```

Live URL:

```text
https://jeevanband-ai.web.app
```

GitHub Pages URL after pushing to `sohan-gowda/JeevanBandh-AI`:

```text
https://sohan-gowda.github.io/JeevanBandh-AI/
```

## 4. GitHub Actions Firebase secret

Create a Firebase service account JSON:

```powershell
firebase login
firebase projects:list
```

Then in Firebase Console:

Project settings -> Service accounts -> Generate new private key.

In GitHub:

Repository -> Settings -> Secrets and variables -> Actions -> New repository secret.

Secret name:

```text
FIREBASE_SERVICE_ACCOUNT_JEEVANBAND_AI
```

Secret value:

Paste the full service account JSON.

After this, every push to `main` builds the PWA and deploys Firebase Hosting automatically.

## 5. Production check

Open these URLs after deployment:

```text
https://jeevanband-ai.web.app/
https://jeevanband-ai.web.app/doctor/
https://jeevanband-ai.web.app/patient/
```

Check:

- Chrome shows an install option after the first page load.
- Doctor and patient portals read the same Firebase-backed patient state.
- Alerts and chatbot panels load.
- The URL opens on mobile and through WhatsApp.
