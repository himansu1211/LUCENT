# LUCENT — Clarity Through Intelligence.

**Category:** Institutional Management Platform (School & College Management ERP)  
**Brand Motto:** Clarity Through Intelligence.  
**Design System:** Graphite (`#263238`) & Teal (`#147D82`)

## Overview
Phase 1 delivers a complete, modular, client-side frontend prototype of all **14 LUCENT ERP modules** using HTML5, CSS3, Vanilla JavaScript (ES6+), Chart.js, and Lucide Icons.

### Implemented Modules
1. **Dashboard** (`js/modules/dashboard.js`) — Live derived KPIs, Chart.js analytics, recent admissions, upcoming exams, activity feed, and quick actions.
2. **Students** (`js/modules/students.js`) — Registration, searchable/filterable directory, tabbed student profile, academic enrollment history, attendance, marksheets, documents/certificates, and printable ID card.
3. **Admissions** (`js/modules/admissions.js`) — Application forms, document upload/preview, approval workflow that automatically creates Student records.
4. **Academic Years** (`js/modules/academicYears.js`) — Create/activate/archive sessions, inspect historical enrollments, and promote students while preserving past enrollment history.
5. **Academic Configuration** (`js/modules/academicConfig.js`) — Starts completely empty by design (no hardcoded school/college structure). Supports Departments, Courses, Academic Levels, Classes, Sections, Batches, Semesters, Subjects, Exam Types, Employee Departments, and Designations.
6. **Examinations & Marksheets** (`js/modules/examinations.js`) — Exam creation, subject-wise marks entry with edit audit history, automatic grading/pass-fail, printable marksheets, and separate uploaded external marksheet attachments.
7. **Attendance** (`js/modules/attendance.js`) — Daily, class-wise, section-wise, and subject-wise marking, edit log, monthly & overall percentages, and low-attendance alerts.
8. **Faculty** (`js/modules/faculty.js`) — Faculty directory, qualifications, subject/class/section assignments, leave records, and salary link.
9. **Staff** (`js/modules/staff.js`) — Non-teaching staff directory separated from faculty, categories, designations, leave records, and salary link.
10. **Payroll & Salary** (`js/modules/payroll.js`) — Individual salary structures (basic, allowances, deductions), independent per-employee per-month Paid/Pending tracking, and printable salary slips.
11. **Clubs & Societies** (`js/modules/clubs.js`) — Starts empty by default; unlimited clubs with officer roles and memberships linked to existing Students, Faculty, and Staff.
12. **Mail & Communications** (`js/modules/mail.js`) — Multi-category selection (Students, Faculty, Staff, Clubs & Members) in one unified recipient preview with deduplication, invalid/missing email detection, exclusions, templates, drafts, schedule config, and simulated sending.
13. **Reports & Analytics** (`js/modules/reports.js`) — Institutional reports across 10 categories with CSV export and printing.
14. **Institution Settings** (`js/modules/settings.js`) — Institution profile, logo upload, grading rules, attendance thresholds, payroll currency, document templates, and optional sample institution loader.

## Running Locally
Because LUCENT uses native ES6+ modules (`<script type="module">`), serve the directory over HTTP:

```bash
python -m http.server 4173
```
Then open `http://localhost:4173/index.html`.

## Phase 1 Boundaries
- **In-memory only:** Changes are held temporarily in memory and reset on refresh.
- **No Backend:** Scheduled for Future.
- **No login/authentication:** Scheduled for Future.

