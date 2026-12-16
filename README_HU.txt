AlternatívGO Android – V0.2.0
Fejlesztő: Gelybó Kristóf
Android minimum és célverzió: Android 16 (API 36)

FONTOS
Ez egy külön natív Android Studio-projekt, nem a Windowsos Tkinter-program APK-vá csomagolt változata. Az Android-felület WebView-alapú, a hálózati és GTFS-feldolgozást a mellékelt Java Android-híd végzi. Az eredeti asztali Python/Tkinter ablakokat az Android nem tudja futtatni.

FUNKCIÓK
- BKK FUTÁR API-kulcs bekérése minden alkalmazásindításkor; a kulcsot az app csak memóriában tartja.
- BKK GTFS megálló- és járatjegyzék letöltése/gyorsítótárazása (az indulási időket nem a GTFS-ből veszi).
- Deák Ferenc tér alapértelmezett megálló.
- FUTÁR valós idejű indulások és a menetrendi/alapidő, valamint az előrejelzés külön jelzése.
- Teljes napi megálló-menetrend a FUTÁR schedule-for-stop végpontjából.
- Járműadatok a vehicles-for-stop végpontból, a jármű teljes menetrendje a trip-details végpontból.
- Járat-, megálló-, jármű- és pályaszámkeresés (jármű/pályaszám a kiválasztott állomás aktuális élő járművei között).
- Térkép, kattintható járműjelölőkkel. A térképcsempékhez internetkapcsolat kell.
- M1–M4 azonosító nélküli, de BKK által visszaadott járműrekordjaihoz a kért szerelvénytípus-nevek.
- Magyar/angol felület; sötét/világos/automatikus megjelenés és módosítható váltási idők.
- Járműképek automatikus típusnév szerinti hozzárendelése és .credit.txt fotókreditek.
- Beállítások/Infó; az Infó részben a kért „Android verzió: V0.1” sor.

KÖRNYEZET
- Android Studio (a jelenlegi Android 16 SDK-t támogató kiadás).
- Android SDK Platform 36 és Build Tools 36.0.0.
- JDK 17 vagy újabb.
- Android Gradle Plugin 9.3.0 és Gradle 9.5.0.

APK FORDÍTÁSA
A legegyszerűbb automatikus lehetőség a GitHub Actions:
1. Töltsd fel az AlternativGO_Android mappa teljes tartalmát egy GitHub-adattárba, a rejtett .github mappával együtt.
2. Nyisd meg az adattár Actions fülét.
3. Válaszd az „AlternativGO Android APK” munkafolyamatot, majd kattints a „Run workflow” gombra.
4. A sikeres futás végén az Artifacts részből töltsd le az „AlternativGO-Android-V0.2.0-APK” csomagot.
5. A ZIP-ben található app-debug.apk telepíthető Android 16 vagy újabb eszközre.
Részletes magyar leírás: BUILD_APK_ON_GITHUB_HU.txt.

Helyi fordításhoz Android Studio, Android SDK Platform 36 / Build Tools 36.0.0, JDK 17+ és Gradle 9.5.0 szükséges. A BUILD_ANDROID.bat / BUILD_ANDROID.sh a Gradle wrapper létrehozása után futtatható. A debug APK helye: app/build/outputs/apk/debug/app-debug.apk.

A jelenlegi generáló környezetben nincs Android SDK, Gradle vagy hálózati hozzáférés, ezért itt nem készült tényleges APK. A projekt tartalmaz egy GitHub Actions munkafolyamatot, amely egy feltöltött adattárban felhőben lefordítja és artifactként elérhetővé teszi az APK-t. A GitHubra való feltöltést és a workflow indítását a projekt tulajdonosának kell elvégeznie. A valódi élő BKK-adatkapcsolatot a saját API-kulcsoddal tudod kipróbálni.

JÁRMŰKÉPEK ÉS KREDITEK
Másold a képfájlokat az app/src/main/assets/jarmu_kepek/ mappába. A fájlnév egyezzen a járműtípus nevével, például:
  Alstom metrószerelvény.jpg
  Alstom metrószerelvény.credit.txt
A .credit.txt fájl UTF-8 szöveg; tartalmazhat fotósnevet és forráslinket. Képek módosítása az alkalmazásból nem lehetséges. A hozzáadott képek a következő APK-fordításkor kerülnek az alkalmazásba.

ADATFORRÁS ÉS KAPCSOLAT
A BKK FUTÁR és GTFS-adatok online lekéréséhez internetkapcsolat és érvényes BKK API-kulcs szükséges. A térkép saját, beépített megjelenítővel rajzolja ki az OpenStreetMap csempéit; a térkép megjelenítéséhez internetkapcsolat szükséges. A BKK-adatok forrásmegjelölése: BKK Zrt., CC BY 4.0.
