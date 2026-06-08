export interface TestCase {
  id: string;
  title: string;
  description: string;
  module: string; // Authentication, Cart, Payment, Search, Security
  status: 'Pass' | 'Fail' | 'Skip';
  steps: string;
  expectedResult: string;
  actualResult: string;
  executionTime: number; // in ms
  dateRun: string; // YYYY-MM-DD
}

export interface Stats {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  passRate: number;
}
