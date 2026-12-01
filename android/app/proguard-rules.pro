# Keep app classes and Capacitor plugins intact under R8 minification.
-keep class app.fenceplanner.pro.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers @com.getcapacitor.annotation.CapacitorPlugin class * {
    @com.getcapacitor.PluginMethod <methods>;
}
-dontwarn com.google.errorprone.annotations.**
