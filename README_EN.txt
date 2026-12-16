AlternativGO Android – V0.2.0
Developer: Gelybó Kristóf
Minimum and target Android version: Android 16 (API 36)

IMPORTANT
This is a separate native Android Studio project, not the Windows Tkinter application wrapped as an APK. The Android UI uses a WebView, while the included Java Android bridge handles network requests and GTFS processing. Windows Tkinter windows cannot run directly on Android.

FEATURES
- Requests the BKK FUTÁR API key at every app launch; the key is kept in memory only.
- Downloads/caches the BKK GTFS stop and route catalogue (departure times are not read from GTFS).
- Deák Ferenc tér as the default stop.
- FUTÁR live departures, with scheduled/baseline times and predictions distinguished.
- Full daily stop timetable from FUTÁR schedule-for-stop.
- Live vehicle data from vehicles-for-stop and full vehicle timetable from trip-details.
- Route, stop, vehicle and fleet-number search (vehicle/fleet search covers live vehicles currently reported at the selected station).
- Map with tappable vehicle markers. Internet is required for map tiles.
- Requested M1–M4 fallback train family labels when a live BKK vehicle record exists but has no vehicle ID.
- Hungarian/English UI; dark/light/automatic appearance with editable switching times.
- Automatic vehicle image matching by vehicle type plus .credit.txt photo credits.
- Settings and Info; the Info screen includes the requested “Android version: V0.1” line.

REQUIREMENTS
- Android Studio version that supports Android 16 SDK.
- Android SDK Platform 36 and Build Tools 36.0.0.
- JDK 17 or newer.
- Android Gradle Plugin 9.3.0 and Gradle 9.5.0.

BUILD THE APK
1. Install Android Studio, Android SDK Platform 36 / Build Tools 36.0.0, and JDK 17 or newer.
2. For the first setup, install Gradle 9.5.0, add it to PATH, then run GENERATE_WRAPPER.bat from the project folder. This creates the Gradle wrapper files.
3. Open the AlternativGO_Android folder in Android Studio as a Gradle project.
4. Wait for Gradle sync (an internet connection is needed on first sync to download Gradle/Android plugin dependencies).
5. Select Build → Build Bundle(s) / APK(s) → Build APK(s).
   Alternatively, after generating the wrapper, run BUILD_ANDROID.bat.
6. Debug APK output: app/build/outputs/apk/debug/app-debug.apk
7. The app installs on Android 16 or later. Both minSdk and targetSdk are set to 36.

The current generation environment has no Android SDK, Gradle installation or network access, so an APK could not be compiled here. The complete Android Studio project and build configuration are included; build the APK in Android Studio. Test the live BKK connection with your own API key.

VEHICLE IMAGES AND CREDITS
Copy image files into app/src/main/assets/jarmu_kepek/. The filename must match the vehicle type, for example:
  Alstom metrószerelvény.jpg
  Alstom metrószerelvény.credit.txt
(The type label is based on the BKK vehicle data and is currently stored under its Hungarian name.)
The .credit.txt file is UTF-8 and can contain the photographer's name and source link. Images cannot be changed from inside the app. Newly added images are bundled on the next APK build.

DATA AND CONNECTIVITY
Live BKK FUTÁR and GTFS data require an internet connection and a valid BKK API key. The map uses a built-in renderer for OpenStreetMap tiles; an internet connection is required to display the map. BKK data attribution: BKK Ltd., CC BY 4.0.
