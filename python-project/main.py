import os
import sqlite3
from typing import Optional
from fastapi import FastAPI, Request, Form, HTTPException, Cookie, Depends
from fastapi.responses import HTMLResponse, RedirectResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

app = FastAPI(title="Software Testing Portfolio Dashboard")

# Initialize Jinja2 Templates
templates = Jinja2Templates(directory="templates")

# Database Path
DB_PATH = "test_cases.db"

# Sample initial data
SAMPLE_TEST_CASES = [
    {
        "title": "Verify user login with valid credentials (admin/admin123)",
        "description": "Ensure that standard credentials correctly access the portfolio dashboard.",
        "module": "Authentication",
        "status": "Pass",
        "steps": "1. Navigate to /login url\n2. Fill username with 'admin'\n3. Fill password with 'admin123'\n4. Press submit button",
        "expected_result": "User is successfully logged in, redirection to dashboard occurs immediately",
        "actual_result": "User successfully logged in and session cookies are set correctly",
        "execution_time": 124,
        "date_run": "2026-06-08"
    },
    {
        "title": "Reject invalid password on login form",
        "description": "Check secure fallback rules when authorization password validation fails",
        "module": "Authentication",
        "status": "Pass",
        "steps": "1. Input 'admin' on user field\n2. Input 'wrong_password_xyz' on credential field\n3. Click Login action toggle",
        "expected_result": "Throws error: 'Invalid credentials. Please double check values' and keeps secure lock",
        "actual_result": "Input rejected matching specification, error alert triggered",
        "execution_time": 85,
        "date_run": "2026-06-08"
    },
    {
        "title": "Search for valid items list",
        "description": "Query and find items in real-time database",
        "module": "Search",
        "status": "Pass",
        "steps": "1. Click the main lookup navigation panel\n2. Key in keyword search term: 'laptop'\n3. Click confirmation search magnifier",
        "expected_result": "Matches laptop terms and shows matching details cards correctly",
        "actual_result": "Returned all electronic stock laptop references successfully",
        "execution_time": 204,
        "date_run": "2026-06-07"
    },
    {
        "title": "Enforce SQL injection safety on searches",
        "description": "Check and filter harmful payloads on user keywords entries",
        "module": "Search",
        "status": "Pass",
        "steps": "1. Enter query '\" OR 1=1 -' into product search form field\n2. Submit lookup actions",
        "expected_result": "Sanitization parses query, handles safely as simple string, no runtime sql execution leaks",
        "actual_result": "Input properly parsed, returns safe default 'no items match keyword search'",
        "execution_time": 145,
        "date_run": "2026-06-07"
    },
    {
        "title": "Add unavailable out-of-stock items to bag",
        "description": "Negative path checks for cart inventory checks inside ordering pipeline",
        "module": "Cart",
        "status": "Fail",
        "steps": "1. Select 'Pro Laptop' with current inventory equal to 0\n2. Click 'Add to Shopping Cart' element",
        "expected_result": "Error dialog shown: 'Item out of stock' and system disables add buttons in UI",
        "actual_result": "Item allowed insert into user cart counter with success message, bypasses zero limits",
        "execution_time": 195,
        "date_run": "2026-06-08"
    },
    {
        "title": "Verify reject transaction for expired credit card",
        "description": "Card payments gate validation check for expiration threshold dates",
        "module": "Payment",
        "status": "Pass",
        "steps": "1. Click check-out form\n2. Set credit card details with old date values (12/24 expiration)\n3. Submit final purchase command",
        "expected_result": "Secure processor throws expired payment failure state 402, cancels booking creation",
        "actual_result": "Transaction safely stopped with status code 402 - Expired Card",
        "execution_time": 310,
        "date_run": "2026-06-08"
    },
    {
        "title": "Double click order submission idempotency test",
        "description": "A safety check validating lock-out mechanics to prevent user double billing occurrences",
        "module": "Payment",
        "status": "Skip",
        "steps": "1. Press buy button initially\n2. Double press within 10ms frame before form lock renders",
        "expected_result": "Idempotency validation tokens ignore the second hit cleanly",
        "actual_result": "Skipped - pending environment token verification mock setup",
        "execution_time": 0,
        "date_run": "2026-06-05"
    },
    {
        "title": "Inspect presence of Clickjacking standard Headers",
        "description": "Validates framing context defenses via key browser response header fields",
        "module": "Security",
        "status": "Pass",
        "steps": "1. Query page root headers\n2. Check X-Frame-Options value setup",
        "expected_result": "X-Frame-Options exists with attribute value equal to DENY or SAMEORIGIN constraint",
        "actual_result": "Header response: 'X-Frame-Options: SAMEORIGIN' confirmed inside logs",
        "execution_time": 52,
        "date_run": "2026-06-08"
    },
    {
        "title": "Inspect CSRF validation logic safeguards on profile edits",
        "description": "Validate presence of anti-forgery guards during updates of client data info",
        "module": "Security",
        "status": "Fail",
        "steps": "1. Open Profile Page edit interface\n2. Modify form details text\n3. Tap save while manually omitting the target anti-CSRF token",
        "expected_result": "Throws authorization edit exception state status 403 Forbidden validation error",
        "actual_result": "Data details persisted successfully without token authorization rejection",
        "execution_time": 138,
        "date_run": "2026-06-08"
    }
]

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS test_cases (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        module TEXT NOT NULL,
        status TEXT NOT NULL,
        steps TEXT,
        expected_result TEXT,
        actual_result TEXT,
        execution_time INTEGER DEFAULT 0,
        date_run TEXT
    )
    """)
    conn.commit()

    # Prepopulate if empty
    cursor.execute("SELECT COUNT(*) FROM test_cases")
    count = cursor.fetchone()[0]
    if count == 0:
        for tc in SAMPLE_TEST_CASES:
            cursor.execute("""
            INSERT INTO test_cases (title, description, module, status, steps, expected_result, actual_result, execution_time, date_run)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                tc["title"], tc["description"], tc["module"], tc["status"],
                tc["steps"], tc["expected_result"], tc["actual_result"],
                tc["execution_time"], tc["date_run"]
            ))
        conn.commit()
    conn.close()

# Auto-initialize database on startup
init_db()

# Security helper check
def is_logged_in(session_id: Optional[str] = Cookie(None)):
    if session_id == "mock-session-admin":
        return "admin"
    return None

@app.get("/", response_class=HTMLResponse)
async def home(request: Request, user: Optional[str] = Depends(is_logged_in)):
    if not user:
        return RedirectResponse(url="/login", status_code=303)
    
    # Retrieve test cases
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM test_cases ORDER BY id DESC")
    cases = cursor.fetchall()
    conn.close()

    # Convert mapping rows list to python dictionaries
    test_cases = [dict(row) for row in cases]

    return templates.TemplateResponse("index.html", {"request": request, "test_cases": test_cases, "user": user})

@app.get("/login", response_class=HTMLResponse)
async def login_page(request: Request, user: Optional[str] = Depends(is_logged_in)):
    if user:
        return RedirectResponse(url="/", status_code=303)
    return templates.TemplateResponse("index.html", {"request": request, "show_login_only": True})

@app.post("/login")
async def login_action(username: str = Form(...), password: str = Form(...)):
    if username == "admin" and password == "admin123":
        response = RedirectResponse(url="/", status_code=303)
        response.set_cookie(key="session_id", value="mock-session-admin")
        return response
    # Return to login with error state
    return RedirectResponse(url="/login?error=Invalid%20credentials", status_code=303)

@app.get("/logout")
async def logout_action():
    response = RedirectResponse(url="/login", status_code=303)
    response.delete_cookie("session_id")
    return response

# API: Create / Add Case
@app.post("/api/testcases")
async def create_case(
    request: Request, 
    user: Optional[str] = Depends(is_logged_in)
):
    if not user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    data = await request.json()
    title = data.get("title")
    module = data.get("module")
    status = data.get("status")
    
    if not title or not module or not status:
        raise HTTPException(status_code=400, detail="Title, Module, and Status are mandatory")
        
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO test_cases (title, description, module, status, steps, expected_result, actual_result, execution_time, date_run)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        title,
        data.get("description", ""),
        module,
        status,
        data.get("steps", ""),
        data.get("expectedResult", ""),
        data.get("actualResult", ""),
        int(data.get("executionTime", 0)),
        data.get("dateRun", "")
    ))
    conn.commit()
    new_id = cursor.lastrowid
    conn.close()
    
    return {"id": new_id, "success": True}

# API: Edit / Update Case
@app.put("/api/testcases/{case_id}")
async def update_case(
    case_id: int, 
    request: Request, 
    user: Optional[str] = Depends(is_logged_in)
):
    if not user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    data = await request.json()
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM test_cases WHERE id = ?", (case_id,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Test case not found")
        
    cursor.execute("""
    UPDATE test_cases
    SET title = ?, description = ?, module = ?, status = ?, steps = ?, expected_result = ?, actual_result = ?, execution_time = ?, date_run = ?
    WHERE id = ?
    """, (
        data.get("title"),
        data.get("description", ""),
        data.get("module"),
        data.get("status"),
        data.get("steps", ""),
        data.get("expectedResult", ""),
        data.get("actualResult", ""),
        int(data.get("executionTime", 0)),
        data.get("dateRun", ""),
        case_id
    ))
    conn.commit()
    conn.close()
    
    return {"success": True}

# API: Delete Case
@app.delete("/api/testcases/{case_id}")
async def delete_case(
    case_id: int, 
    user: Optional[str] = Depends(is_logged_in)
):
    if not user:
        raise HTTPException(status_code=401, detail="Unauthorized")
        
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM test_cases WHERE id = ?", (case_id,))
    conn.commit()
    conn.close()
    
    return {"success": True}
