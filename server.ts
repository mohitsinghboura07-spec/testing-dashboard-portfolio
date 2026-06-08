import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_FILE = path.join(process.cwd(), "database.json");

// Define type inline on server for safety
interface TestCase {
  id: string;
  title: string;
  description: string;
  module: string;
  status: 'Pass' | 'Fail' | 'Skip';
  steps: string;
  expectedResult: string;
  actualResult: string;
  executionTime: number;
  dateRun: string;
}

const DEFAULT_SAMPLE_CASES: TestCase[] = [
  {
    id: "tc-001",
    title: "Verify user login with valid credentials (admin/admin123)",
    description: "Ensure that standard credentials correctly access the portfolio dashboard.",
    module: "Authentication",
    status: "Pass",
    steps: "1. Navigate to /login url\n2. Fill username with 'admin'\n3. Fill password with 'admin123'\n4. Press submit button",
    expectedResult: "User is successfully logged in, redirection to dashboard occurs immediately",
    actualResult: "User successfully logged in and token set correctly in browser storage",
    executionTime: 124,
    dateRun: "2026-06-08"
  },
  {
    id: "tc-002",
    title: "Reject invalid password on login form",
    description: "Check secure fallback rules when authorization password validation fails",
    module: "Authentication",
    status: "Pass",
    steps: "1. Input 'admin' on user field\n2. Input 'wrong_password_xyz' on credential field\n3. Click Login action toggle",
    expectedResult: "Throws error: 'Invalid credentials. Please double check values' and keeps secure lock",
    actualResult: "Input rejected matching specification, error alert triggered",
    executionTime: 85,
    dateRun: "2026-06-08"
  },
  {
    id: "tc-003",
    title: "Search for valid items list",
    description: "Query and find items in real-time database",
    module: "Search",
    status: "Pass",
    steps: "1. Click the main lookup navigation panel\n2. Key in keyword search term: 'laptop'\n3. Click confirmation search magnifier",
    expectedResult: "Matches laptop terms and shows matching details cards correctly",
    actualResult: "Returned all electronic stock laptop references successfully",
    executionTime: 204,
    dateRun: "2026-06-07"
  },
  {
    id: "tc-004",
    title: "Enforce SQL injection safety on searches",
    description: "Check and filter harmful payloads on user keywords entries",
    module: "Search",
    status: "Pass",
    steps: "1. Enter query '\" OR 1=1 -' into product search form field\n2. Submit lookup actions",
    expectedResult: "Sanitization parses query, handles safely as simple string, no runtime sql execution leaks",
    actualResult: "Input properly parsed, returns safe default 'no items match keyword search'",
    executionTime: 145,
    dateRun: "2026-06-07"
  },
  {
    id: "tc-005",
    title: "Add unavailable out-of-stock items to bag",
    description: "Negative path checks for cart inventory checks inside ordering pipeline",
    module: "Cart",
    status: "Fail",
    steps: "1. Select 'Pro Laptop' with current inventory equal to 0\n2. Click 'Add to Shopping Cart' element",
    expectedResult: "Error dialog shown: 'Item out of stock' and system disables add buttons in UI",
    actualResult: "Item allowed insert into user cart counter with success message, bypasses zero limits",
    executionTime: 195,
    dateRun: "2026-06-08"
  },
  {
    id: "tc-006",
    title: "Verify reject transaction for expired credit credit",
    description: "Card payments gate validation check for expiration threshold dates",
    module: "Payment",
    status: "Pass",
    steps: "1. Click check-out form\n2. Set credit card details with old date values (12/24 expiration)\n3. Submit final purchase command",
    expectedResult: "Secure processor throws expired payment failure state 402, cancels booking creation",
    actualResult: "Transaction safely stopped with status code 402 - Expired Card",
    executionTime: 310,
    dateRun: "2026-06-08"
  },
  {
    id: "tc-007",
    title: "Double click order submission idempotency test",
    description: "A safety check validating lock-out mechanics to prevent user double billing occurrences",
    module: "Payment",
    status: "Skip",
    steps: "1. Press buy button initially\n2. Double press within 10ms frame before form lock renders",
    expectedResult: "Idempotency validation tokens ignore the second hit cleanly",
    actualResult: "Skipped - pending environment token verification mock setup",
    executionTime: 0,
    dateRun: "2026-06-05"
  },
  {
    id: "tc-008",
    title: "Inspect presence of robust Clickjacking standard Headers",
    description: "Validates framing context defenses via key browser response header fields",
    module: "Security",
    status: "Pass",
    steps: "1. Query page endpoint root headers\n2. Check X-Frame-Options value setup",
    expectedResult: "X-Frame-Options exists with attribute value equal to DENY or SAMEORIGIN constraint",
    actualResult: "Header response: 'X-Frame-Options: SAMEORIGIN' confirmed inside logs",
    executionTime: 52,
    dateRun: "2026-06-08"
  },
  {
    id: "tc-009",
    title: "Inspect CSRF validation logic safeguards on profile edits",
    description: "Validate presence of anti-forgery guards during updates of client data info",
    module: "Security",
    status: "Fail",
    steps: "1. Open Profile Page edit interface\n2. Modify form details text\n3. Tap save while manually omitting the target anti-CSRF token",
    expectedResult: "Throws authorization edit exception state status 403 Forbidden validation error",
    actualResult: "Data details persisted successfully without token authorization rejection",
    executionTime: 138,
    dateRun: "2026-06-08"
  }
];

// Read cases
function getTestCases(): TestCase[] {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_SAMPLE_CASES, null, 2));
      return DEFAULT_SAMPLE_CASES;
    }
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (e) {
    console.error("Database read error, falling back to samples", e);
    return DEFAULT_SAMPLE_CASES;
  }
}

// Write cases
function saveTestCases(cases: TestCase[]) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(cases, null, 2));
  } catch (e) {
    console.error("Database save failed", e);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Log in endpoint - matching requested defaults admin/admin123
  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    if (username === "admin" && password === "admin123") {
      res.json({ success: true, token: "mock-session-token-admin", username: "admin" });
    } else {
      res.status(401).json({ success: false, error: "Invalid username or password" });
    }
  });

  // GET all cases
  app.get("/api/testcases", (req, res) => {
    res.json(getTestCases());
  });

  // POST new case
  app.post("/api/testcases", (req, res) => {
    const { title, description, module, status, steps, expectedResult, actualResult, executionTime, dateRun } = req.body;
    if (!title || !module || !status) {
      res.status(400).json({ error: "Missing required fields: Title, Module, and Status are required" });
      return;
    }

    const current = getTestCases();
    const newCase: TestCase = {
      id: "tc-" + String(Date.now()),
      title,
      description: description || "",
      module,
      status: status as 'Pass' | 'Fail' | 'Skip',
      steps: steps || "",
      expectedResult: expectedResult || "",
      actualResult: actualResult || "",
      executionTime: Number(executionTime) || 0,
      dateRun: dateRun || new Date().toISOString().split('T')[0]
    };

    current.push(newCase);
    saveTestCases(current);
    res.status(201).json(newCase);
  });

  // PUT update case
  app.put("/api/testcases/:id", (req, res) => {
    const { id } = req.params;
    const { title, description, module, status, steps, expectedResult, actualResult, executionTime, dateRun } = req.body;

    const current = getTestCases();
    const idx = current.findIndex(c => c.id === id);

    if (idx === -1) {
      res.status(404).json({ error: "Test case not found" });
      return;
    }

    current[idx] = {
      ...current[idx],
      title: title || current[idx].title,
      description: description !== undefined ? description : current[idx].description,
      module: module || current[idx].module,
      status: status || current[idx].status,
      steps: steps !== undefined ? steps : current[idx].steps,
      expectedResult: expectedResult !== undefined ? expectedResult : current[idx].expectedResult,
      actualResult: actualResult !== undefined ? actualResult : current[idx].actualResult,
      executionTime: executionTime !== undefined ? Number(executionTime) : current[idx].executionTime,
      dateRun: dateRun || current[idx].dateRun
    };

    saveTestCases(current);
    res.json(current[idx]);
  });

  // DELETE test case
  app.delete("/api/testcases/:id", (req, res) => {
    const { id } = req.params;
    const current = getTestCases();
    const filtered = current.filter(c => c.id !== id);

    if (current.length === filtered.length) {
      res.status(404).json({ error: "Testcase not found" });
      return;
    }

    saveTestCases(filtered);
    res.json({ success: true, message: "Deleted successfully" });
  });

  // API to fetch python assets for UI code viewer
  app.get("/api/python-sources", (req, res) => {
    const projectPath = path.join(process.cwd(), "python-project");
    const sources: Record<string, string> = {};

    function readDirRecursive(dir: string, relativePrefix = "") {
      if (!fs.existsSync(dir)) return;
      const list = fs.readdirSync(dir);
      for (const file of list) {
        if (file === "test_cases.db" || file === "__pycache__" || file.endsWith(".pyc")) continue;
        const fullPath = path.join(dir, file);
        const rel = relativePrefix ? `${relativePrefix}/${file}` : file;
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
          readDirRecursive(fullPath, rel);
        } else {
          try {
            sources[rel] = fs.readFileSync(fullPath, "utf-8");
          } catch (e) {
            sources[rel] = `Error reading file ${file}`;
          }
        }
      }
    }

    readDirRecursive(projectPath);
    res.json(sources);
  });

  // Vite preview routing and static builds handler
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Portfolio Server running on http://localhost:${PORT}`);
  });
}

startServer();
