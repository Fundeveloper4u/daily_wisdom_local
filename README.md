# Daily Wisdom — Android + PC local-first project

The `www` folder contains the app. Capacitor wraps those same local files in an Android application.
No web hosting, remote database, account, or cloud API is used.

## Requirements on Windows

1. Install Node.js 22 or newer (Node 22+ is suitable for Capacitor 8).
2. Install Android Studio and an Android SDK.
3. Android Studio supplies the supported JDK for its Gradle build.
4. Keep at least several GB free for Android SDK/build tools.

Official setup references:
- https://capacitorjs.com/docs/v8/getting-started/environment-setup
- https://capacitorjs.com/docs/v8/android

## Create the Android project

Open PowerShell in this project folder:

```powershell
node --version
npm --version
npm install
npx cap add android
npx cap sync android
npx cap open android
```

If `android` already exists, do not run `npx cap add android` again. Use:

```powershell
npm install
npx cap sync android
npx cap open android
```

In Android Studio:
1. Wait for Gradle sync to finish.
2. Connect your Android phone with USB debugging enabled, or create an emulator.
3. Select the device and press Run.
4. To create an installable debug APK, choose Build > Build Bundle(s) / APK(s) > Build APK(s).
5. Android Studio shows the APK location when the build completes. Usually it is `android/app/build/outputs/apk/debug/app-debug.apk`.

## Updating the app later

After changing files inside `www`:

```powershell
npx cap sync android
```

Then run again from Android Studio.

## PC version

The app can also run locally on a PC browser:

```powershell
npm run preview
```

Open `http://localhost:8000`.
If port 8000 is already in use, run `py -m http.server 8001 --directory www` and open `http://localhost:8001`.

## Local data and backups

- Each browser/app installation has its own IndexedDB database.
- Android and PC do not sync automatically.
- Use the Backup tab to export JSON on one device and import it on another.
- Do not clear app storage/browser data before exporting a backup.

## Current stage / limitations

The Android native project is generated in `android/`. Build a debug APK from PowerShell in the project folder:

```powershell
.\android\gradlew.bat -p .\android assembleDebug
```

The APK is written to `android\app\build\outputs\apk\debug\app-debug.apk`. On a fresh copy without the `android` folder, run `npm install` and `npx cap add android` first.

The browser-based PNG download is implemented. On Android, verify download behaviour on your device; a later native share/save integration can make saving to the Gallery and sharing to Instagram more seamless.
