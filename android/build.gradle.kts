// Google Play build: Android Studio → Build → Generate Signed App Bundle, or ./gradlew bundleRelease
// The web app comes from ../www (built from ../src with `npm run build` in the folder above).
import java.util.Properties

plugins { id("com.android.application") version "8.11.1" }

val v = Properties().apply { file("version.properties").inputStream().use { load(it) } }
// upload key for Google Play: keystore.properties next to this file (never commit it), or environment variables
val ks = Properties().apply { val f = file("keystore.properties"); if (f.exists()) f.inputStream().use { load(it) } }
fun secret(key: String, env: String): String? = ks.getProperty(key) ?: System.getenv(env)

val webAssets = layout.buildDirectory.dir("generated/web")
val copyWeb by tasks.registering(Sync::class) {
    description = "Copies the built web app, the OCR data and the legacy page into the APK/AAB assets"
    from("../www")
    from("../ocr") { into("ocr") }
    from("../legacy.html")
    into(webAssets)
}

android {
    namespace = "com.medtracker.app"
    compileSdk = 36

    defaultConfig {
        applicationId = v.getProperty("applicationId")
        minSdk = v.getProperty("minSdk").toInt()
        targetSdk = v.getProperty("targetSdk").toInt()
        versionCode = v.getProperty("versionCode").toInt()
        versionName = v.getProperty("versionName")
    }

    sourceSets["main"].apply {
        manifest.srcFile("AndroidManifest.xml")
        java.srcDirs("src")
        res.srcDirs("res")
        assets.srcDirs(webAssets)
    }

    signingConfigs {
        create("upload") {
            val path = secret("storeFile", "DAWAI_UPLOAD_KS")
            if (path != null) {
                storeFile = file(path)
                storePassword = secret("storePassword", "DAWAI_UPLOAD_KS_PASS")
                keyAlias = secret("keyAlias", "DAWAI_UPLOAD_KEY_ALIAS")
                keyPassword = secret("keyPassword", "DAWAI_UPLOAD_KEY_PASS")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            val up = signingConfigs.getByName("upload")
            if (up.storeFile != null) signingConfig = up
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_1_8
        targetCompatibility = JavaVersion.VERSION_1_8
    }

    lint {
        abortOnError = false
        checkReleaseBuilds = true
    }

    // Google Play gets the medicine data only from the person's own device; nothing to split by language
    bundle { language { enableSplit = false } }
}

tasks.named("preBuild") { dependsOn(copyWeb) }
