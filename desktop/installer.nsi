Unicode true
Name "PericoAnalytics"
OutFile "${OUTPUT_FILE}"
InstallDir "$LOCALAPPDATA\Programs\PericoAnalytics"
RequestExecutionLevel user
Icon "icon.ico"
UninstallIcon "icon.ico"
SetCompressor /SOLID lzma
ShowInstDetails show
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
Section
 SetOutPath "$INSTDIR"
 File /r "${ELECTRON_DIR}\*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateDirectory "$SMPROGRAMS\PericoAnalytics"
 CreateShortcut "$SMPROGRAMS\PericoAnalytics\PericoAnalytics.lnk" "$INSTDIR\PericoAnalytics.exe" "" "$INSTDIR\resources\app\icon.ico"
 CreateShortcut "$DESKTOP\PericoAnalytics.lnk" "$INSTDIR\PericoAnalytics.exe" "" "$INSTDIR\resources\app\icon.ico"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PericoAnalytics" "DisplayName" "PericoAnalytics"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PericoAnalytics" "DisplayVersion" "1.1.0"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PericoAnalytics" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
 Delete "$DESKTOP\PericoAnalytics.lnk"
 Delete "$SMPROGRAMS\PericoAnalytics\PericoAnalytics.lnk"
 RMDir "$SMPROGRAMS\PericoAnalytics"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PericoAnalytics"
 RMDir /r "$INSTDIR"
SectionEnd
