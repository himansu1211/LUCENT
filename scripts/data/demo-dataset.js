export function createDemoDataset() {
  const tenantId = 'inst_default';
  const now = new Date().toISOString();

  return {
    schemaVersion: '1.1.0',
    tenantId,
    auth: {
      authenticated: false,
      currentUserName: 'Administrator',
      institutionalEmail: ''
    },
    institution: {
      id: tenantId,
      name: 'Quad AI School of Technology',
      code: 'QAST-BLR',
      type: 'Higher Education & Technology Institute',
      logoDataUrl: '',
      address: '27th Main, HSR Layout',
      city: 'Bangalore',
      state: 'Karnataka',
      postalCode: '560102',
      country: 'India',
      email: 'office@example.test',
      phone: '+91 80 4120 8800',
      website: 'https://example.test',
      motto: 'Clarity Through Intelligence.'
    },
    demoLoaded: true,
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
        idCardFooterNote: 'Quad AI School of Technology — Student ID',
        marksheetHeaderNote: 'Official Statement of Marks',
        marksheetFooterNote: 'Controller of Examinations'
      }
    },
    academicYears: [
      { id: 'ay_2025', name: '2025–2026', startDate: '2025-08-01', endDate: '2026-05-31', status: 'archived', notes: 'Completed session' },
      { id: 'ay_2026', name: '2026–2027', startDate: '2026-08-01', endDate: '2027-05-31', status: 'active', notes: 'Current academic session' }
    ],
    academicCalendar: [
      { id: 'cal_winter_break', title: 'Winter Recess', type: 'Holiday', academicYearId: 'ay_2026', startDate: '2026-12-24', endDate: '2027-01-02', description: 'Institution-wide winter break.' },
      { id: 'cal_spring_term', title: 'Spring Term Begins', type: 'Term', academicYearId: 'ay_2026', startDate: '2027-01-04', endDate: '2027-04-30', description: 'Teaching period for the spring term.' },
      { id: 'cal_foundation_day', title: 'Foundation Day', type: 'Event', academicYearId: 'ay_2026', startDate: '2027-02-12', endDate: '2027-02-12', description: 'Annual campus celebration.' },
      { id: 'cal_final_exam', title: 'End-Semester Examinations', type: 'Examination', academicYearId: 'ay_2026', startDate: '2027-05-03', endDate: '2027-05-14', description: 'Final assessment period.' }
    ],
    academicConfig: {
      departments: [
        { id: 'dept_cse', code: 'CSE-AI', name: 'Computer Science & AI', status: 'active' },
        { id: 'dept_bba', code: 'MGT-AI', name: 'Management & AI', status: 'active' }
      ],
      courses: [
        { id: 'crs_btech', code: 'BTech-AIML', name: 'BTech CSE (AI ML)', departmentId: 'dept_cse', status: 'active' },
        { id: 'crs_bba', code: 'BBA-AI', name: 'BBA (AI)', departmentId: 'dept_bba', status: 'active' }
      ],
      academicLevels: [
        { id: 'lvl_ug', name: 'Undergraduate', status: 'active' }
      ],
      classes: [
        { id: 'cls_btech_1', name: 'BTech Year 1', courseId: 'crs_btech', levelId: 'lvl_ug', status: 'active' },
        { id: 'cls_bba_1', name: 'BBA Year 1', courseId: 'crs_bba', levelId: 'lvl_ug', status: 'active' }
      ],
      sections: [
        { id: 'sec_a', name: 'Section A', classId: '', status: 'active' },
        { id: 'sec_b', name: 'Section B', classId: '', status: 'active' }
      ],
      batches: [
        { id: 'bat_2026', name: '2026 Cohort', status: 'active' }
      ],
      semesters: [
        { id: 'sem_1', name: 'Semester 1', order: 1, status: 'active' },
        { id: 'sem_2', name: 'Semester 2', order: 2, status: 'active' }
      ],
      subjects: [
        { id: 'sub_ml', code: 'AI101', name: 'Foundations of Machine Learning', departmentId: 'dept_cse', courseId: 'crs_btech', classId: 'cls_btech_1', semesterId: 'sem_1', type: 'Core', status: 'active' },
        { id: 'sub_dsa', code: 'CS102', name: 'Data Structures & Algorithms', departmentId: 'dept_cse', courseId: 'crs_btech', classId: 'cls_btech_1', semesterId: 'sem_1', type: 'Core', status: 'active' },
        { id: 'sub_biz', code: 'BA101', name: 'AI for Business Strategy', departmentId: 'dept_bba', courseId: 'crs_bba', classId: 'cls_bba_1', semesterId: 'sem_1', type: 'Core', status: 'active' },
        { id: 'sub_stat', code: 'BA102', name: 'Applied Statistics', departmentId: 'dept_bba', courseId: 'crs_bba', classId: 'cls_bba_1', semesterId: 'sem_1', type: 'Core', status: 'active' }
      ],
      examTypes: [
        { id: 'ext_mid', name: 'Mid-Term Assessment', weightage: 30, status: 'active' },
        { id: 'ext_fin', name: 'End-Semester Examination', weightage: 70, status: 'active' }
      ],
      employeeDepartments: [
        { id: 'empd_cse', name: 'Computer Science & AI', status: 'active' },
        { id: 'empd_bba', name: 'Management & AI', status: 'active' },
        { id: 'empd_acad', name: 'Academic Success & Curriculum', status: 'active' }
      ],
      designations: [
        { id: 'des_prof', name: 'Faculty Member', category: 'faculty', status: 'active' },
        { id: 'des_counselor', name: 'Academic Counselor and Success Coach', category: 'staff', status: 'active' },
        { id: 'des_arch', name: 'Curriculum Architect', category: 'staff', status: 'active' }
      ],
      courseDocumentRequirements: [
        { id: 'cdr_1', courseId: 'crs_btech', name: '10th Marksheet', enabled: true, required: true },
        { id: 'cdr_2', courseId: 'crs_btech', name: '12th Marksheet', enabled: true, required: true },
        { id: 'cdr_3', courseId: 'crs_bba', name: '10th Marksheet', enabled: true, required: true },
        { id: 'cdr_4', courseId: 'crs_bba', name: '12th Marksheet', enabled: true, required: false }
      ]
    },
    admissions: [
      {
        id: 'adm_101',
        applicationNo: 'ADM-2026-0101',
        academicYearId: 'ay_2026',
        departmentId: 'dept_cse',
        courseId: 'crs_btech',
        classId: 'cls_btech_1',
        sectionId: 'sec_a',
        batchId: 'bat_2026',
        semesterId: 'sem_1',
        applicantName: 'Himansu Kumar Sahu',
        dob: '2007-04-12',
        gender: 'Male',
        email: 'himansu.sahu@example.test',
        phone: '+1 202-555-0101',
        guardianName: 'R. K. Sahu',
        guardianPhone: '+1 202-555-0102',
        guardianRelation: 'Father',
        address: 'Bangalore',
        previousInstitution: 'Example Secondary School',
        previousScore: '91%',
        documents: [],
        courseDocuments: {
          '10th Marksheet': { name: '10th_Marksheet_Alex.pdf', sizeLabel: '210 KB', dataUrl: '' },
          '12th Marksheet': { name: '12th_Marksheet_Alex.pdf', sizeLabel: '245 KB', dataUrl: '' }
        },
        applicationDate: '2026-07-05',
        status: 'approved',
        reviewedDate: '2026-07-10',
        notes: 'Enrolled in BTech CSE (AI ML).',
        linkedStudentId: 'stu_1'
      },
      {
        id: 'adm_102',
        applicationNo: 'ADM-2026-0102',
        academicYearId: 'ay_2026',
        departmentId: 'dept_bba',
        courseId: 'crs_bba',
        classId: 'cls_bba_1',
        sectionId: 'sec_a',
        batchId: 'bat_2026',
        semesterId: 'sem_1',
        applicantName: 'Priya Singh',
        dob: '2007-09-18',
        gender: 'Female',
        email: 'priya.singh@example.test',
        phone: '+1 202-555-0103',
        guardianName: 'Anil Singh',
        guardianPhone: '+1 202-555-0104',
        guardianRelation: 'Father',
        address: 'Bangalore',
        previousInstitution: 'Sample Public School',
        previousScore: '89%',
        documents: [],
        courseDocuments: {
          '10th Marksheet': { name: '10th_Marksheet_Priya.pdf', sizeLabel: '198 KB', dataUrl: '' }
        },
        applicationDate: '2026-07-08',
        status: 'approved',
        reviewedDate: '2026-07-12',
        notes: 'Enrolled in BBA (AI).',
        linkedStudentId: 'stu_7'
      }
    ],
    students: [
      {
        id: 'stu_1', studentCode: 'QAST-2026-001', registrationNo: 'REG-26-001', fullName: 'Himansu Kumar Sahu',
        dob: '2007-04-12', gender: 'Male', bloodGroup: 'O+', email: 'himansu.sahu@example.test', phone: '+1 202-555-0105',
        photoDataUrl: '', guardianName: 'R. K. Sahu', guardianRelation: 'Father', guardianPhone: '+1 202-555-0106',
        guardianEmail: '', address: 'Bangalore, Karnataka', admissionDate: '2026-07-10',
        admissionYearId: 'ay_2026', currentAcademicYearId: 'ay_2026', departmentId: 'dept_cse', courseId: 'crs_btech',
        classId: 'cls_btech_1', sectionId: 'sec_a', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active',
        documents: [], courseDocuments: {}, certificates: [], customFields: [], idCard: null,
        enrollmentHistory: [{ id: 'enr_1', academicYearId: 'ay_2026', departmentId: 'dept_cse', courseId: 'crs_btech', classId: 'cls_btech_1', sectionId: 'sec_a', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active', promotedFromId: '', recordedAt: '2026-07-10' }]
      },
      {
        id: 'stu_2', studentCode: 'QAST-2026-002', registrationNo: 'REG-26-002', fullName: 'Abhijeet Kumar',
        dob: '2007-02-20', gender: 'Male', bloodGroup: 'A+', email: 'abhijeet.kumar@example.test', phone: '+1 202-555-0107',
        photoDataUrl: '', guardianName: 'S. Kumar', guardianRelation: 'Father', guardianPhone: '+1 202-555-0108',
        guardianEmail: '', address: 'Bangalore, Karnataka', admissionDate: '2026-07-10',
        admissionYearId: 'ay_2026', currentAcademicYearId: 'ay_2026', departmentId: 'dept_cse', courseId: 'crs_btech',
        classId: 'cls_btech_1', sectionId: 'sec_a', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active',
        documents: [], courseDocuments: {}, certificates: [], customFields: [], idCard: null,
        enrollmentHistory: [{ id: 'enr_2', academicYearId: 'ay_2026', departmentId: 'dept_cse', courseId: 'crs_btech', classId: 'cls_btech_1', sectionId: 'sec_a', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active', promotedFromId: '', recordedAt: '2026-07-10' }]
      },
      {
        id: 'stu_3', studentCode: 'QAST-2026-003', registrationNo: 'REG-26-003', fullName: 'Shreeyam Yadav',
        dob: '2007-06-15', gender: 'Male', bloodGroup: 'B+', email: 'shreeyam.yadav@example.test', phone: '+1 202-555-0109',
        photoDataUrl: '', guardianName: 'M. Yadav', guardianRelation: 'Father', guardianPhone: '+1 202-555-0110',
        guardianEmail: '', address: 'Bangalore, Karnataka', admissionDate: '2026-07-11',
        admissionYearId: 'ay_2026', currentAcademicYearId: 'ay_2026', departmentId: 'dept_cse', courseId: 'crs_btech',
        classId: 'cls_btech_1', sectionId: 'sec_a', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active',
        documents: [], courseDocuments: {}, certificates: [], customFields: [], idCard: null,
        enrollmentHistory: [{ id: 'enr_3', academicYearId: 'ay_2026', departmentId: 'dept_cse', courseId: 'crs_btech', classId: 'cls_btech_1', sectionId: 'sec_a', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active', promotedFromId: '', recordedAt: '2026-07-11' }]
      },
      {
        id: 'stu_4', studentCode: 'QAST-2026-004', registrationNo: 'REG-26-004', fullName: 'Abhishek Holagundi',
        dob: '2007-08-03', gender: 'Male', bloodGroup: 'AB+', email: 'abhishek.h@example.test', phone: '+1 202-555-0111',
        photoDataUrl: '', guardianName: 'P. Holagundi', guardianRelation: 'Father', guardianPhone: '+1 202-555-0112',
        guardianEmail: '', address: 'Bangalore, Karnataka', admissionDate: '2026-07-11',
        admissionYearId: 'ay_2026', currentAcademicYearId: 'ay_2026', departmentId: 'dept_cse', courseId: 'crs_btech',
        classId: 'cls_btech_1', sectionId: 'sec_b', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active',
        documents: [], courseDocuments: {}, certificates: [], customFields: [], idCard: null,
        enrollmentHistory: [{ id: 'enr_4', academicYearId: 'ay_2026', departmentId: 'dept_cse', courseId: 'crs_btech', classId: 'cls_btech_1', sectionId: 'sec_b', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active', promotedFromId: '', recordedAt: '2026-07-11' }]
      },
      {
        id: 'stu_5', studentCode: 'QAST-2026-005', registrationNo: 'REG-26-005', fullName: 'Atitosh Narayan',
        dob: '2007-10-21', gender: 'Male', bloodGroup: 'O+', email: 'atitosh.narayan@example.test', phone: '+1 202-555-0113',
        photoDataUrl: '', guardianName: 'V. Narayan', guardianRelation: 'Father', guardianPhone: '+1 202-555-0114',
        guardianEmail: '', address: 'Bangalore, Karnataka', admissionDate: '2026-07-11',
        admissionYearId: 'ay_2026', currentAcademicYearId: 'ay_2026', departmentId: 'dept_cse', courseId: 'crs_btech',
        classId: 'cls_btech_1', sectionId: 'sec_b', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active',
        documents: [], courseDocuments: {}, certificates: [], customFields: [], idCard: null,
        enrollmentHistory: [{ id: 'enr_5', academicYearId: 'ay_2026', departmentId: 'dept_cse', courseId: 'crs_btech', classId: 'cls_btech_1', sectionId: 'sec_b', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active', promotedFromId: '', recordedAt: '2026-07-11' }]
      },
      {
        id: 'stu_6', studentCode: 'QAST-2026-006', registrationNo: 'REG-26-006', fullName: 'Anshuman Palai',
        dob: '2007-05-09', gender: 'Male', bloodGroup: 'B+', email: 'anshuman.palai@example.test', phone: '+1 202-555-0115',
        photoDataUrl: '', guardianName: 'B. Palai', guardianRelation: 'Father', guardianPhone: '+1 202-555-0116',
        guardianEmail: '', address: 'Bangalore, Karnataka', admissionDate: '2026-07-12',
        admissionYearId: 'ay_2026', currentAcademicYearId: 'ay_2026', departmentId: 'dept_bba', courseId: 'crs_bba',
        classId: 'cls_bba_1', sectionId: 'sec_a', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active',
        documents: [], courseDocuments: {}, certificates: [], customFields: [], idCard: null,
        enrollmentHistory: [{ id: 'enr_6', academicYearId: 'ay_2026', departmentId: 'dept_bba', courseId: 'crs_bba', classId: 'cls_bba_1', sectionId: 'sec_a', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active', promotedFromId: '', recordedAt: '2026-07-12' }]
      },
      {
        id: 'stu_7', studentCode: 'QAST-2026-007', registrationNo: 'REG-26-007', fullName: 'Priya Singh',
        dob: '2007-09-18', gender: 'Female', bloodGroup: 'A+', email: 'priya.singh@example.test', phone: '+1 202-555-0117',
        photoDataUrl: '', guardianName: 'Anil Singh', guardianRelation: 'Father', guardianPhone: '+1 202-555-0118',
        guardianEmail: '', address: 'Bangalore, Karnataka', admissionDate: '2026-07-12',
        admissionYearId: 'ay_2026', currentAcademicYearId: 'ay_2026', departmentId: 'dept_bba', courseId: 'crs_bba',
        classId: 'cls_bba_1', sectionId: 'sec_a', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active',
        documents: [], courseDocuments: {}, certificates: [], customFields: [], idCard: null,
        enrollmentHistory: [{ id: 'enr_7', academicYearId: 'ay_2026', departmentId: 'dept_bba', courseId: 'crs_bba', classId: 'cls_bba_1', sectionId: 'sec_a', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active', promotedFromId: '', recordedAt: '2026-07-12' }]
      },
      {
        id: 'stu_8', studentCode: 'QAST-2026-008', registrationNo: 'REG-26-008', fullName: 'Neha Chaturvedi',
        dob: '2007-12-01', gender: 'Female', bloodGroup: 'O-', email: 'neha.chaturvedi@example.test', phone: '+1 202-555-0119',
        photoDataUrl: '', guardianName: 'D. Chaturvedi', guardianRelation: 'Father', guardianPhone: '+1 202-555-0120',
        guardianEmail: '', address: 'Bangalore, Karnataka', admissionDate: '2026-07-12',
        admissionYearId: 'ay_2026', currentAcademicYearId: 'ay_2026', departmentId: 'dept_bba', courseId: 'crs_bba',
        classId: 'cls_bba_1', sectionId: 'sec_b', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active',
        documents: [], courseDocuments: {}, certificates: [], customFields: [], idCard: null,
        enrollmentHistory: [{ id: 'enr_8', academicYearId: 'ay_2026', departmentId: 'dept_bba', courseId: 'crs_bba', classId: 'cls_bba_1', sectionId: 'sec_b', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active', promotedFromId: '', recordedAt: '2026-07-12' }]
      },
      {
        id: 'stu_9', studentCode: 'QAST-2026-009', registrationNo: 'REG-26-009', fullName: 'Hansini Dubey',
        dob: '2007-07-24', gender: 'Female', bloodGroup: 'B+', email: 'hansini.dubey@example.test', phone: '+1 202-555-0121',
        photoDataUrl: '', guardianName: 'R. Dubey', guardianRelation: 'Father', guardianPhone: '+1 202-555-0122',
        guardianEmail: '', address: 'Bangalore, Karnataka', admissionDate: '2026-07-13',
        admissionYearId: 'ay_2026', currentAcademicYearId: 'ay_2026', departmentId: 'dept_cse', courseId: 'crs_btech',
        classId: 'cls_btech_1', sectionId: 'sec_a', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active',
        documents: [], courseDocuments: {}, certificates: [], customFields: [], idCard: null,
        enrollmentHistory: [{ id: 'enr_9', academicYearId: 'ay_2026', departmentId: 'dept_cse', courseId: 'crs_btech', classId: 'cls_btech_1', sectionId: 'sec_a', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active', promotedFromId: '', recordedAt: '2026-07-13' }]
      },
      {
        id: 'stu_10', studentCode: 'QAST-2026-010', registrationNo: 'REG-26-010', fullName: 'Anika Desai',
        dob: '2007-11-14', gender: 'Female', bloodGroup: 'A+', email: 'anika.desai@example.test', phone: '+1 202-555-0130',
        photoDataUrl: '', guardianName: 'Kiran Desai', guardianRelation: 'Parent', guardianPhone: '+1 202-555-0131',
        guardianEmail: '', address: 'Bangalore, Karnataka', admissionDate: '2026-07-14',
        admissionYearId: 'ay_2026', currentAcademicYearId: 'ay_2026', departmentId: 'dept_bba', courseId: 'crs_bba',
        classId: 'cls_bba_1', sectionId: 'sec_b', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active',
        documents: [], courseDocuments: {}, certificates: [], customFields: [], idCard: null,
        enrollmentHistory: [{ id: 'enr_10', academicYearId: 'ay_2026', departmentId: 'dept_bba', courseId: 'crs_bba', classId: 'cls_bba_1', sectionId: 'sec_b', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active', promotedFromId: '', recordedAt: '2026-07-14' }]
      },
      {
        id: 'stu_11', studentCode: 'QAST-2026-011', registrationNo: 'REG-26-011', fullName: 'Rohan Mehta',
        dob: '2007-03-06', gender: 'Male', bloodGroup: 'B+', email: 'rohan.mehta@example.test', phone: '+1 202-555-0132',
        photoDataUrl: '', guardianName: 'Nisha Mehta', guardianRelation: 'Parent', guardianPhone: '+1 202-555-0133',
        guardianEmail: '', address: 'Bangalore, Karnataka', admissionDate: '2026-07-15',
        admissionYearId: 'ay_2026', currentAcademicYearId: 'ay_2026', departmentId: 'dept_cse', courseId: 'crs_btech',
        classId: 'cls_btech_1', sectionId: 'sec_b', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active',
        documents: [], courseDocuments: {}, certificates: [], customFields: [], idCard: null,
        enrollmentHistory: [{ id: 'enr_11', academicYearId: 'ay_2026', departmentId: 'dept_cse', courseId: 'crs_btech', classId: 'cls_btech_1', sectionId: 'sec_b', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active', promotedFromId: '', recordedAt: '2026-07-15' }]
      },
      {
        id: 'stu_12', studentCode: 'QAST-2026-012', registrationNo: 'REG-26-012', fullName: 'Meera Iyer',
        dob: '2007-12-09', gender: 'Female', bloodGroup: 'O+', email: 'meera.iyer@example.test', phone: '+1 202-555-0134',
        photoDataUrl: '', guardianName: 'Arun Iyer', guardianRelation: 'Parent', guardianPhone: '+1 202-555-0135',
        guardianEmail: '', address: 'Bangalore, Karnataka', admissionDate: '2026-07-16',
        admissionYearId: 'ay_2026', currentAcademicYearId: 'ay_2026', departmentId: 'dept_bba', courseId: 'crs_bba',
        classId: 'cls_bba_1', sectionId: 'sec_b', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active',
        documents: [], courseDocuments: {}, certificates: [], customFields: [], idCard: null,
        enrollmentHistory: [{ id: 'enr_12', academicYearId: 'ay_2026', departmentId: 'dept_bba', courseId: 'crs_bba', classId: 'cls_bba_1', sectionId: 'sec_b', batchId: 'bat_2026', semesterId: 'sem_1', status: 'active', promotedFromId: '', recordedAt: '2026-07-16' }]
      }
    ],
    faculty: [
      {
        id: 'fac_1', employeeCode: 'FAC-001', fullName: 'Chiradeep Chatterjee', email: 'chiradeep.c@example.test',
        phone: '+1 202-555-0123', photoDataUrl: '', departmentId: 'empd_cse', designationId: 'des_prof',
        qualification: 'Ph.D. Computer Science', specialization: 'Machine Learning & AI', joiningDate: '2024-06-01',
        address: 'Bangalore', status: 'active', leaveRecords: [], documents: []
      },
      {
        id: 'fac_2', employeeCode: 'FAC-002', fullName: 'Nikita Mate', email: 'nikita.mate@example.test',
        phone: '+1 202-555-0124', photoDataUrl: '', departmentId: 'empd_cse', designationId: 'des_prof',
        qualification: 'M.Tech AI & Data Science', specialization: 'Algorithms & Deep Learning', joiningDate: '2024-07-15',
        address: 'Bangalore', status: 'active', leaveRecords: [], documents: []
      },
      {
        id: 'fac_3', employeeCode: 'FAC-003', fullName: 'Kashish Ameena', email: 'kashish.ameena@example.test',
        phone: '+1 202-555-0125', photoDataUrl: '', departmentId: 'empd_bba', designationId: 'des_prof',
        qualification: 'MBA, Analytics', specialization: 'AI Business Strategy', joiningDate: '2025-01-10',
        address: 'Bangalore', status: 'active', leaveRecords: [], documents: []
      },
      {
        id: 'fac_4', employeeCode: 'FAC-004', fullName: 'Dharmesh Singh', email: 'dharmesh.singh@example.test',
        phone: '+1 202-555-0126', photoDataUrl: '', departmentId: 'empd_bba', designationId: 'des_prof',
        qualification: 'M.Sc. Statistics', specialization: 'Applied Probability & Statistics', joiningDate: '2025-02-01',
        address: 'Bangalore', status: 'active', leaveRecords: [], documents: []
      },
      {
        id: 'fac_5', employeeCode: 'FAC-005', fullName: 'Mira Nair', email: 'mira.nair@example.test',
        phone: '+1 202-555-0136', photoDataUrl: '', departmentId: 'empd_cse', designationId: 'des_prof',
        qualification: 'M.Tech Computer Science', specialization: 'Data Structures & Software Systems', joiningDate: '2025-06-16',
        address: 'Bangalore', status: 'active', leaveRecords: [], documents: []
      },
      {
        id: 'fac_6', employeeCode: 'FAC-006', fullName: 'Dev Patel', email: 'dev.patel@example.test',
        phone: '+1 202-555-0137', photoDataUrl: '', departmentId: 'empd_bba', designationId: 'des_prof',
        qualification: 'MBA Business Analytics', specialization: 'Business Intelligence', joiningDate: '2025-08-04',
        address: 'Bangalore', status: 'active', leaveRecords: [], documents: []
      }
    ],
    facultyAssignments: [
      { id: 'fa_1', facultyId: 'fac_1', academicYearId: 'ay_2026', classId: 'cls_btech_1', sectionId: 'sec_a', subjectId: 'sub_ml', semesterId: 'sem_1', status: 'active' },
      { id: 'fa_2', facultyId: 'fac_2', academicYearId: 'ay_2026', classId: 'cls_btech_1', sectionId: 'sec_a', subjectId: 'sub_dsa', semesterId: 'sem_1', status: 'active' },
      { id: 'fa_3', facultyId: 'fac_3', academicYearId: 'ay_2026', classId: 'cls_bba_1', sectionId: 'sec_a', subjectId: 'sub_biz', semesterId: 'sem_1', status: 'active' },
      { id: 'fa_4', facultyId: 'fac_4', academicYearId: 'ay_2026', classId: 'cls_bba_1', sectionId: 'sec_a', subjectId: 'sub_stat', semesterId: 'sem_1', status: 'active' },
      { id: 'fa_5', facultyId: 'fac_5', academicYearId: 'ay_2026', classId: 'cls_btech_1', sectionId: 'sec_b', subjectId: 'sub_dsa', semesterId: 'sem_1', status: 'active' },
      { id: 'fa_6', facultyId: 'fac_6', academicYearId: 'ay_2026', classId: 'cls_bba_1', sectionId: 'sec_b', subjectId: 'sub_biz', semesterId: 'sem_1', status: 'active' }
    ],
    staff: [
      {
        id: 'stf_1', employeeCode: 'STF-001', fullName: 'Fritha Cardoza',
        category: 'Academic Counselor and Success Coach', departmentId: 'empd_acad', designationId: 'des_counselor',
        email: 'fritha.cardoza@example.test', phone: '+1 202-555-0127', photoDataUrl: '',
        joiningDate: '2024-08-01', address: 'Bangalore', status: 'active', leaveRecords: [], documents: []
      },
      {
        id: 'stf_2', employeeCode: 'STF-002', fullName: 'Jensen Huang',
        category: 'Curriculum Architect', departmentId: 'empd_acad', designationId: 'des_arch',
        email: 'jensen.huang@example.test', phone: '+1 202-555-0128', photoDataUrl: '',
        joiningDate: '2024-09-01', address: 'Bangalore', status: 'active', leaveRecords: [], documents: []
      },
      {
        id: 'stf_3', employeeCode: 'STF-003', fullName: 'Tara Rao',
        category: 'Library Services', departmentId: 'empd_acad', designationId: '',
        email: 'tara.rao@example.test', phone: '+1 202-555-0138', photoDataUrl: '',
        joiningDate: '2025-03-10', address: 'Bangalore', status: 'active', leaveRecords: [], documents: []
      }
    ],
    attendanceRecords: [
      { id: 'att_1', date: '2026-11-20', academicYearId: 'ay_2026', classId: 'cls_btech_1', sectionId: 'sec_a', subjectId: 'sub_ml', studentId: 'stu_1', status: 'present', remarks: '', updatedAt: now, editHistory: [] },
      { id: 'att_2', date: '2026-11-20', academicYearId: 'ay_2026', classId: 'cls_btech_1', sectionId: 'sec_a', subjectId: 'sub_ml', studentId: 'stu_2', status: 'present', remarks: '', updatedAt: now, editHistory: [] },
      { id: 'att_3', date: '2026-11-20', academicYearId: 'ay_2026', classId: 'cls_btech_1', sectionId: 'sec_a', subjectId: 'sub_ml', studentId: 'stu_3', status: 'present', remarks: '', updatedAt: now, editHistory: [] },
      { id: 'att_4', date: '2026-11-20', academicYearId: 'ay_2026', classId: 'cls_btech_1', sectionId: 'sec_b', subjectId: 'sub_ml', studentId: 'stu_4', status: 'late', remarks: 'Traffic delay', updatedAt: now, editHistory: [] },
      { id: 'att_5', date: '2026-11-20', academicYearId: 'ay_2026', classId: 'cls_btech_1', sectionId: 'sec_b', subjectId: 'sub_ml', studentId: 'stu_5', status: 'present', remarks: '', updatedAt: now, editHistory: [] },
      { id: 'att_6', date: '2026-11-20', academicYearId: 'ay_2026', classId: 'cls_bba_1', sectionId: 'sec_a', subjectId: 'sub_biz', studentId: 'stu_6', status: 'absent', remarks: 'Unwell', updatedAt: now, editHistory: [] },
      { id: 'att_7', date: '2026-11-20', academicYearId: 'ay_2026', classId: 'cls_bba_1', sectionId: 'sec_a', subjectId: 'sub_biz', studentId: 'stu_7', status: 'present', remarks: '', updatedAt: now, editHistory: [] },
      { id: 'att_8', date: '2026-11-20', academicYearId: 'ay_2026', classId: 'cls_bba_1', sectionId: 'sec_b', subjectId: 'sub_biz', studentId: 'stu_8', status: 'leave', remarks: 'Family event', updatedAt: now, editHistory: [] },
      { id: 'att_9', date: '2026-11-20', academicYearId: 'ay_2026', classId: 'cls_btech_1', sectionId: 'sec_a', subjectId: 'sub_ml', studentId: 'stu_9', status: 'present', remarks: '', updatedAt: now, editHistory: [] },
      { id: 'att_10', date: '2026-11-20', academicYearId: 'ay_2026', classId: 'cls_bba_1', sectionId: 'sec_b', subjectId: 'sub_biz', studentId: 'stu_10', status: 'present', remarks: '', updatedAt: now, editHistory: [] },
      { id: 'att_11', date: '2026-11-20', academicYearId: 'ay_2026', classId: 'cls_btech_1', sectionId: 'sec_b', subjectId: 'sub_dsa', studentId: 'stu_11', status: 'late', remarks: '', updatedAt: now, editHistory: [] },
      { id: 'att_12', date: '2026-11-20', academicYearId: 'ay_2026', classId: 'cls_bba_1', sectionId: 'sec_b', subjectId: 'sub_biz', studentId: 'stu_12', status: 'present', remarks: '', updatedAt: now, editHistory: [] }
    ],
    employeeAttendance: [],
    examinations: [
      {
        id: 'exm_1',
        name: 'BTech Year 1 Mid-Term',
        examTypeId: 'ext_mid',
        academicYearId: 'ay_2026',
        semesterId: 'sem_1',
        courseId: 'crs_btech',
        classId: 'cls_btech_1',
        sectionId: '',
        startDate: '2026-10-15',
        endDate: '2026-10-20',
        status: 'completed',
        subjects: [
          { subjectId: 'sub_ml', maxMarks: 100, passingMarks: 40, examDate: '2026-10-15' },
          { subjectId: 'sub_dsa', maxMarks: 100, passingMarks: 40, examDate: '2026-10-18' }
        ]
      },
      {
        id: 'exm_2',
        name: 'BBA Year 1 End-Semester',
        examTypeId: 'ext_fin',
        academicYearId: 'ay_2026',
        semesterId: 'sem_1',
        courseId: 'crs_bba',
        classId: 'cls_bba_1',
        sectionId: '',
        startDate: '2026-12-10',
        endDate: '2026-12-16',
        status: 'scheduled',
        subjects: [
          { subjectId: 'sub_biz', maxMarks: 100, passingMarks: 40, examDate: '2026-12-10' },
          { subjectId: 'sub_stat', maxMarks: 100, passingMarks: 40, examDate: '2026-12-14' }
        ]
      }
    ],
    marksRecords: [
      { id: 'mrk_1', examId: 'exm_1', studentId: 'stu_1', subjectId: 'sub_ml', marksObtained: 88, isAbsent: false, remarks: '', updatedAt: now, editHistory: [] },
      { id: 'mrk_2', examId: 'exm_1', studentId: 'stu_1', subjectId: 'sub_dsa', marksObtained: 84, isAbsent: false, remarks: '', updatedAt: now, editHistory: [] },
      { id: 'mrk_3', examId: 'exm_1', studentId: 'stu_9', subjectId: 'sub_ml', marksObtained: 91, isAbsent: false, remarks: '', updatedAt: now, editHistory: [] },
      { id: 'mrk_4', examId: 'exm_1', studentId: 'stu_9', subjectId: 'sub_dsa', marksObtained: 86, isAbsent: false, remarks: '', updatedAt: now, editHistory: [] }
    ],
    uploadedMarksheets: [],
    salaryStructures: [
      { id: 'sal_1', employeeType: 'faculty', employeeId: 'fac_1', basicSalary: 75000, allowances: [{ label: 'HRA', amount: 15000 }], deductions: [{ label: 'PF', amount: 4500 }], effectiveFrom: '2026-04-01' },
      { id: 'sal_2', employeeType: 'faculty', employeeId: 'fac_2', basicSalary: 68000, allowances: [{ label: 'HRA', amount: 12000 }], deductions: [{ label: 'PF', amount: 4000 }], effectiveFrom: '2026-04-01' },
      { id: 'sal_3', employeeType: 'faculty', employeeId: 'fac_3', basicSalary: 65000, allowances: [{ label: 'HRA', amount: 12000 }], deductions: [{ label: 'PF', amount: 3800 }], effectiveFrom: '2026-04-01' },
      { id: 'sal_4', employeeType: 'faculty', employeeId: 'fac_4', basicSalary: 62000, allowances: [{ label: 'HRA', amount: 11000 }], deductions: [{ label: 'PF', amount: 3600 }], effectiveFrom: '2026-04-01' },
      { id: 'sal_5', employeeType: 'staff', employeeId: 'stf_1', basicSalary: 52000, allowances: [{ label: 'HRA', amount: 9000 }], deductions: [{ label: 'PF', amount: 3000 }], effectiveFrom: '2026-04-01' },
      { id: 'sal_6', employeeType: 'staff', employeeId: 'stf_2', basicSalary: 70000, allowances: [{ label: 'HRA', amount: 14000 }], deductions: [{ label: 'PF', amount: 4200 }], effectiveFrom: '2026-04-01' },
      { id: 'sal_7', employeeType: 'faculty', employeeId: 'fac_5', basicSalary: 60000, allowances: [{ label: 'HRA', amount: 10000 }], deductions: [{ label: 'PF', amount: 3600 }], effectiveFrom: '2026-04-01' },
      { id: 'sal_8', employeeType: 'faculty', employeeId: 'fac_6', basicSalary: 61000, allowances: [{ label: 'HRA', amount: 10000 }], deductions: [{ label: 'PF', amount: 3700 }], effectiveFrom: '2026-04-01' },
      { id: 'sal_9', employeeType: 'staff', employeeId: 'stf_3', basicSalary: 35000, allowances: [{ label: 'HRA', amount: 6500 }], deductions: [{ label: 'PF', amount: 2000 }], effectiveFrom: '2026-04-01' }
    ],
    payrollRecords: [
      { id: 'pay_1', employeeType: 'faculty', employeeId: 'fac_1', month: 11, year: 2026, basicSalary: 75000, totalAllowances: 15000, totalDeductions: 4500, netSalary: 85500, status: 'paid', paymentDate: '2026-11-01', paymentMethod: 'Bank Transfer (NEFT)', transactionRef: 'NEFT-NOV-01', notes: '' },
      { id: 'pay_2', employeeType: 'faculty', employeeId: 'fac_2', month: 11, year: 2026, basicSalary: 68000, totalAllowances: 12000, totalDeductions: 4000, netSalary: 76000, status: 'paid', paymentDate: '2026-11-01', paymentMethod: 'Bank Transfer (NEFT)', transactionRef: 'NEFT-NOV-02', notes: '' },
      { id: 'pay_3', employeeType: 'staff', employeeId: 'stf_1', month: 11, year: 2026, basicSalary: 52000, totalAllowances: 9000, totalDeductions: 3000, netSalary: 58000, status: 'pending', paymentDate: '', paymentMethod: 'Bank Transfer (NEFT)', transactionRef: '', notes: '' },
      { id: 'pay_4', employeeType: 'faculty', employeeId: 'fac_5', month: 11, year: 2026, basicSalary: 60000, totalAllowances: 10000, totalDeductions: 3600, netSalary: 66400, status: 'pending', paymentDate: '', paymentMethod: 'Bank Transfer (NEFT)', transactionRef: '', notes: '' },
      { id: 'pay_5', employeeType: 'faculty', employeeId: 'fac_6', month: 11, year: 2026, basicSalary: 61000, totalAllowances: 10000, totalDeductions: 3700, netSalary: 67300, status: 'pending', paymentDate: '', paymentMethod: 'Bank Transfer (NEFT)', transactionRef: '', notes: '' },
      { id: 'pay_6', employeeType: 'staff', employeeId: 'stf_3', month: 11, year: 2026, basicSalary: 35000, totalAllowances: 6500, totalDeductions: 2000, netSalary: 39500, status: 'pending', paymentDate: '', paymentMethod: 'Bank Transfer (NEFT)', transactionRef: '', notes: '' }
    ],
    clubs: [
      {
        id: 'club_ai',
        code: 'CLB-AI-01',
        name: 'LUCENT Research & Builders Club',
        category: 'Technical',
        description: 'Peer workshops on applied AI systems, product design, and ML engineering.',
        establishedDate: '2025-09-01',
        email: 'club@example.test',
        capacity: 50,
        eligibility: 'Open to BBA (AI) and BTech CSE (AI ML) students',
        status: 'active',
        logoDataUrl: '',
        facultyCoordinatorId: 'fac_1',
        events: [{ id: 'cev_1', title: 'Applied ML Study Jam', date: '2026-11-29', venue: 'Lab 201' }],
        meetings: [],
        announcements: [],
        documents: []
      }
    ],
    clubMemberships: [
      { id: 'cm_1', clubId: 'club_ai', personType: 'student', personId: 'stu_1', role: 'President', joinedDate: '2026-08-15', status: 'active' },
      { id: 'cm_2', clubId: 'club_ai', personType: 'student', personId: 'stu_7', role: 'Secretary', joinedDate: '2026-08-15', status: 'active' },
      { id: 'cm_3', clubId: 'club_ai', personType: 'faculty', personId: 'fac_1', role: 'Coordinator', joinedDate: '2026-08-10', status: 'active' }
    ],
    mailTemplates: [
      {
        id: 'tpl_general',
        name: 'General Institutional Notice',
        subject: 'Institutional Notice: [Topic]',
        body: 'Dear Recipients,\n\nPlease be informed regarding the upcoming institutional schedule.\n\nRegards,\nQuad AI School of Technology'
      },
      {
        id: 'tpl_exam',
        name: 'Examination Schedule Advisory',
        subject: 'Examination Schedule & Guidelines',
        body: 'Dear Students and Faculty,\n\nThe examination timetable has been published in LUCENT. Please review subject dates and reporting requirements.\n\nRegards,\nExamination Cell'
      }
    ],
    mailDrafts: [],
    mailHistory: [],
    activityLog: [
      {
        id: 'act_demo_1',
        timestamp: now,
        user: 'Administrator',
        module: 'System',
        action: 'Sample Loaded',
        summary: 'Loaded fictional demonstration records (12 students, 6 faculty, and 3 employees).',
        previousValue: 'Empty state',
        newValue: '21 fictional records'
      }
    ]
  };
}
