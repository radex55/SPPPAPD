# ===============================
# === KEEP CLASS DATA APLIKASI ===
# ===============================
-keep class com.ads.sppapd.** { *; }
-keepclassmembers class com.ads.sppapd.** { *; }

# ===============================
# GSON (JSON PARSING)
# ===============================
-keepattributes Signature
-keepattributes *Annotation*

-keep class com.google.gson.reflect.TypeToken

-keepclassmembers class * {
    @com.google.gson.annotations.SerializedName <fields>;
    @com.google.gson.annotations.Expose <fields>;
}

-keep class com.google.gson.** { *; }
-dontwarn com.google.gson.**

# ===============================
# RETROFIT
# ===============================
-keep class retrofit2.** { *; }
-dontwarn retrofit2.**

# ===============================
# OKHTTP
# ===============================
-keep class okhttp3.** { *; }
-dontwarn okhttp3.**

# ===============================
# GLIDE
# ===============================
-keep public class * implements com.bumptech.glide.module.GlideModule
-keep public class * extends com.bumptech.glide.module.AppGlideModule
-keep class com.bumptech.glide.** { *; }
-dontwarn com.bumptech.glide.**

# ===============================
# PDF VIEWER
# ===============================
-keep class com.shockwave.** { *; }
-keep class com.github.barteksc.pdfviewer.** { *; }

# ===============================
# CRYPTO / SSL
# ===============================
-keep class org.conscrypt.** { *; }
-keep class org.bouncycastle.** { *; }

-dontwarn org.conscrypt.**
-dontwarn org.bouncycastle.**
-dontwarn org.openjsse.**

# ===============================
# JACKSON (optional dependency)
# ===============================
-dontwarn com.fasterxml.jackson.**

# ===============================
# AUTOVALUE (annotation processor)
# ===============================
-dontwarn com.google.auto.value.**

# ===============================
# OPTIONAL WARNINGS
# ===============================
-dontwarn javax.annotation.**
-dontwarn kotlin.**

# ===============================
# KEEP ENUM VALUES
# ===============================
-keepclassmembers enum * {
    public static **[] values();
    public static ** valueOf(java.lang.String);
}