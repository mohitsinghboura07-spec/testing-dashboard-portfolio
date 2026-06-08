# Windows Beginner Setup Guide: Software Testing Portfolio Dashboard

This guide walks you through setting up and running your Python FastAPI & SQLite portfolio app locally on Windows. It is structured specifically for beginners, using the official Windows Python Launcher (`py`) commands.

## Requirements File: requirements.txt
Ensure you have the following in this folder:
* `requirements.txt`
* `main.py`
* `templates/index.html`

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
3. Navigate to this folder path using `cd`:
   ```cmd
   cd C:\Users\YourUsername\Downloads\Software-Testing-Portfolio
   ```

---

## 📦 Step 3: Setup & Run Commands

Execute these commands sequentially inside your Command Prompt:

### 1. Create a Python Virtual Environment
```cmd
py -m venv venv
```

### 2. Activate Your Virtual Environment
```cmd
venv\Scripts\activate
```
*(Once run, you will see `(venv)` prefixing your Command Prompt line!)*

### 3. Install Applet Dependencies
```cmd
py -m pip install -r requirements.txt
```

### 4. Boot Up the Local FastAPI Server
```cmd
py -m uvicorn main:app --reload --port 8000
```

---

## 🎉 Step 4: Open and Explore Your App

Once uvicorn is running:
1. Open your browser and navigate to: [**http://127.0.0.1:8000**](http://127.0.0.1:8000)
2. Log in with the default credentials:
   * **Username:** `admin`
   * **Password:** `admin123`
