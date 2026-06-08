# Windows Beginner Setup Guide: Software Testing Portfolio Dashboard

This guide walks you through setting up and running your Python FastAPI & SQLite portofolio app locally on Windows. It is structured specifically for beginners, using the official Windows Python Launcher (`py`) commands.

---

## 🛠️ Step 1: Install Python on Windows

If you don't have Python installed yet:
1. Download Python for Windows from [python.org/downloads](https://www.python.org/downloads/).
2. Run the downloaded installer.
3. ⚠️ **CRITICAL:** At the bottom of the installer window, check the box that says:
   **"Add python.exe to PATH"** before clicking **Install Now**.
4. Once installation is complete, close the installer.

---

## ⚡ Step 2: Open Command Prompt

To run terminal commands on Windows:
1. Press the `Win` key or click the Start Menu.
2. Type `cmd` and press **Enter** to open the Command Prompt.
3. Use the `cd` command to navigate to your extracted portfolio folder. Format:
   ```cmd
   cd C:\Users\YourUsername\Downloads\Software-Testing-Portfolio
   ```
   *(Replace with the actual folder path where you extracted these files).*

---

## 📦 Step 3: Run Setup & Run Commands

Execute the following commands sequentially inside your Command Prompt:

### 1. Create a Python Virtual Environment
This creates a self-contained environment for your applet so that other installations on your PC don't conflict:
```cmd
py -m venv venv
```

### 2. Activate Your Virtual Environment
Activate the environment so that any libraries installed run only in this project context:
```cmd
venv\Scripts\activate
```
*(Once run, you will see `(venv)` prefixing your Command Prompt line, indicating it is active!)*

### 3. Install All Applet Dependencies
Install the pre-configured FastAPI, Uvicorn, and Jinja2 servers:
```cmd
py -m pip install -r requirements.txt
```

### 4. Boot Up the Local FastAPI Server
Launch your app using the standard `py` command and direct uvicorn runner script:
```cmd
py -m uvicorn main:app --reload --port 8000
```

---

## 🎉 Step 4: Open and Explore Your App

Once uvicorn lists `Application startup complete` in your Command Prompt:
1. Open your web browser (Chrome, Edge, Firefox).
2. Navigate to: [**http://127.0.0.1:8000**](http://127.0.0.1:8000)
3. You will be greeted by the Login card!
4. Log in using the default demo credentials:
   - **Username:** `admin`
   - **Password:** `admin123`

---

## 🔐 SQLite Database Persistence Check
* On launch, the `test_cases.db` file is automatically generated in your local directory.
* Sample test cases covering **Authentication**, **Cart checkout**, **Payment gateways**, **Search queries list**, and **CSRF Security** will be prefilled automatically.
* Any cases you Add, Edit, or Delete will be permanently recorded in this local SQLite file!
