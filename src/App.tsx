import React, { useState, useEffect } from "react";
import { 
  Terminal, 
  Database, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Percent, 
  Plus, 
  Search, 
  Download, 
  LogOut, 
  ShieldCheck, 
  User, 
  Lock, 
  ArrowRight, 
  AlertCircle, 
  Check, 
  FileCode, 
  Folder, 
  ChevronRight, 
  Copy, 
  ExternalLink,
  Laptop,
  AlertTriangle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { jsPDF } from "jspdf";

// Define TypeScript structures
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

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loginError, setLoginError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  
  // Test case lists
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [filter, setFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  
  // Modal controllers
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isSetupOpen, setIsSetupOpen] = useState<boolean>(false);
  const [editingCase, setEditingCase] = useState<TestCase | null>(null);
  
  // Python source view controller
  const [activeTab, setActiveTab] = useState<"dashboard" | "pythonCode">("dashboard");
  const [pythonSources, setPythonSources] = useState<Record<string, string>>({});
  const [selectedPythonFile, setSelectedPythonFile] = useState<string | null>(null);
  const [copiedFileName, setCopiedFileName] = useState<string | null>(null);

  // Form states
  const [formTitle, setFormTitle] = useState<string>("");
  const [formModule, setFormModule] = useState<string>("Authentication");
  const [formDescription, setFormDescription] = useState<string>("");
  const [formStatus, setFormStatus] = useState<'Pass' | 'Fail' | 'Skip'>("Pass");
  const [formExecutionTime, setFormExecutionTime] = useState<string>("120");
  const [formDateRun, setFormDateRun] = useState<string>("");
  const [formSteps, setFormSteps] = useState<string>("");
  const [formExpected, setFormExpected] = useState<string>("");
  const [formActual, setFormActual] = useState<string>("");

  // Check login and retrieve initial testcases on boot
  useEffect(() => {
    // Check if token exists in localStorage
    const savedToken = localStorage.getItem("qa-session-token");
    if (savedToken) {
      setIsLoggedIn(true);
      fetchTestCases();
      fetchPythonSources();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchTestCases = async () => {
    try {
      const response = await fetch("/api/testcases");
      if (response.ok) {
        const data = await response.json();
        setTestCases(data);
      }
    } catch (e) {
      console.error("Error reading testcases", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchPythonSources = async () => {
    try {
      const response = await fetch("/api/python-sources");
      if (response.ok) {
        const data = await response.json();
        setPythonSources(data);
        // Default select main.py if available
        if (data["main.py"]) {
          setSelectedPythonFile("main.py");
        } else {
          const keys = Object.keys(data);
          if (keys.length > 0) setSelectedPythonFile(keys[0]);
        }
      }
    } catch (e) {
      console.error("Error looking up Python source codes", e);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        localStorage.setItem("qa-session-token", data.token);
        setIsLoggedIn(true);
        fetchTestCases();
        fetchPythonSources();
      } else {
        setLoginError(data.error || "Credentials invalid. Correct username: admin, password: admin123");
      }
    } catch (err) {
      setLoginError("Failed to connect to fullstack Express gateway router.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("qa-session-token");
    setIsLoggedIn(false);
    setUsername("");
    setPassword("");
  };

  const handleDeleteCase = async (id: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete test case ${id}?`)) return;
    try {
      const response = await fetch(`/api/testcases/${id}`, { method: "DELETE" });
      if (response.ok) {
        setTestCases(prev => prev.filter(tc => tc.id !== id));
      }
    } catch (e) {
      alert("Error deleting case");
    }
  };

  const openFormForAdd = () => {
    setEditingCase(null);
    setFormTitle("");
    setFormModule("Authentication");
    setFormDescription("");
    setFormStatus("Pass");
    setFormExecutionTime("120");
    setFormDateRun(new Date().toISOString().split("T")[0]);
    setFormSteps("");
    setFormExpected("");
    setFormActual("");
    setIsModalOpen(true);
  };

  const openFormForEdit = (tc: TestCase) => {
    setEditingCase(tc);
    setFormTitle(tc.title);
    setFormModule(tc.module);
    setFormDescription(tc.description);
    setFormStatus(tc.status);
    setFormExecutionTime(String(tc.executionTime));
    setFormDateRun(tc.dateRun);
    setFormSteps(tc.steps);
    setFormExpected(tc.expectedResult);
    setFormActual(tc.actualResult);
    setIsModalOpen(true);
  };

  const handleSaveTestCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formModule || !formStatus) {
      alert("Please fill all mandatory areas marked with * asterisk.");
      return;
    }

    const payload = {
      title: formTitle,
      module: formModule,
      description: formDescription,
      status: formStatus,
      executionTime: parseInt(formExecutionTime) || 0,
      dateRun: formDateRun,
      steps: formSteps,
      expectedResult: formExpected,
      actualResult: formActual
    };

    try {
      if (editingCase) {
        // Edit mode
        const response = await fetch(`/api/testcases/${editingCase.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (response.ok) {
          const updated = await response.json();
          setTestCases(prev => prev.map(tc => tc.id === editingCase.id ? updated : tc));
          setIsModalOpen(false);
        }
      } else {
        // Add mode
        const response = await fetch("/api/testcases", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (response.ok) {
          const fresh = await response.json();
          setTestCases(prev => [fresh, ...prev]);
          setIsModalOpen(false);
        }
      }
    } catch (err) {
      alert("Database persistence failed.");
    }
  };

  const copyToClipboard = (filename: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedFileName(filename);
    setTimeout(() => setCopiedFileName(null), 2500);
  };

  // Metrics calculators
  const totalCount = testCases.length;
  const passedCount = testCases.filter(c => c.status === "Pass").length;
  const failedCount = testCases.filter(c => c.status === "Fail").length;
  const skippedCount = testCases.filter(c => c.status === "Skip").length;
  const passPercentage = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;

  // Filter and search implementations
  const filteredTestCases = testCases.filter(tc => {
    if (filter !== "All" && tc.status !== filter) return false;
    if (searchQuery) {
      const s = searchQuery.toLowerCase();
      return (
        tc.title.toLowerCase().includes(s) ||
        (tc.description && tc.description.toLowerCase().includes(s)) ||
        tc.module.toLowerCase().includes(s) ||
        tc.id.toLowerCase().includes(s)
      );
    }
    return true;
  });

  // Client side PDF Download with jsPDF
  const generatePDF = () => {
    const doc = new jsPDF("p", "mm", "a4");

    // Banner card header
    doc.setFillColor(15, 23, 42); // slate 900
    doc.rect(0, 0, 210, 38, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Software Testing Portfolio Report", 14, 16);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`Generated Date: ${new Date().toLocaleDateString()}`, 14, 23);
    doc.text("Engine: SQLite Portability DB • Python FastAPI Compliant Layout", 14, 28);

    // Context stats counter block info
    doc.setFillColor(248, 250, 252);
    doc.rect(14, 46, 182, 34, "F");
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, 46, 182, 34, "D");

    doc.setTextColor(51, 65, 85);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("PORTFOLIO STATISTICS RUN METRICS:", 20, 52);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`Total Scenarios: ${totalCount}`, 20, 60);
    doc.text(`Passed Verifications: ${passedCount}`, 20, 67);
    doc.text(`Failed Anomalies: ${failedCount}`, 20, 74);

    doc.text(`Skipped Assertions: ${skippedCount}`, 110, 60);
    doc.text(`Calculated Pass Rate: ${passPercentage}%`, 110, 67);

    // List table headers
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text("CASE ID", 14, 94);
    doc.text("TEST CASE SCENARIO TITLE", 42, 94);
    doc.text("MODULE", 138, 94);
    doc.text("STATUS", 174, 94);

    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.4);
    doc.line(14, 97, 196, 97);

    let yCursor = 104;
    testCases.forEach((tc) => {
      if (yCursor > 275) {
        doc.addPage();
        yCursor = 20;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text("SOFTWARE TESTING DASHBOARD PORTFOLIO - Continued Page", 14, 10);
        doc.line(14, 12, 196, 12);
        yCursor = 18;
      }

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(tc.id.toUpperCase(), 14, yCursor);

      doc.setTextColor(30, 41, 59);
      doc.setFont("helvetica", "medium");
      
      let displayTitle = tc.title;
      if (displayTitle.length > 50) {
        displayTitle = displayTitle.substring(0, 48) + "...";
      }
      doc.text(displayTitle, 42, yCursor);

      doc.setTextColor(71, 85, 105);
      doc.text(tc.module, 138, yCursor);

      if (tc.status === "Pass") {
        doc.setTextColor(16, 185, 129);
      } else if (tc.status === "Fail") {
        doc.setTextColor(239, 68, 68);
      } else {
        doc.setTextColor(245, 158, 11);
      }
      doc.setFont("helvetica", "bold");
      doc.text(tc.status, 174, yCursor);

      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.15);
      doc.line(14, yCursor + 2.5, 196, yCursor + 2.5);

      yCursor += 8.5;
    });

    doc.save("qa-testing-portfolio-report.pdf");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fcfaf7] flex flex-col items-center justify-center p-6 text-[#4a4a40]">
        <div className="w-8 h-8 rounded-full border-4 border-[#8a9a5b] border-t-transparent animate-spin mb-4"></div>
        <p className="text-sm font-medium">Powering up QA Dashboard systems...</p>
      </div>
    );
  }

  // LOGIN SCREEN
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#fcfaf7] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-[#ecece6] overflow-hidden"
          id="login-card"
        >
          {/* Logo panel decoration */}
          <div className="p-8 bg-[#2d302b] text-[#f2f2eb] text-center">
            <div className="inline-flex p-3 bg-[#3e423c] rounded-xl mb-4 border border-[#3e423c]">
              <ShieldCheck className="w-8 h-8 text-[#8a9a5b]" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">QA Portfolio Login</h1>
            <p className="text-[#a3a39a] text-sm mt-1">Software Testing Portfolio Dashboard</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="p-8 space-y-6">
            {loginError && (
              <div 
                className="p-4 bg-[#fbe9e7] border border-[#ffccbc] text-[#c62828] text-xs rounded-xl flex items-start gap-2.5" 
                id="login-error-alert"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#828276] mb-2">Username</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#828276]">
                  <User className="w-4 h-4" />
                </span>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full pl-10 pr-4 py-3 bg-[#fcfaf7] border border-[#d1d1ca] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#8a9a5b] focus:border-transparent transition text-[#2d302b]"
                  placeholder="admin"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#828276] mb-2">Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#828276]">
                  <Lock className="w-4 h-4" />
                </span>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full pl-10 pr-4 py-3 bg-[#fcfaf7] border border-[#d1d1ca] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#8a9a5b] focus:border-transparent transition text-[#2d302b]"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button 
              type="submit"
              className="w-full py-3 bg-[#8a9a5b] hover:bg-[#7a8a4f] text-white font-semibold rounded-xl text-sm transition flex items-center justify-center gap-2 shadow-sm shadow-[#8a9a5b]/20 cursor-pointer"
              id="login-submit-button"
            >
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="text-center pt-2">
              <p className="text-xs text-[#a3a39a]">Default Demo Credentials:</p>
              <p className="text-xs font-mono text-[#828276] mt-1.5 select-all bg-[#fafaf7] py-1.5 rounded-lg border border-[#ecece6] italic">
                admin / admin123
              </p>
            </div>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fcfaf7] text-[#4a4a40] flex flex-col font-sans">
      {/* HEADER bar */}
      <header className="bg-[#2d302b] text-[#f2f2eb] border-b border-[#3e423c] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#8a9a5b] rounded-lg text-white">
                <Terminal className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-base font-bold text-[#f2f2eb] tracking-tight">QA Portfolio Applet</h1>
                <p className="text-[11px] text-[#a3a39a] font-medium">Software Testing Dashboard</p>
              </div>
            </div>

            {/* Middle Nav Section tabs toggle */}
            <div className="hidden md:flex bg-[#3e423c] p-1 rounded-xl border border-[#3e423c]">
              <button 
                onClick={() => setActiveTab("dashboard")}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  activeTab === "dashboard" 
                    ? "bg-[#2d302b] text-white shadow-sm" 
                    : "text-[#a3a39a] hover:text-white"
                }`}
                id="toggle-nav-dashboard"
              >
                Dashboard Visualizer
              </button>
              <button 
                onClick={() => setActiveTab("pythonCode")}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "pythonCode" 
                    ? "bg-[#2d302b] text-white shadow-sm" 
                    : "text-[#a3a39a] hover:text-white"
                }`}
                id="toggle-nav-pythonSources"
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>Python FastAPI Project Code</span>
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-2 bg-[#8a9a5b]/10 border border-[#8a9a5b]/20 px-3 py-1.5 rounded-xl">
                <div className="w-2 h-2 bg-[#8a9a5b] rounded-full animate-pulse"></div>
                <span className="text-[10px] font-bold text-[#8a9a5b] uppercase tracking-wide">Live Sandbox Database Active</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-[#a3a39a]">Hi, <strong className="text-white">admin</strong></span>
                <button 
                  onClick={handleLogout}
                  className="p-2 text-[#a3a39a] hover:text-[#b36754] hover:bg-[#3e423c] rounded-xl transition cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>

          </div>
        </div>
      </header>

      {/* MOBILE MIDDLE TABS TENDER */}
      <div className="flex md:hidden bg-[#2d302b] border-[#3e423c] border-b p-2 gap-2">
        <button 
          onClick={() => setActiveTab("dashboard")}
          className={`flex-1 py-2 text-center rounded-xl text-xs font-bold transition ${
            activeTab === "dashboard" ? "bg-[#3e423c] text-white" : "bg-[#2d302b] text-[#a3a39a]"
          }`}
        >
          Dashboard View
        </button>
        <button 
          onClick={() => setActiveTab("pythonCode")}
          className={`flex-1 py-2 text-center rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === "pythonCode" ? "bg-[#3e423c] text-white" : "bg-[#2d302b] text-[#a3a39a]"
          }`}
        >
          <FileCode className="w-3.5 h-3.5" />
          <span>Python Source Export</span>
        </button>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
        
        {activeTab === "dashboard" ? (
          <>
            {/* WELCOME BANNER PANEL */}
            <div className="bg-[#2d302b] text-[#f2f2eb] rounded-2xl p-6 sm:p-8 relative overflow-hidden shadow-sm border border-[#3e423c]">
              <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-[#3e423c] rounded-full opacity-30"></div>
              <div className="absolute -right-10 -top-10 w-40 h-40 bg-[#3e423c] rounded-full opacity-30"></div>
              
              <div className="relative max-w-2xl space-y-3">
                <span className="inline-flex px-2.5 py-1 bg-[#8a9a5b]/10 border border-[#8a9a5b]/20 text-[#8a9a5b] rounded-full text-xs font-semibold">
                  QC Verification Campaign Hub
                </span>
                <h2 className="text-2xl sm:text-3xl font-serif italic tracking-tight text-[#f2f2eb]">
                  Software Developer in Test (SDET) Portfolio
                </h2>
                <p className="text-[#a3a39a] text-sm leading-relaxed">
                  Welcome to my live full-stack testing portfolio! Below is a dynamic test run dashboard linked to a real persisted server-side storage schema mimicking a local SQLite file structure.
                </p>
                <div className="pt-2 flex flex-wrap gap-2.5">
                  <button 
                    onClick={() => setIsSetupOpen(true)}
                    className="px-4 py-2 bg-[#8a9a5b] hover:bg-[#7a8a4f] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm shadow-[#8a9a5b]/10"
                  >
                    <span>Read Windows Setup Guide (py)</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                  <button 
                    onClick={() => setActiveTab("pythonCode")}
                    className="px-4 py-2 bg-[#3e423c] hover:bg-[#4d524b] text-[#f2f2eb] rounded-xl text-xs font-semibold border border-[#3e423c] transition cursor-pointer"
                  >
                    View Python FastAPI Backend Files
                  </button>
                </div>
              </div>
            </div>

            {/* METRICS ROW COUNTERS */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              
              <div className="bg-white p-5 rounded-2xl border border-[#ecece6] shadow-sm flex flex-col justify-between" id="metric-total">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs uppercase tracking-widest text-[#a3a39a] mb-1 font-semibold">Total Scenarios</span>
                  <div className="p-2 bg-[#fcfaf7] text-[#4a4a40] rounded-xl border border-[#ecece6]">
                    <Database className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <h3 className="text-4xl font-serif text-[#2d302b] select-all">{totalCount}</h3>
                  <p className="text-[11px] text-[#828276] mt-1">Covering 5 core modules</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border-l-4 border-l-[#8a9a5b] border border-[#ecece6] shadow-sm flex flex-col justify-between" id="metric-passed">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs uppercase tracking-widest text-[#8a9a5b] mb-1 font-semibold">PASSED</span>
                  <div className="p-2 bg-[#8a9a5b]/10 text-[#8a9a5b] rounded-xl">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <h3 className="text-4xl font-serif text-[#2d302b] select-all">{passedCount}</h3>
                  <p className="text-[11px] text-[#828276] mt-1">Verification success</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border-l-4 border-l-[#b36754] border border-[#ecece6] shadow-sm flex flex-col justify-between" id="metric-failed">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs uppercase tracking-widest text-[#b36754] mb-1 font-semibold">FAILED</span>
                  <div className="p-2 bg-[#b36754]/10 text-[#b36754] rounded-xl">
                    <XCircle className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <h3 className="text-4xl font-serif text-[#2d302b] select-all">{failedCount}</h3>
                  <p className="text-[11px] text-[#828276] mt-1">Regression defects</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border-l-4 border-l-[#c4a484] border border-[#ecece6] shadow-sm flex flex-col justify-between" id="metric-skipped">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs uppercase tracking-widest text-[#c4a484] mb-1 font-semibold">SKIPPED</span>
                  <div className="p-2 bg-[#c4a484]/10 text-[#c4a484] rounded-xl">
                    <HelpCircle className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <h3 className="text-4xl font-serif text-[#2d302b] select-all">{skippedCount}</h3>
                  <p className="text-[11px] text-[#828276] mt-1">Pending setup triggers</p>
                </div>
              </div>

              {/* Progress pass metrics */}
              <div className="bg-white p-5 rounded-2xl border-l-4 border-l-[#8a9a5b] border border-[#ecece6] shadow-sm flex flex-col justify-between col-span-2 lg:col-span-1" id="metric-rate">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs uppercase tracking-widest text-[#8a9a5b] mb-1 font-semibold">Core Pass Rate</span>
                  <div className="p-2 bg-[#8a9a5b]/10 text-[#8a9a5b] rounded-xl">
                    <Percent className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <h3 className="text-4xl font-serif text-[#2d302b] select-all">{passPercentage}%</h3>
                  
                  {/* Progress bar container */}
                  <div className="w-full bg-[#f2f2eb] h-2 rounded-full mt-2 overflow-hidden border border-[#ecece6]">
                    <div 
                      className="bg-[#8a9a5b] h-full rounded-full transition-all duration-500" 
                      style={{ width: `${passPercentage}%` }}
                    ></div>
                  </div>
                </div>
              </div>

            </div>

            {/* FILTER SEARCH CMD CONTROLLER BAR */}
            <div className="bg-white p-4 rounded-xl border border-[#ecece6] shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
              
              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
                <span className="text-[10px] font-bold text-[#a3a39a] uppercase tracking-widest hidden lg:inline mr-2">Filter state:</span>
                {["All", "Pass", "Fail", "Skip"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      filter === st 
                        ? "bg-[#2d302b] text-[#f2f2eb] shadow-sm" 
                        : "bg-[#f2f2eb] text-[#828276] hover:bg-[#ebebe2] hover:text-[#2d302b]"
                    }`}
                  >
                    {st === "All" ? "All Scenarios" : st}
                  </button>
                ))}
              </div>

              {/* Action query selectors button layout */}
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <div className="relative w-full sm:w-60">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#828276] pointer-events-none">
                    <Search className="w-3.5 h-3.5" />
                  </span>
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8.5 pr-4 py-1.5 bg-[#fcfaf7] border border-[#d1d1ca] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#8a9a5b] focus:border-transparent transition text-[#2d302b]"
                    placeholder="Search titles, steps, description..."
                  />
                </div>

                <button 
                  onClick={generatePDF}
                  className="px-3.5 py-1.8 bg-white border border-[#d1d1ca] hover:bg-[#f2f2eb] text-[#2d302b] font-semibold rounded-xl text-xs transition flex items-center gap-1.5 cursor-pointer hover:shadow-sm"
                  title="Download PDF layout report of cases list"
                >
                  <Download className="w-3.5 h-3.5 text-[#4a4a40]" />
                  <span className="hidden md:inline">Download PDF</span>
                </button>

                <button 
                  onClick={openFormForAdd}
                  className="px-3.5 py-1.8 bg-[#8a9a5b] hover:bg-[#7a8a4f] text-white font-semibold rounded-xl text-xs transition flex items-center gap-1.5 cursor-pointer shadow-sm shadow-[#8a9a5b]/20 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Case</span>
                </button>
              </div>

            </div>

            {/* CASES LIST TABLE AREA */}
            <div className="bg-white rounded-2xl border border-[#ecece6] overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#fafaf7] border-b border-[#f2f2eb]">
                      <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-[#a3a39a] w-24 font-mono">ID</th>
                      <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-[#a3a39a]">Scenario Name / Details</th>
                      <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-[#a3a39a] w-32">Module</th>
                      <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-[#a3a39a] w-28">Status</th>
                      <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-[#a3a39a] w-24 text-right">Time</th>
                      <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-[#a3a39a] w-32 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ecece6] text-sm">
                    {filteredTestCases.length > 0 ? (
                      filteredTestCases.map((tc) => {
                        let statusColor = "bg-slate-100 text-slate-700 border-slate-200";
                        if (tc.status === "Pass") {
                          statusColor = "bg-[#e8f5e9] border border-[#c8e6c9] text-[#2e7d32]";
                        } else if (tc.status === "Fail") {
                          statusColor = "bg-[#fbe9e7] border border-[#ffccbc] text-[#c62828]";
                        } else if (tc.status === "Skip") {
                          statusColor = "bg-[#fff8e1] border border-[#ffe082] text-[#f57f17]";
                        }

                        return (
                          <React.Fragment key={tc.id}>
                            <tr className="hover:bg-[#fcfaf7] transition">
                              
                              <td className="px-6 py-4.5 whitespace-nowrap text-xs font-mono font-semibold text-[#828276]">
                                {tc.id.startsWith("tc-") ? tc.id.toUpperCase() : `TC-${tc.id}`}
                              </td>

                              <td className="px-6 py-4.5">
                                <div className="text-xs font-bold text-[#2d302b] leading-tight">
                                  {tc.title}
                                </div>
                                {tc.description && (
                                  <p className="text-[11px] text-[#828276] mt-1 line-clamp-1 leading-normal max-w-lg">
                                    {tc.description}
                                  </p>
                                )}
                              </td>

                              <td className="px-6 py-4.5 whitespace-nowrap">
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-[#f2f2eb] text-[#4a4a40] border border-[#d1d1ca] uppercase tracking-widest font-mono">
                                  {tc.module}
                                </span>
                              </td>

                              <td className="px-6 py-4.5 whitespace-nowrap">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${statusColor}`}>
                                  {tc.status === "Pass" && <CheckCircle2 className="w-3.5 h-3.5 text-[#2e7d32]" />}
                                  {tc.status === "Fail" && <XCircle className="w-3.5 h-3.5 text-[#c62828]" />}
                                  {tc.status === "Skip" && <HelpCircle className="w-3.5 h-3.5 text-[#f57f17]" />}
                                  <span>{tc.status}</span>
                                </span>
                              </td>

                              <td className="px-6 py-4.5 whitespace-nowrap text-right text-xs font-mono text-[#828276]">
                                {tc.executionTime ? `${tc.executionTime} ms` : "--"}
                              </td>

                              <td className="px-6 py-4.5 whitespace-nowrap text-center space-x-1.5">
                                <button 
                                  onClick={() => openFormForEdit(tc)}
                                  className="px-2.5 py-1 text-[11px] font-semibold bg-white border border-[#d1d1ca] text-[#c4a484] hover:text-[#b49070] hover:underline rounded-lg cursor-pointer transition shadow-sm"
                                >
                                  Edit
                                </button>
                                <button 
                                  onClick={() => handleDeleteCase(tc.id)}
                                  className="px-2.5 py-1 text-[11px] font-semibold bg-white border border-[#ffccbc] text-[#b36754] hover:text-[#9d5a49] hover:underline rounded-lg cursor-pointer transition shadow-sm"
                                >
                                  Delete
                                </button>
                              </td>

                            </tr>

                            {/* STEPS RUN DETAIL EXPANSION ACCORDION ROW */}
                            <tr>
                              <td colSpan={6} className="bg-[#fafaf7] px-6 py-2.5 border-t border-b border-dashed border-[#ecece6]">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-[#4a4a40] py-1 leading-normal">
                                  
                                  <div>
                                    <span className="block text-[10px] font-bold text-[#a3a39a] uppercase tracking-wider mb-1 font-mono">Replication Steps:</span>
                                    <pre className="bg-white border border-[#ecece6] rounded-lg p-2 font-mono text-[9px] text-[#4a4a40] overflow-x-auto whitespace-pre-wrap max-h-24">
                                      {tc.steps || "No reproduction steps written yet."}
                                    </pre>
                                  </div>

                                  <div>
                                    <span className="block text-[10px] font-bold text-[#a3a39a] uppercase tracking-wider mb-1 font-mono">Expected Result Outcome:</span>
                                    <p className="bg-white border border-[#ecece6] rounded-lg p-2 font-medium text-[10px] text-[#2d302b] min-h-[46px]">
                                      {tc.expectedResult || "No expected behavior registered."}
                                    </p>
                                  </div>

                                  <div>
                                    <span className="block text-[10px] font-bold text-[#a3a39a] uppercase tracking-wider mb-1 font-mono">Actual Result Received:</span>
                                    <p className={`border rounded-lg p-2 font-medium text-[10px] min-h-[46px] ${
                                      tc.status === "Pass" ? "bg-[#e8f5e9]/50 border-[#c8e6c9] text-[#2e7d32]" :
                                      tc.status === "Fail" ? "bg-[#fbe9e7]/50 border-[#ffccbc] text-[#c62828]" : "bg-white border-[#ecece6] text-[#4a4a40]"
                                    }`}>
                                      {tc.actualResult || "No actual behavior registered."}
                                    </p>
                                  </div>

                                </div>
                              </td>
                            </tr>
                          </React.Fragment>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="p-12 text-center text-[#828276]">
                          <AlertTriangle className="w-8 h-8 text-[#c4a484] mx-auto mb-2" />
                          <p className="text-xs font-semibold">No test cases match filter criteria.</p>
                          <p className="text-[11px] text-[#828276]">Try choosing 'All Cases' or inputting another query phrase.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          /* EMBEDDED PYTHON SOURCE EXPANSION CODES EXPLORERVIEW */
          <div className="bg-white rounded-2xl border border-[#ecece6] shadow-sm overflow-hidden flex flex-col lg:flex-row min-h-[500px]">
            
            {/* Sidebar Folder Explorer tree code */}
            <div className="w-full lg:w-72 bg-[#2d302b] border-r border-[#3e423c] p-4 shrink-0 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-white pb-4 mb-4 border-b border-[#3e423c]">
                  <Folder className="w-4 h-4 text-[#c4a484] fill-[#c4a484]" />
                  <span className="font-bold text-xs uppercase tracking-wider text-[#f2f2eb]">FastAPI Project Folder</span>
                </div>
                
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-[#a3a39a] uppercase tracking-widest pl-1">
                    <ChevronRight className="w-3 h-3 text-[#a3a39a] rotate-90" />
                    <span>root_project/</span>
                  </div>

                  <div className="pl-4 space-y-1">
                    {/* main.py trigger */}
                    <button 
                      onClick={() => setSelectedPythonFile("main.py")}
                      className={`w-full text-left cursor-pointer px-3 py-2 rounded-lg text-xs font-mono font-medium flex items-center gap-2 transition ${
                        selectedPythonFile === "main.py" 
                          ? "bg-[#3e423c] text-white" 
                          : "text-[#a3a39a] hover:bg-[#3e423c]/50 hover:text-white"
                      }`}
                    >
                      <FileCode className="w-3.5 h-3.5 text-blue-300" />
                      <span>main.py</span>
                    </button>

                    {/* requirements.txt trigger */}
                    <button 
                      onClick={() => setSelectedPythonFile("requirements.txt")}
                      className={`w-full text-left cursor-pointer px-3 py-2 rounded-lg text-xs font-mono font-medium flex items-center gap-2 transition ${
                        selectedPythonFile === "requirements.txt" 
                          ? "bg-[#3e423c] text-white" 
                          : "text-[#a3a39a] hover:bg-[#3e423c]/50 hover:text-white"
                      }`}
                    >
                      <Terminal className="w-3.5 h-3.5 text-orange-300" />
                      <span>requirements.txt</span>
                    </button>

                    {/* README_WINDOWS.md trigger */}
                    <button 
                      onClick={() => setSelectedPythonFile("README_WINDOWS.md")}
                      className={`w-full text-left cursor-pointer px-3 py-2 rounded-lg text-xs font-mono font-medium flex items-center gap-2 transition ${
                        selectedPythonFile === "README_WINDOWS.md" 
                          ? "bg-[#3e423c] text-white" 
                          : "text-[#a3a39a] hover:bg-[#3e423c]/50 hover:text-white"
                      }`}
                    >
                      <HelpCircle className="w-3.5 h-3.5 text-[#8a9a5b]" />
                      <span>README_WINDOWS.md</span>
                    </button>

                    {/* Templates subdirectory */}
                    <div className="pt-2 pl-1 space-y-1">
                      <div className="flex items-center gap-1 text-[10px] font-bold text-[#a3a39a] uppercase tracking-widest">
                        <ChevronRight className="w-2.5 h-2.5 rotate-90" />
                        <span>templates/</span>
                      </div>
                      
                      <button 
                        onClick={() => setSelectedPythonFile("templates/index.html")}
                        className={`w-full text-left cursor-pointer px-3 py-2 rounded-lg text-xs font-mono font-medium flex items-center gap-2 transition ${
                          selectedPythonFile === "templates/index.html" 
                            ? "bg-[#3e423c] text-white" 
                            : "text-[#a3a39a] hover:bg-[#3e423c]/50 hover:text-white"
                        }`}
                      >
                        <FileCode className="w-3.5 h-3.5 text-amber-500" />
                        <span>index.html</span>
                      </button>
                    </div>

                  </div>
                </div>
              </div>

              {/* Sidebar footer badge */}
              <div className="pt-4 border-t border-[#3e423c] text-[10px] text-[#a3a39a]">
                <p>Fully compliant layout</p>
                <p className="mt-1">SQLite auto-creation included</p>
              </div>
            </div>

            {/* Code Content Editor Area */}
            <div className="flex-1 bg-[#1a1c19] flex flex-col justify-between">
              
              <div className="p-4 bg-[#212320] border-b border-[#3e423c] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-stone-750"></span>
                  <span className="text-xs text-[#f2f2eb] font-mono font-bold select-all">
                    {selectedPythonFile || "No item selected"}
                  </span>
                </div>

                {selectedPythonFile && (
                  <button
                    onClick={() => copyToClipboard(selectedPythonFile, pythonSources[selectedPythonFile] || "")}
                    className="px-3 py-1.5 bg-[#3e423c] hover:bg-[#4d524b] text-white text-xs font-semibold rounded-lg transition flex items-center gap-1.5 cursor-pointer border border-[#3e423c]"
                  >
                    {copiedFileName === selectedPythonFile ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#8a9a5b]" />
                        <span className="text-[#8a9a5b]">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="flex-1 p-6 overflow-auto max-h-[550px] font-mono text-xs text-[#f2f2eb] leading-relaxed block whitespace-pre">
                {selectedPythonFile ? (
                  pythonSources[selectedPythonFile] || "# File empty or failed to load on active path"
                ) : (
                  <p className="text-[#a3a39a] italic">Please select a file on the explorer diagram to read.</p>
                )}
              </div>

            </div>

          </div>
        )}

      </main>

      {/* FOOTER BAR */}
      <footer className="bg-[#2d302b] text-[#a3a39a] text-xs py-8 border-t border-[#3e423c] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#8a9a5b] animate-pulse" />
            <div>
              <span className="font-bold text-white select-all">Full-Stack QA Software Portfolio Dashboard</span>
              <p className="text-[#a3a39a] mt-1">Simulating SQLite databases seamlessly through Express JSON routing API</p>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-4 text-[#a3a39a]">
            <button onClick={() => setIsSetupOpen(true)} className="hover:text-white transition font-semibold cursor-pointer">
              Windows Setup Instructions
            </button>
            <span className="text-[#4d524b]">|</span>
            <button onClick={() => setActiveTab("pythonCode")} className="hover:text-white transition font-semibold">
              Read Python Code files
            </button>
            <span className="text-[#4d524b]">|</span>
            <span className="text-[#a3a39a]">&copy; 2026 Admin Campaign</span>
          </div>
        </div>
      </footer>


      {/* MODAL: WINDOWS SETUP GUIDE DIALOG */}
      <AnimatePresence>
        {isSetupOpen && (
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#fcfaf7] rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-[#ecece6]"
            >
              <div className="p-6 border-b border-[#ecece6] flex items-center justify-between bg-[#2d302b] text-white shadow-sm">
                <div className="flex items-center gap-2.5">
                  <Laptop className="w-5 h-5 text-[#8a9a5b]" />
                  <div>
                    <h3 className="text-base font-bold text-white leading-tight">Windows Beginner Setup Instructions</h3>
                    <p className="text-xs text-[#a3a39a] mt-0.5">Learn how to configure and run this source code locally using `py` launcher</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsSetupOpen(false)} 
                  className="p-1 px-2 text-[#a3a39a] hover:text-white hover:bg-[#3e423c] rounded-lg text-xs cursor-pointer font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 space-y-6 text-sm leading-normal text-[#4a4a40]">
                <div className="space-y-1.5">
                  <h4 className="font-bold uppercase tracking-widest text-[10px] text-[#8a9a5b] font-sans">1. Setup Python interpreter</h4>
                  <p className="text-xs text-[#828276] leading-normal pl-3">
                    Ensure Python is ready on Windows by downloading the installers from <a href="https://python.org" target="_blank" className="text-[#8a9a5b] font-semibold hover:underline">python.org</a>. Make sure you check <strong>"Add python.exe to PATH"</strong> before initiating installation.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold uppercase tracking-widest text-[10px] text-[#8a9a5b] font-sans">2. Execute Launcher Step-By-Step Commands</h4>
                  
                  <div className="space-y-3 pl-3">
                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-[#2d302b] block">A. Open Command Prompt and navigate context:</span>
                      <pre className="bg-[#fafaf7] border border-[#ecece6] rounded-lg p-2.5 font-mono text-[10px] text-[#4a4a40] overflow-x-auto">
                        cd PATH_TO_EXTRACTED_ARCHIVE_FOLDER
                      </pre>
                    </div>

                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-[#2d302b] block">B. Build your Virtual Sandbox Environment:</span>
                      <pre className="bg-[#fafaf7] border border-[#ecece6] rounded-lg p-2.5 font-mono text-[10px] text-[#4a4a40] overflow-x-auto">
                        py -m venv venv
                      </pre>
                    </div>

                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-[#2d302b] block">C. Activate the Environment shell:</span>
                      <pre className="bg-[#fafaf7] border border-[#ecece6] rounded-lg p-2.5 font-mono text-[10px] text-[#4a4a40] overflow-x-auto">
                        venv\Scripts\activate
                      </pre>
                    </div>

                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-[#2d302b] block">D. Install Python Packages via Manifest:</span>
                      <pre className="bg-[#fafaf7] border border-[#ecece6] rounded-lg p-2.5 font-mono text-[10px] text-[#4a4a40] overflow-x-auto">
                        py -m pip install -r requirements.txt
                      </pre>
                    </div>

                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-[#2d302b] block">E. Start the FastAPI uvicorn pipeline:</span>
                      <pre className="bg-[#fafaf7] border border-[#ecece6] rounded-lg p-2.5 font-mono text-[10px] text-[#4a4a40]">
                        py -m uvicorn main:app --reload --port 8000
                      </pre>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-[#e8f5e9]/50 rounded-xl border border-[#c8e6c9] text-xs text-[#2e7d32] flex items-start gap-2.5 leading-normal">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#2e7d32]" />
                  <div>
                    <strong className="font-bold">Execution verification:</strong> Navigate your browser to <a href="http://127.0.0.1:8000" target="_blank" className="font-semibold underline">http://127.0.0.1:8000</a> to interact with the local application, reading weaved SQLite files seamlessly!
                  </div>
                </div>
              </div>

              <div className="p-4 bg-[#fafaf7] border-t border-[#ecece6] flex justify-end gap-2">
                <button 
                  onClick={() => setIsSetupOpen(false)}
                  className="px-4.5 py-2 bg-[#8a9a5b] hover:bg-[#7a8a4f] text-white font-bold text-xs rounded-lg transition cursor-pointer shadow-sm shadow-[#8a9a5b]/10"
                >
                  Close Instructions
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>


      {/* MODAL: ADD / EDIT DIALOG CARD */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#fcfaf7] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#ecece6]"
            >
              <div className="p-6 border-b border-[#ecece6] flex items-center justify-between bg-[#fafaf7]">
                <div>
                  <h3 id="form-modal-title" className="text-base font-bold text-[#2d302b] font-sans">
                    {editingCase ? "Modify Test Case Scenario" : "Add Test Case"}
                  </h3>
                  <p className="text-xs text-[#828276] mt-0.5">
                    Configure your test specification to submit inside SQLite database records
                  </p>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)} 
                  className="p-1 px-2.5 rounded-lg text-[#a3a39a] hover:text-[#2d302b] hover:bg-[#ecece6] transition text-sm cursor-pointer font-bold"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveTestCase} className="p-6 space-y-4">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#828276] mb-1.5">Scenario Title *</label>
                    <input 
                      type="text" 
                      required 
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="e.g. Verify checkout limits with empty bag"
                      className="w-full px-4 py-2.5 bg-white border border-[#d1d1ca] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#8a9a5b] focus:border-transparent transition text-[#2d302b]"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#828276] mb-1.5">Target Module *</label>
                    <select 
                      value={formModule}
                      onChange={(e) => setFormModule(e.target.value)}
                      required
                      className="w-full px-4 py-2.5 bg-white border border-[#d1d1ca] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#8a9a5b] focus:border-transparent transition text-[#2d302b]"
                    >
                      <option value="Authentication">Authentication</option>
                      <option value="Cart">Cart</option>
                      <option value="Payment">Payment</option>
                      <option value="Search">Search</option>
                      <option value="Security">Security</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#828276] mb-1.5">Description Summary</label>
                  <textarea 
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    rows={2} 
                    placeholder="Provide a summary of the test scope..."
                    className="w-full px-4 py-2.5 bg-white border border-[#d1d1ca] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#8a9a5b] focus:border-transparent transition text-[#2d302b]"
                  ></textarea>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#828276] mb-1.5">Result Status *</label>
                    <select 
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as 'Pass' | 'Fail' | 'Skip')}
                      required
                      className="w-full px-4 py-2.5 bg-white border border-[#d1d1ca] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#8a9a5b] focus:border-transparent transition text-[#2d302b]"
                    >
                      <option value="Pass">Pass</option>
                      <option value="Fail">Fail</option>
                      <option value="Skip">Skip</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#828276] mb-1.5">Execution Time (ms)</label>
                    <input 
                      type="number" 
                      value={formExecutionTime}
                      onChange={(e) => setFormExecutionTime(e.target.value)}
                      placeholder="150"
                      className="w-full px-4 py-2.5 bg-white border border-[#d1d1ca] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#8a9a5b] focus:border-transparent transition text-[#2d302b]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#828276] mb-1.5">Date Executed</label>
                    <input 
                      type="date" 
                      value={formDateRun}
                      onChange={(e) => setFormDateRun(e.target.value)}
                      className="w-full px-4 py-2 bg-white border border-[#d1d1ca] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#8a9a5b] focus:border-transparent transition text-[#2d302b]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#828276] mb-1.5">Reproduction Steps To Replicate</label>
                  <textarea 
                    value={formSteps}
                    onChange={(e) => setFormSteps(e.target.value)}
                    rows={3} 
                    placeholder="1. Navigate to /checkout&#10;2. Input shipping parameters&#10;3. Tap submit triggers validation warning"
                    className="w-full px-4 py-2.5 bg-white border border-[#d1d1ca] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#8a9a5b] focus:border-transparent transition text-[#2d302b] font-mono"
                  ></textarea>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#828276] mb-1.5">Expected Result Outcome</label>
                    <input 
                      type="text" 
                      value={formExpected}
                      onChange={(e) => setFormExpected(e.target.value)}
                      placeholder="e.g. Proper validation error alerts trigger"
                      className="w-full px-4 py-2.5 bg-white border border-[#d1d1ca] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#8a9a5b] focus:border-transparent transition text-[#2d302b]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#828276] mb-1.5">Actual Result Received</label>
                    <input 
                      type="text" 
                      value={formActual}
                      onChange={(e) => setFormActual(e.target.value)}
                      placeholder="e.g. Verification message loaded on screen"
                      className="w-full px-4 py-2.5 bg-white border border-[#d1d1ca] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#8a9a5b] focus:border-transparent transition text-[#2d302b]"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-[#ecece6] flex items-center justify-end gap-3">
                  <button 
                    type="button" 
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 bg-[#f2f2eb] hover:bg-[#ebebe2] text-[#4a4a40] text-xs font-semibold rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="px-5 py-2 bg-[#8a9a5b] hover:bg-[#7a8a4f] text-white text-xs font-semibold rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-sm shadow-[#8a9a5b]/10"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Test Case</span>
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
