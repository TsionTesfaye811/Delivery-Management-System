@echo off
REM Setup PostgreSQL database for Delivery app
REM Requires: PostgreSQL installed and `psql` on PATH (or edit PSQL_PATH)

set PSQL_PATH=psql
set PGUSER=postgres
set PGDATABASE=delivery_app

echo Creating database if needed...
%PSQL_PATH% -U %PGUSER% -c "SELECT 1 FROM pg_database WHERE datname='%PGDATABASE%'" | findstr /C:"1" >nul
if errorlevel 1 (
  %PSQL_PATH% -U %PGUSER% -c "CREATE DATABASE %PGDATABASE%"
)

echo Applying schema...
%PSQL_PATH% -U %PGUSER% -d %PGDATABASE% -f schema.sql

if %errorlevel% equ 0 (
  echo Database setup complete!
) else (
  echo Database setup failed. Check PostgreSQL credentials and that psql is installed.
)

pause
