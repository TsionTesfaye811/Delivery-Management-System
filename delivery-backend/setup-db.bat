@echo off
REM Setup MySQL database for Delivery app
REM Assumes MySQL is installed in default location

set MYSQL_PATH="C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"

if not exist %MYSQL_PATH% (
    echo MySQL not found at %MYSQL_PATH%
    echo Please install MySQL 8+ from https://dev.mysql.com/downloads/mysql/
    echo Or update the MYSQL_PATH in this script to your MySQL bin directory
    pause
    exit /b 1
)

echo Setting up database...
%MYSQL_PATH% -u root -p < schema.sql

if %errorlevel% equ 0 (
    echo Database setup complete!
) else (
    echo Database setup failed. Check your MySQL credentials.
)

pause