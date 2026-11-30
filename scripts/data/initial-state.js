export function createInitialState() {
  return {
    schemaVersion: '1.1.0',
    tenantId: 'inst_default',
    auth: {
      authenticated: false,
      currentUserName: 'Administrator',
      institutionalEmail: ''
    },
    institution: {
      id: 'inst_default',
      name: 'LUCENT Workspace',
      code: 'INST-001',
      type: 'Institutional Management Platform',
      logoDataUrl: '',
      address: '',
      city: '',
      state: '',
      postalCode: '',
      country: '',
      email: 'office@example.test',
      phone: '',
      website: '',
      motto: 'Clarity Through Intelligence.'
    },
    demoLoaded: false,
    settings: {
      gradingRules: [
        { grade: 'A+', minPct: 90, maxPct: 100, points: 10, remark: 'Distinction' },
        { grade: 'A', minPct: 80, maxPct: 89.99, points: 9, remark: 'Excellent' },
        { grade: 'B', minPct: 70, maxPct: 79.99, points: 8, remark: 'Very Good' },
        { grade: 'C', minPct: 60, maxPct: 69.99, points: 7, remark: 'Good' },
        { grade: 'D', minPct: 50, maxPct: 59.99, points: 6, remark: 'Satisfactory' },
        { grade: 'E', minPct: 40, maxPct: 49.99, points: 5, remark: 'Pass' },
        { grade: 'F', minPct: 0, maxPct: 39.99, points: 0, remark: 'Fail' }
      ],
      attendanceRules: {
        minimumPercentage: 75,
        lateCountsAsPresent: true,
        lateWeight: 0.75
      },
      payrollRules: {
        currencySymbol: '₹',
        currencyCode: 'INR',
        defaultPayDay: 1
      },
      documentTemplates: {
        idCardShowPhoto: true,
        idCardShowGuardian: true,
        idCardFooterNote: 'Valid for active academic session only.',
        marksheetHeaderNote: 'Official Statement of Marks',
        marksheetFooterNote: 'Controller of Examinations'
      }
    },
    academicConfig: {
      departments: [],
      courses: [],
      academicLevels: [],
      classes: [],
      sections: [],
      batches: [],
      semesters: [],
      subjects: [],
      examTypes: [],
      employeeDepartments: [],
      designations: [],
      courseDocumentRequirements: []
    },
    academicYears: [],
    academicCalendar: [],
    admissions: [],
    students: [],
    faculty: [],
    facultyAssignments: [],
    staff: [],
    attendanceRecords: [],
    employeeAttendance: [],
    examinations: [],
    marksRecords: [],
    uploadedMarksheets: [],
    salaryStructures: [],
    payrollRecords: [],
    clubs: [],
    clubMemberships: [],
    mailTemplates: [
      {
        id: 'tpl_general',
        name: 'General Institutional Notice',
        subject: 'Institutional Notice: [Topic]',
        body: 'Dear Recipients,\n\nPlease be informed regarding the upcoming institutional schedule.\n\nRegards,\nAdministration Office'
      },
      {
        id: 'tpl_exam',
        name: 'Examination Schedule Advisory',
        subject: 'Examination Schedule & Guidelines',
        body: 'Dear Students and Faculty,\n\nThe examination timetable has been published in LUCENT. Please review subject dates and reporting requirements.\n\nRegards,\nExamination Cell'
      },
      {
        id: 'tpl_club',
        name: 'Club & Society Announcement',
        subject: 'Club Activity Update',
        body: 'Dear Members,\n\nYou are invited to attend the upcoming club session. Please confirm your participation with your club secretary.\n\nRegards,\nClubs & Societies Office'
      }
    ],
    mailDrafts: [],
    mailHistory: [],
    activityLog: []
  };
}
