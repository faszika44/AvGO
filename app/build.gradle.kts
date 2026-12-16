plugins {
    id("com.android.application")
}

android {
    namespace = "hu.gelybo.alternativgo"
    compileSdk = 36

    defaultConfig {
        applicationId = "hu.gelybo.alternativgo"
        minSdk = 36
        targetSdk = 36
        versionCode = 20
        versionName = "0.2.0"

        vectorDrawables {
            useSupportLibrary = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
    }
}
