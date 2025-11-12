@echo off
echo Installing AETOMATE Extension...

set "SOURCE=%~dp0"
set "DEST=C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\AETOMATE"

echo Removing old installation...
if exist "%DEST%" rmdir /s /q "%DEST%"

echo Copying files...
xcopy "%SOURCE%*" "%DEST%\" /E /I /Y /EXCLUDE:%SOURCE%install-exclude.txt

echo.
echo Installation complete!
echo Please restart After Effects.
echo.
pause
