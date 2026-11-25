@echo off
set JAVA_HOME=D:\Java\jdk21
set ANDROID_HOME=D:\Android\Sdk
set ANDROID_SDK_ROOT=D:\Android\Sdk
set GRADLE_USER_HOME=D:\gradle-cache
cd /d D:\projects\fence-planner-pro\android
call gradlew.bat bundleRelease --no-daemon --console=plain > build.log 2> build.err
echo EXITCODE=%ERRORLEVEL% >> build.log
