import { store } from '../state.js';
import { uid, todayISO } from '../utils/dom.js';
import { calculateSalaryTotals } from '../utils/calculations.js';
import { createDemoDataset } from '../data/demo-dataset.js';

export const CONFIG_COLLECTIONS = [
  'departments',
  'courses',
  'academicLevels',
  'classes',
  'sections',
  'batches',
  'semesters',
  'subjects',
  'examTypes',
  'employeeDepartments',
  'designations'
];

export const erpService = {
  getState() {
    return store.getState();
  },

  loadDemoData() {
    store.replaceState(createDemoDataset());
  },

  isDemoDataLoaded() {
    return Boolean(store.getState().demoLoaded);
  },

  resetAllData() {
    store.reset();
  },

  findById(list, id) {
    if (!id || !Array.isArray(list)) return null;
    return list.find((item) => item.id === id) || null;
  },

  getName(list, id, fallback = '—') {
    const item = this.findById(list, id);
    return item ? item.name || item.fullName || fallback : fallback;
  },

  getActiveAcademicYear() {
    const s = store.getState();
    return s.academicYears.find((y) => y.status === 'active') || null;
  },

  getAcademicContextLabels(record) {
    const cfg = store.getState().academicConfig;
    const years = store.getState().academicYears;
    return {
      year: this.getName(years, record.currentAcademicYearId || record.academicYearId),
      department: this.getName(cfg.departments, record.departmentId),
      course: this.getName(cfg.courses, record.courseId),
      className: this.getName(cfg.classes, record.classId),
      section: this.getName(cfg.sections, record.sectionId),
      batch: this.getName(cfg.batches, record.batchId),
      semester: this.getName(cfg.semesters, record.semesterId)
    };
  },

  getPerson(personType, personId) {
    const s = store.getState();
    if (personType === 'student') {
      const p = this.findById(s.students, personId);
      return p ? { ...p, personType: 'student', label: p.fullName, code: p.studentCode } : null;
    }
    if (personType === 'faculty') {
      const p = this.findById(s.faculty, personId);
      return p ? { ...p, personType: 'faculty', label: p.fullName, code: p.employeeCode } : null;
    }
    if (personType === 'staff') {
      const p = this.findById(s.staff, personId);
      return p ? { ...p, personType: 'staff', label: p.fullName, code: p.employeeCode } : null;
    }
    return null;
  },

  getAllEmployees() {
    const s = store.getState();
    const facultyList = s.faculty.map((f) => ({ ...f, employeeType: 'faculty' }));
    const staffList = s.staff.map((st) => ({ ...st, employeeType: 'staff' }));
    return [...facultyList, ...staffList];
  },

  // document rules come from the institution's settings
  getCourseDocuments(courseId) {
    const list = store.getState().academicConfig.courseDocumentRequirements || [];
    return list.filter((d) => d.enabled && (d.courseId === courseId || d.courseId === ''));
  },

  saveCourseDocumentRequirement(payload) {
    const s = store.getState();
    s.academicConfig.courseDocumentRequirements = s.academicConfig.courseDocumentRequirements || [];
    const list = s.academicConfig.courseDocumentRequirements;

    if (payload.id) {
      const idx = list.findIndex((item) => item.id === payload.id);
      if (idx !== -1) {
        const prev = { ...list[idx] };
        list[idx] = { ...prev, ...payload };
        store.logActivity('Academic Config', 'Document Rule Updated', `Updated "${list[idx].name}" requirement`, {
          previousValue: `${prev.enabled ? 'Enabled' : 'Disabled'} / ${prev.required ? 'Mandatory' : 'Optional'}`,
          newValue: `${list[idx].enabled ? 'Enabled' : 'Disabled'} / ${list[idx].required ? 'Mandatory' : 'Optional'}`
        });
        store.notify();
        return list[idx];
      }
    }

    const created = {
      enabled: true,
      required: false,
      courseId: '',
      ...payload,
      id: uid('cdr')
    };
    list.push(created);
    store.logActivity('Academic Config', 'Document Rule Added', `Added document field "${created.name}"`, {
      newValue: `${created.enabled ? 'Enabled' : 'Disabled'} / ${created.required ? 'Mandatory' : 'Optional'}`
    });
    store.notify();
    return created;
  },

  deleteCourseDocumentRequirement(id) {
    const s = store.getState();
    const list = s.academicConfig.courseDocumentRequirements || [];
    const target = this.findById(list, id);
    s.academicConfig.courseDocumentRequirements = list.filter((item) => item.id !== id);
    if (target) {
      store.logActivity('Academic Config', 'Document Rule Deleted', `Removed document field "${target.name}"`, {
        previousValue: target.name
      });
    }
    store.notify();
  },

  saveConfigItem(collectionKey, payload) {
    const s = store.getState();
    if (!CONFIG_COLLECTIONS.includes(collectionKey)) {
      throw new Error(`Unknown configuration collection: ${collectionKey}`);
    }
    const list = s.academicConfig[collectionKey];
    if (payload.id) {
      const idx = list.findIndex((item) => item.id === payload.id);
      if (idx !== -1) {
        const prevName = list[idx].name;
        list[idx] = { ...list[idx], ...payload };
        store.logActivity('Academic Config', 'Updated', `Updated ${collectionKey}: ${payload.name}`, {
          previousValue: prevName,
          newValue: payload.name
        });
        store.notify();
        return list[idx];
      }
    }
    const created = { status: 'active', ...payload, id: uid(collectionKey.slice(0, 3)) };
    list.push(created);
    store.logActivity('Academic Config', 'Created', `Created ${collectionKey}: ${created.name}`, {
      newValue: created.name
    });
    store.notify();
    return created;
  },

  isRecordInUse(id) {
    if (!id) return false;
    const s = store.getState();
    const cfg = s.academicConfig;

    const studentRef = s.students.some((st) =>
      st.currentAcademicYearId === id ||
      st.departmentId === id ||
      st.courseId === id ||
      st.classId === id ||
      st.sectionId === id ||
      st.batchId === id ||
      st.semesterId === id ||
      (st.enrollmentHistory || []).some((e) =>
        e.academicYearId === id ||
        e.departmentId === id ||
        e.courseId === id ||
        e.classId === id ||
        e.sectionId === id ||
        e.batchId === id ||
        e.semesterId === id
      )
    );
    if (studentRef) return true;

    const admissionRef = s.admissions.some((a) =>
      a.academicYearId === id ||
      a.departmentId === id ||
      a.courseId === id ||
      a.classId === id ||
      a.sectionId === id ||
      a.batchId === id ||
      a.semesterId === id
    );
    if (admissionRef) return true;

    const cfgRef =
      cfg.courses.some((c) => c.id !== id && c.departmentId === id) ||
      cfg.classes.some((c) => c.id !== id && (c.courseId === id || c.levelId === id)) ||
      cfg.sections.some((sec) => sec.id !== id && sec.classId === id) ||
      cfg.subjects.some((sub) => sub.id !== id && (sub.departmentId === id || sub.courseId === id || sub.classId === id || sub.semesterId === id)) ||
      (cfg.courseDocumentRequirements || []).some((d) => d.courseId === id);
    if (cfgRef) return true;

    const examRef = s.examinations.some((ex) =>
      ex.examTypeId === id ||
      ex.academicYearId === id ||
      ex.semesterId === id ||
      ex.courseId === id ||
      ex.classId === id ||
      ex.sectionId === id ||
      (ex.subjects || []).some((sub) => sub.subjectId === id)
    );
    if (examRef) return true;

    const empRef =
      s.faculty.some((f) => f.departmentId === id || f.employeeDepartmentId === id || f.designationId === id) ||
      s.staff.some((sf) => sf.employeeDepartmentId === id || sf.designationId === id) ||
      s.facultyAssignments.some((a) =>
        a.facultyId === id || a.subjectId === id || a.classId === id || a.sectionId === id || a.academicYearId === id || a.semesterId === id
      );
    if (empRef) return true;

    const calRef = (s.academicCalendar || []).some((ev) => ev.academicYearId === id);
    if (calRef) return true;

    return s.attendanceRecords.some((a) => a.academicYearId === id || a.classId === id || a.sectionId === id || a.subjectId === id);
  },

  deleteConfigItem(collectionKey, id) {
    if (this.isRecordInUse(id)) return false;
    const s = store.getState();
    const list = s.academicConfig[collectionKey];
    const target = this.findById(list, id);
    s.academicConfig[collectionKey] = list.filter((item) => item.id !== id);
    if (target) {
      store.logActivity('Academic Config', 'Deleted', `Removed ${target.name} from ${collectionKey}`, {
        previousValue: target.name
      });
    }
    store.notify();
    return true;
  },

  toggleConfigStatus(collectionKey, id) {
    const s = store.getState();
    const item = this.findById(s.academicConfig[collectionKey], id);
    if (!item) return;
    const prev = item.status;
    item.status = prev === 'active' ? 'inactive' : 'active';
    store.logActivity('Academic Config', 'Status Changed', `${item.name} marked ${item.status}`, {
      previousValue: prev,
      newValue: item.status
    });
    store.notify();
  },

  saveAcademicYear(payload) {
    const s = store.getState();
    if (payload.status === 'active') {
      s.academicYears.forEach((y) => {
        if (y.id !== payload.id && y.status === 'active') y.status = 'archived';
      });
    }
    if (payload.id) {
      const idx = s.academicYears.findIndex((y) => y.id === payload.id);
      if (idx !== -1) {
        const prev = s.academicYears[idx].name;
        s.academicYears[idx] = { ...s.academicYears[idx], ...payload };
        store.logActivity('Academic Years', 'Updated', `Updated academic year ${payload.name}`, {
          previousValue: prev,
          newValue: payload.name
        });
        store.notify();
        return s.academicYears[idx];
      }
    }
    const created = { ...payload, id: uid('ay') };
    s.academicYears.push(created);
    store.logActivity('Academic Years', 'Created', `Created academic year ${created.name}`, {
      newValue: created.name
    });
    store.notify();
    return created;
  },

  setAcademicYearStatus(id, status) {
    const s = store.getState();
    if (status === 'active') {
      s.academicYears.forEach((y) => {
        if (y.id !== id && y.status === 'active') y.status = 'archived';
      });
    }
    const target = this.findById(s.academicYears, id);
    if (target) {
      const prev = target.status;
      target.status = status;
      store.logActivity('Academic Years', 'Status Updated', `${target.name} set to ${status}`, {
        previousValue: prev,
        newValue: status
      });
      store.notify();
    }
  },

  deleteAcademicYear(id) {
    if (this.isRecordInUse(id)) return false;
    const s = store.getState();
    const target = this.findById(s.academicYears, id);
    s.academicYears = s.academicYears.filter((y) => y.id !== id);
    if (target) {
      store.logActivity('Academic Years', 'Deleted', `Deleted academic year ${target.name}`, {
        previousValue: target.name
      });
    }
    store.notify();
    return true;
  },

  saveCalendarEvent(payload) {
    const s = store.getState();
    s.academicCalendar = s.academicCalendar || [];

    if (payload.id) {
      const index = s.academicCalendar.findIndex((item) => item.id === payload.id);
      if (index !== -1) {
        const oldEvent = s.academicCalendar[index];
        s.academicCalendar[index] = { ...oldEvent, ...payload };
        store.logActivity('Academic Calendar', 'Updated', `Updated ${payload.title}`, {
          previousValue: `${oldEvent.startDate} — ${oldEvent.endDate}`,
          newValue: `${payload.startDate} — ${payload.endDate}`
        });
        store.notify();
        return s.academicCalendar[index];
      }
    }

    const event = { ...payload, id: uid('cal') };
    s.academicCalendar.push(event);
    store.logActivity('Academic Calendar', 'Added', `Added ${event.type.toLowerCase()}: ${event.title}`, {
      newValue: `${event.startDate} — ${event.endDate}`
    });
    store.notify();
    return event;
  },

  deleteCalendarEvent(id) {
    const s = store.getState();
    const event = this.findById(s.academicCalendar || [], id);
    s.academicCalendar = (s.academicCalendar || []).filter((item) => item.id !== id);
    if (event) {
      store.logActivity('Academic Calendar', 'Deleted', `Deleted ${event.type.toLowerCase()}: ${event.title}`, {
        previousValue: `${event.startDate} — ${event.endDate}`
      });
    }
    store.notify();
  },

  promoteStudents({ studentIds, targetAcademicYearId, targetClassId, targetSectionId, targetSemesterId, targetBatchId }) {
    const s = store.getState();
    let count = 0;
    const today = todayISO();

    for (const sid of studentIds) {
      const stu = this.findById(s.students, sid);
      if (!stu) continue;

      const oldCurrent = stu.enrollmentHistory.find(
        (e) => e.academicYearId === stu.currentAcademicYearId && e.status === 'active'
      );
      if (oldCurrent) oldCurrent.status = 'promoted';

      stu.enrollmentHistory.push({
        id: uid('enr'),
        academicYearId: targetAcademicYearId,
        departmentId: stu.departmentId,
        courseId: stu.courseId,
        classId: targetClassId || stu.classId,
        sectionId: targetSectionId !== undefined ? targetSectionId : stu.sectionId,
        batchId: targetBatchId || stu.batchId,
        semesterId: targetSemesterId !== undefined ? targetSemesterId : stu.semesterId,
        status: 'active',
        promotedFromId: oldCurrent ? oldCurrent.id : '',
        recordedAt: today
      });

      stu.currentAcademicYearId = targetAcademicYearId;
      if (targetClassId) stu.classId = targetClassId;
      if (targetSectionId !== undefined) stu.sectionId = targetSectionId;
      if (targetSemesterId !== undefined) stu.semesterId = targetSemesterId;
      if (targetBatchId) stu.batchId = targetBatchId;
      count += 1;
    }

    if (count > 0) {
      const targetYearName = this.getName(s.academicYears, targetAcademicYearId);
      store.logActivity('Academic Years', 'Promoted Students', `Promoted ${count} student(s) to ${targetYearName}`, {
        newValue: `${count} promoted to ${targetYearName}`
      });
      store.notify();
    }
    return count;
  },

  saveAdmission(payload) {
    const s = store.getState();
    if (payload.id) {
      const idx = s.admissions.findIndex((a) => a.id === payload.id);
      if (idx !== -1) {
        const prevStatus = s.admissions[idx].status;
        s.admissions[idx] = { ...s.admissions[idx], ...payload };
        store.logActivity('Admissions', 'Updated', `Updated application ${s.admissions[idx].applicationNo}`, {
          previousValue: prevStatus,
          newValue: s.admissions[idx].status
        });
        store.notify();
        return s.admissions[idx];
      }
    }
    const seq = String(s.admissions.length + 101).padStart(4, '0');
    const created = {
      documents: [],
      courseDocuments: {},
      status: 'pending',
      reviewedDate: '',
      linkedStudentId: '',
      applicationDate: todayISO(),
      ...payload,
      id: uid('adm'),
      applicationNo: payload.applicationNo || `ADM-${new Date().getFullYear()}-${seq}`
    };
    s.admissions.unshift(created);
    store.logActivity('Admissions', 'Created', `Submitted application ${created.applicationNo} (${created.applicantName})`, {
      newValue: created.applicantName
    });
    store.notify();
    return created;
  },

  approveAdmission(admissionId) {
    const s = store.getState();
    const adm = this.findById(s.admissions, admissionId);
    if (!adm || adm.status === 'approved') return null;

    adm.status = 'approved';
    adm.reviewedDate = todayISO();

    if (!adm.linkedStudentId) {
      const stu = this.saveStudent({
        fullName: adm.applicantName,
        dob: adm.dob,
        gender: adm.gender,
        email: adm.email,
        phone: adm.phone,
        guardianName: adm.guardianName,
        guardianRelation: adm.guardianRelation || 'Guardian',
        guardianPhone: adm.guardianPhone,
        address: adm.address,
        admissionDate: adm.reviewedDate,
        admissionYearId: adm.academicYearId,
        currentAcademicYearId: adm.academicYearId,
        departmentId: adm.departmentId,
        courseId: adm.courseId,
        classId: adm.classId,
        sectionId: adm.sectionId,
        batchId: adm.batchId,
        semesterId: adm.semesterId,
        status: 'active',
        courseDocuments: { ...(adm.courseDocuments || {}) },
        documents: (adm.documents || []).map((d) => ({
          id: uid('sdoc'),
          name: d.name,
          category: d.type || 'Admission',
          date: adm.reviewedDate,
          dataUrl: d.dataUrl || ''
        }))
      });
      adm.linkedStudentId = stu.id;
    }

    store.logActivity('Admissions', 'Approved', `Approved ${adm.applicationNo} and enrolled ${adm.applicantName}`, {
      previousValue: 'pending',
      newValue: 'approved'
    });
    store.notify();
    return adm;
  },

  rejectAdmission(admissionId, notes = '') {
    const s = store.getState();
    const adm = this.findById(s.admissions, admissionId);
    if (!adm) return;
    const prev = adm.status;
    adm.status = 'rejected';
    adm.reviewedDate = todayISO();
    if (notes) adm.notes = notes;
    store.logActivity('Admissions', 'Rejected', `Rejected application ${adm.applicationNo}`, {
      previousValue: prev,
      newValue: 'rejected'
    });
    store.notify();
  },

  deleteAdmission(id) {
    const s = store.getState();
    const target = this.findById(s.admissions, id);
    s.admissions = s.admissions.filter((a) => a.id !== id);
    if (target) {
      store.logActivity('Admissions', 'Deleted', `Deleted application ${target.applicationNo}`, {
        previousValue: target.applicantName
      });
    }
    store.notify();
  },

  saveStudent(payload) {
    const s = store.getState();
    if (payload.id) {
      const idx = s.students.findIndex((st) => st.id === payload.id);
      if (idx !== -1) {
        const prev = s.students[idx];
        const updated = { ...prev, ...payload };
        const curEnr = updated.enrollmentHistory.find(
          (e) => e.academicYearId === updated.currentAcademicYearId && e.status === 'active'
        );
        if (curEnr) {
          curEnr.departmentId = updated.departmentId;
          curEnr.courseId = updated.courseId;
          curEnr.classId = updated.classId;
          curEnr.sectionId = updated.sectionId;
          curEnr.batchId = updated.batchId;
          curEnr.semesterId = updated.semesterId;
        }
        s.students[idx] = updated;
        store.logActivity('Students', 'Profile Updated', `Updated student profile ${updated.fullName}`, {
          previousValue: `${prev.fullName} (${prev.status})`,
          newValue: `${updated.fullName} (${updated.status})`
        });
        store.notify();
        return updated;
      }
    }

    const seq = String(s.students.length + 1).padStart(3, '0');
    const yr = new Date().getFullYear();
    const created = {
      photoDataUrl: '',
      documents: [],
      courseDocuments: {},
      certificates: [],
      customFields: [],
      idCard: null,
      status: 'active',
      admissionDate: todayISO(),
      ...payload,
      id: uid('stu'),
      studentCode: payload.studentCode || `QAST-${yr}-${seq}`,
      registrationNo: payload.registrationNo || `REG-${String(yr).slice(2)}-${String(s.students.length + 1).padStart(3, '0')}`,
      enrollmentHistory: payload.enrollmentHistory || [
        {
          id: uid('enr'),
          academicYearId: payload.currentAcademicYearId || payload.admissionYearId || '',
          departmentId: payload.departmentId || '',
          courseId: payload.courseId || '',
          classId: payload.classId || '',
          sectionId: payload.sectionId || '',
          batchId: payload.batchId || '',
          semesterId: payload.semesterId || '',
          status: 'active',
          promotedFromId: '',
          recordedAt: payload.admissionDate || todayISO()
        }
      ]
    };
    s.students.unshift(created);
    store.logActivity('Students', 'Registered', `Registered student ${created.fullName} (${created.studentCode})`, {
      newValue: created.fullName
    });
    store.notify();
    return created;
  },

  saveStudentIdCard(studentId, idCardData) {
    const s = store.getState();
    const stu = this.findById(s.students, studentId);
    if (!stu) return null;
    const hadCard = Boolean(stu.idCard);
    stu.idCard = { ...idCardData, updatedAt: new Date().toISOString() };
    store.logActivity('Students', 'ID Card Saved', `Saved custom Student ID card for ${stu.fullName}`, {
      previousValue: hadCard ? 'Existing card' : 'None',
      newValue: stu.idCard.cardTitle || stu.studentCode
    });
    store.notify();
    return stu.idCard;
  },

  findDuplicatePerson({ kind, email = '', code = '', registrationNo = '', excludeId = '' }) {
    const s = store.getState();
    const normEmail = String(email || '').trim().toLowerCase();
    const normCode = String(code || '').trim().toLowerCase();
    const normReg = String(registrationNo || '').trim().toLowerCase();

    if (kind === 'admission') {
      const hit = s.admissions.find((a) => {
        if (excludeId && a.id === excludeId) return false;
        if (normEmail && String(a.email || '').trim().toLowerCase() === normEmail) return true;
        if (normCode && String(a.applicationNo || '').trim().toLowerCase() === normCode) return true;
        return false;
      });
      return hit ? { record: hit, reason: 'An admission application with this email or application number already exists.' } : null;
    }

    if (kind === 'student') {
      const hit = s.students.find((st) => {
        if (excludeId && st.id === excludeId) return false;
        if (normEmail && String(st.email || '').trim().toLowerCase() === normEmail) return true;
        if (normCode && String(st.studentCode || '').trim().toLowerCase() === normCode) return true;
        if (normReg && String(st.registrationNo || '').trim().toLowerCase() === normReg) return true;
        return false;
      });
      return hit ? { record: hit, reason: 'A student with this email, student ID, or registration number already exists.' } : null;
    }

    if (kind === 'faculty') {
      const hit = s.faculty.find((f) => {
        if (excludeId && f.id === excludeId) return false;
        if (normEmail && String(f.email || '').trim().toLowerCase() === normEmail) return true;
        if (normCode && String(f.employeeCode || '').trim().toLowerCase() === normCode) return true;
        return false;
      });
      return hit ? { record: hit, reason: 'A faculty member with this email or employee code already exists.' } : null;
    }

    if (kind === 'staff') {
      const hit = s.staff.find((sf) => {
        if (excludeId && sf.id === excludeId) return false;
        if (normEmail && String(sf.email || '').trim().toLowerCase() === normEmail) return true;
        if (normCode && String(sf.employeeCode || '').trim().toLowerCase() === normCode) return true;
        return false;
      });
      return hit ? { record: hit, reason: 'An employee with this email or employee code already exists.' } : null;
    }

    return null;
  },

  deleteStudent(id) {
    const s = store.getState();
    const target = this.findById(s.students, id);
    s.students = s.students.filter((st) => st.id !== id);
    s.clubMemberships = s.clubMemberships.filter((m) => !(m.personType === 'student' && m.personId === id));
    if (target) {
      store.logActivity('Students', 'Deleted', `Deleted student ${target.fullName}`, {
        previousValue: target.fullName
      });
    }
    store.notify();
  },

  saveFaculty(payload) {
    const s = store.getState();
    if (payload.id) {
      const idx = s.faculty.findIndex((f) => f.id === payload.id);
      if (idx !== -1) {
        const prev = s.faculty[idx];
        s.faculty[idx] = { ...prev, ...payload };
        store.logActivity('Faculty', 'Updated', `Updated faculty profile ${payload.fullName}`, {
          previousValue: `${prev.fullName} (${prev.status})`,
          newValue: `${payload.fullName} (${payload.status})`
        });
        store.notify();
        return s.faculty[idx];
      }
    }
    const seq = String(s.faculty.length + 1).padStart(3, '0');
    const created = {
      photoDataUrl: '',
      leaveRecords: [],
      documents: [],
      status: 'active',
      ...payload,
      id: uid('fac'),
      employeeCode: payload.employeeCode || `FAC-${seq}`
    };
    s.faculty.unshift(created);
    store.logActivity('Faculty', 'Created', `Added faculty member ${created.fullName} (${created.employeeCode})`, {
      newValue: created.fullName
    });
    store.notify();
    return created;
  },

  deleteFaculty(id) {
    const s = store.getState();
    const target = this.findById(s.faculty, id);
    s.faculty = s.faculty.filter((f) => f.id !== id);
    s.facultyAssignments = s.facultyAssignments.filter((fa) => fa.facultyId !== id);
    s.clubMemberships = s.clubMemberships.filter((m) => !(m.personType === 'faculty' && m.personId === id));
    if (target) {
      store.logActivity('Faculty', 'Deleted', `Removed faculty ${target.fullName}`, {
        previousValue: target.fullName
      });
    }
    store.notify();
  },

  saveFacultyAssignment(payload) {
    const s = store.getState();
    const created = { status: 'active', ...payload, id: payload.id || uid('fa') };
    const idx = s.facultyAssignments.findIndex((a) => a.id === created.id);
    if (idx !== -1) s.facultyAssignments[idx] = created;
    else s.facultyAssignments.push(created);
    store.logActivity('Faculty', 'Assigned', 'Updated subject/class assignment');
    store.notify();
    return created;
  },

  deleteFacultyAssignment(id) {
    const s = store.getState();
    s.facultyAssignments = s.facultyAssignments.filter((a) => a.id !== id);
    store.logActivity('Faculty', 'Assignment Removed', 'Removed subject/class assignment');
    store.notify();
  },

  saveStaff(payload) {
    const s = store.getState();
    if (payload.id) {
      const idx = s.staff.findIndex((st) => st.id === payload.id);
      if (idx !== -1) {
        const prev = s.staff[idx];
        s.staff[idx] = { ...prev, ...payload };
        store.logActivity('Employees', 'Updated', `Updated employee profile ${payload.fullName}`, {
          previousValue: `${prev.fullName} (${prev.category})`,
          newValue: `${payload.fullName} (${payload.category})`
        });
        store.notify();
        return s.staff[idx];
      }
    }
    const seq = String(s.staff.length + 1).padStart(3, '0');
    const created = {
      photoDataUrl: '',
      leaveRecords: [],
      documents: [],
      status: 'active',
      ...payload,
      id: uid('stf'),
      employeeCode: payload.employeeCode || `EMP-${seq}`
    };
    s.staff.unshift(created);
    store.logActivity('Employees', 'Created', `Added employee ${created.fullName} (${created.employeeCode})`, {
      newValue: created.fullName
    });
    store.notify();
    return created;
  },

  deleteStaff(id) {
    const s = store.getState();
    const target = this.findById(s.staff, id);
    s.staff = s.staff.filter((st) => st.id !== id);
    s.clubMemberships = s.clubMemberships.filter((m) => !(m.personType === 'staff' && m.personId === id));
    if (target) {
      store.logActivity('Employees', 'Deleted', `Removed employee ${target.fullName}`, {
        previousValue: target.fullName
      });
    }
    store.notify();
  },

  bulkUpdateStudentStatus(studentIds, status) {
    const s = store.getState();
    let count = 0;
    for (const id of studentIds) {
      const stu = this.findById(s.students, id);
      if (stu && stu.status !== status) {
        stu.status = status;
        count += 1;
      }
    }
    if (count > 0) {
      store.logActivity('Students', 'Bulk Status', `Updated status to ${status} for ${count} student(s)`, {
        newValue: status
      });
      store.notify();
    }
    return count;
  },

  bulkUpdateEmployeeStatus(employeeType, employeeIds, status) {
    const s = store.getState();
    const list = employeeType === 'faculty' ? s.faculty : s.staff;
    const modName = employeeType === 'faculty' ? 'Faculty' : 'Employees';
    let count = 0;
    for (const id of employeeIds) {
      const emp = this.findById(list, id);
      if (emp && emp.status !== status) {
        emp.status = status;
        count += 1;
      }
    }
    if (count > 0) {
      store.logActivity(modName, 'Bulk Status', `Updated status to ${status} for ${count} member(s)`, {
        newValue: status
      });
      store.notify();
    }
    return count;
  },

  logEmployeeLeave({ employeeType, employeeId, startDate, endDate, leaveType = 'Casual Leave', reason }) {
    const s = store.getState();
    const list = employeeType === 'faculty' ? s.faculty : s.staff;
    const emp = this.findById(list, employeeId);
    if (!emp) return null;
    emp.leaveRecords = emp.leaveRecords || [];
    const rec = {
      id: uid('lv'),
      startDate,
      endDate,
      leaveType,
      reason,
      status: 'approved',
      loggedAt: todayISO()
    };
    emp.leaveRecords.unshift(rec);
    const modName = employeeType === 'faculty' ? 'Faculty' : 'Employees';
    store.logActivity(modName, 'Leave Logged', `${emp.fullName}: ${leaveType} (${startDate} to ${endDate})`, {
      newValue: leaveType
    });
    store.notify();
    return rec;
  },

  markEmployeeAttendance({ employeeType, employeeId, date, status, notes = '' }) {
    const s = store.getState();
    s.employeeAttendance = s.employeeAttendance || [];
    const idx = s.employeeAttendance.findIndex(
      (r) => r.employeeType === employeeType && r.employeeId === employeeId && r.date === date
    );
    const modName = employeeType === 'faculty' ? 'Faculty' : 'Employees';
    if (idx !== -1) {
      const prev = s.employeeAttendance[idx].status;
      s.employeeAttendance[idx] = { ...s.employeeAttendance[idx], status, notes };
      store.logActivity(modName, 'Attendance Updated', `Updated attendance for ${date}`, {
        previousValue: prev,
        newValue: status
      });
      store.notify();
      return s.employeeAttendance[idx];
    }
    const created = {
      id: uid('eatt'),
      employeeType,
      employeeId,
      date,
      status,
      notes
    };
    s.employeeAttendance.unshift(created);
    store.logActivity(modName, 'Attendance Marked', `Marked ${status} on ${date}`, { newValue: status });
    store.notify();
    return created;
  },

  addEmployeeDocument({ employeeType, employeeId, title, docType = 'Official Document', fileName, dataUrl }) {
    const s = store.getState();
    const list = employeeType === 'faculty' ? s.faculty : s.staff;
    const emp = this.findById(list, employeeId);
    if (!emp) return null;
    emp.documents = emp.documents || [];
    const doc = {
      id: uid('edoc'),
      title: title || fileName,
      docType,
      fileName,
      dataUrl,
      uploadedAt: todayISO()
    };
    emp.documents.unshift(doc);
    const modName = employeeType === 'faculty' ? 'Faculty' : 'Employees';
    store.logActivity(modName, 'Document Added', `Uploaded ${doc.title} for ${emp.fullName}`, {
      newValue: doc.title
    });
    store.notify();
    return doc;
  },

  deleteEmployeeDocument({ employeeType, employeeId, docId }) {
    const s = store.getState();
    const list = employeeType === 'faculty' ? s.faculty : s.staff;
    const emp = this.findById(list, employeeId);
    if (!emp) return;
    emp.documents = (emp.documents || []).filter((d) => d.id !== docId);
    const modName = employeeType === 'faculty' ? 'Faculty' : 'Employees';
    store.logActivity(modName, 'Document Removed', `Removed document for ${emp.fullName}`);
    store.notify();
  },

  addFacultyReview({ facultyId, period, rating, summary, reviewer = 'Academic Dean', status = 'completed' }) {
    const s = store.getState();
    const fac = this.findById(s.faculty, facultyId);
    if (!fac) return null;
    fac.reviews = fac.reviews || [];
    const rev = {
      id: uid('rev'),
      period,
      rating: Number(rating) || 5,
      summary,
      reviewer,
      status,
      date: todayISO()
    };
    fac.reviews.unshift(rev);
    store.logActivity('Faculty', 'Review Added', `Added ${period} review for ${fac.fullName}`, {
      newValue: `${rev.rating}/5 (${status})`
    });
    store.notify();
    return rev;
  },

  toggleFacultyReviewStatus(facultyId, reviewId) {
    const s = store.getState();
    const fac = this.findById(s.faculty, facultyId);
    if (!fac) return null;
    const rev = this.findById(fac.reviews || [], reviewId);
    if (!rev) return null;
    const prev = rev.status || 'completed';
    rev.status = prev === 'completed' ? 'pending' : 'completed';
    store.logActivity('Faculty', 'Review Status Updated', `${fac.fullName}: ${rev.period} marked ${rev.status}`, {
      previousValue: prev,
      newValue: rev.status
    });
    store.notify();
    return rev;
  },

  saveAttendanceBatch({ date, academicYearId, classId, sectionId, subjectId, entries }) {
    const s = store.getState();
    const now = new Date().toISOString();
    let changed = 0;

    for (const entry of entries) {
      const existing = s.attendanceRecords.find(
        (r) => r.date === date && r.studentId === entry.studentId && (r.subjectId || '') === (subjectId || '')
      );
      if (existing) {
        if (existing.status !== entry.status || existing.remarks !== (entry.remarks || '')) {
          existing.editHistory = existing.editHistory || [];
          existing.editHistory.push({
            at: now,
            from: existing.status,
            to: entry.status,
            reason: entry.remarks || 'Manual correction',
            approvalStatus: 'pending',
            approvedAt: ''
          });
          existing.status = entry.status;
          existing.remarks = entry.remarks || '';
          existing.updatedAt = now;
          changed += 1;
        }
      } else {
        s.attendanceRecords.push({
          id: uid('att'),
          date,
          academicYearId: academicYearId || '',
          classId: classId || '',
          sectionId: sectionId || '',
          subjectId: subjectId || '',
          studentId: entry.studentId,
          status: entry.status,
          remarks: entry.remarks || '',
          updatedAt: now,
          editHistory: []
        });
        changed += 1;
      }
    }

    store.logActivity('Attendance', 'Saved', `Recorded attendance for ${date} (${entries.length} students, ${changed} updated)`, {
      newValue: `${entries.length} marked on ${date}`
    });
    store.notify();
    return changed;
  },

  approveAttendanceCorrection(recordId, historyIndex) {
    const s = store.getState();
    const rec = this.findById(s.attendanceRecords, recordId);
    if (!rec || !rec.editHistory || !rec.editHistory[historyIndex]) return false;
    const entry = rec.editHistory[historyIndex];
    entry.approvalStatus = 'approved';
    entry.approvedAt = new Date().toISOString();
    const stu = this.findById(s.students, rec.studentId);
    store.logActivity('Attendance', 'Correction Approved', `Approved attendance change for ${stu?.fullName || rec.studentId} on ${rec.date}`, {
      previousValue: entry.from,
      newValue: entry.to
    });
    store.notify();
    return true;
  },

  saveExamination(payload) {
    const s = store.getState();
    if (payload.id) {
      const idx = s.examinations.findIndex((e) => e.id === payload.id);
      if (idx !== -1) {
        const prev = s.examinations[idx].name;
        s.examinations[idx] = { ...s.examinations[idx], ...payload };
        store.logActivity('Examinations', 'Updated', `Updated examination ${payload.name}`, {
          previousValue: prev,
          newValue: payload.name
        });
        store.notify();
        return s.examinations[idx];
      }
    }
    const created = { status: 'scheduled', marksStatus: 'Draft', subjects: [], ...payload, id: uid('exm') };
    s.examinations.unshift(created);
    store.logActivity('Examinations', 'Created', `Created examination ${created.name}`, {
      newValue: created.name
    });
    store.notify();
    return created;
  },

  setExamMarksStatus(examId, nextStatus, reason = '') {
    const s = store.getState();
    const exam = this.findById(s.examinations, examId);
    if (!exam) return null;
    const prevStatus = exam.marksStatus || 'Draft';
    exam.marksStatus = nextStatus;

    let actionLabel = 'Marks Status Updated';
    if (nextStatus === 'Submitted') actionLabel = 'Marks Submitted';
    else if (nextStatus === 'Locked') actionLabel = 'Marks Locked';
    else if (prevStatus === 'Locked' && nextStatus === 'Draft') actionLabel = 'Correction Requested';

    const detail = reason ? `${exam.name} (${reason})` : exam.name;
    store.logActivity('Examinations', actionLabel, detail, {
      previousValue: prevStatus,
      newValue: nextStatus
    });
    store.notify();
    return exam;
  },

  deleteExamination(id) {
    const s = store.getState();
    const target = this.findById(s.examinations, id);
    s.examinations = s.examinations.filter((e) => e.id !== id);
    s.marksRecords = s.marksRecords.filter((m) => m.examId !== id);
    s.uploadedMarksheets = s.uploadedMarksheets.filter((u) => u.examId !== id);
    if (target) {
      store.logActivity('Examinations', 'Deleted', `Deleted examination ${target.name}`, {
        previousValue: target.name
      });
    }
    store.notify();
  },

  saveMarksBatch({ examId, subjectId, entries }) {
    const s = store.getState();
    const exam = this.findById(s.examinations, examId);
    if (exam && (exam.marksStatus || 'Draft') !== 'Draft') {
      return 0;
    }
    const now = new Date().toISOString();
    let updates = 0;

    for (const entry of entries) {
      const existing = s.marksRecords.find(
        (m) => m.examId === examId && m.studentId === entry.studentId && m.subjectId === subjectId
      );
      const nextMarks = entry.isAbsent ? 0 : Number(entry.marksObtained);
      if (existing) {
        if (
          existing.marksObtained !== nextMarks ||
          Boolean(existing.isAbsent) !== Boolean(entry.isAbsent) ||
          (existing.remarks || '') !== (entry.remarks || '')
        ) {
          existing.editHistory = existing.editHistory || [];
          existing.editHistory.push({
            at: now,
            from: existing.isAbsent ? 'AB' : existing.marksObtained,
            to: entry.isAbsent ? 'AB' : nextMarks,
            reason: entry.remarks || 'Marks update'
          });
          existing.marksObtained = nextMarks;
          existing.isAbsent = Boolean(entry.isAbsent);
          existing.remarks = entry.remarks || '';
          existing.updatedAt = now;
          updates += 1;
        }
      } else {
        s.marksRecords.push({
          id: uid('mrk'),
          examId,
          studentId: entry.studentId,
          subjectId,
          marksObtained: nextMarks,
          isAbsent: Boolean(entry.isAbsent),
          remarks: entry.remarks || '',
          updatedAt: now,
          editHistory: []
        });
        updates += 1;
      }
    }

    store.logActivity('Examinations', 'Marks Entered', `Saved marks for ${entries.length} student(s)`, {
      newValue: `${updates} record(s) saved`
    });
    store.notify();
    return updates;
  },

  addUploadedMarksheet(payload) {
    const s = store.getState();
    const created = { id: uid('ums'), uploadedAt: new Date().toISOString(), ...payload };
    s.uploadedMarksheets.unshift(created);
    store.logActivity('Examinations', 'Marksheet Attached', `Attached external marksheet file ${created.fileName}`, {
      newValue: created.fileName
    });
    store.notify();
    return created;
  },

  deleteUploadedMarksheet(id) {
    const s = store.getState();
    const target = this.findById(s.uploadedMarksheets, id);
    s.uploadedMarksheets = s.uploadedMarksheets.filter((u) => u.id !== id);
    if (target) {
      store.logActivity('Examinations', 'Attachment Removed', `Removed ${target.fileName}`, {
        previousValue: target.fileName
      });
    }
    store.notify();
  },

  saveSalaryStructure(payload) {
    const s = store.getState();
    const idx = s.salaryStructures.findIndex(
      (st) => st.employeeType === payload.employeeType && st.employeeId === payload.employeeId
    );
    const totals = calculateSalaryTotals(payload);
    if (idx !== -1) {
      const prevTotals = calculateSalaryTotals(s.salaryStructures[idx]);
      s.salaryStructures[idx] = { ...s.salaryStructures[idx], ...payload };
      store.logActivity('Payroll', 'Structure Updated', 'Updated employee salary structure', {
        previousValue: `Net ${prevTotals.netSalary}`,
        newValue: `Net ${totals.netSalary}`
      });
      store.notify();
      return s.salaryStructures[idx];
    }
    const created = { allowances: [], deductions: [], effectiveFrom: todayISO(), ...payload, id: uid('sal') };
    s.salaryStructures.push(created);
    store.logActivity('Payroll', 'Structure Created', 'Configured employee salary structure', {
      newValue: `Net ${totals.netSalary}`
    });
    store.notify();
    return created;
  },

  upsertPayrollRecord(payload) {
    const s = store.getState();
    const idx = s.payrollRecords.findIndex(
      (r) =>
        r.employeeType === payload.employeeType &&
        r.employeeId === payload.employeeId &&
        Number(r.month) === Number(payload.month) &&
        Number(r.year) === Number(payload.year)
    );
    if (idx !== -1) {
      const prevStatus = s.payrollRecords[idx].status;
      s.payrollRecords[idx] = { ...s.payrollRecords[idx], ...payload };
      store.logActivity('Payroll', 'Record Updated', `Updated ${payload.month}/${payload.year} salary status`, {
        previousValue: prevStatus,
        newValue: payload.status
      });
      store.notify();
      return s.payrollRecords[idx];
    }
    const created = { ...payload, id: uid('pay') };
    s.payrollRecords.unshift(created);
    store.logActivity('Payroll', 'Record Created', `Created ${payload.month}/${payload.year} payroll record`, {
      newValue: payload.status
    });
    store.notify();
    return created;
  },

  generateMonthlyPayroll(month, year) {
    const s = store.getState();
    let count = 0;
    for (const struct of s.salaryStructures) {
      const exists = s.payrollRecords.some(
        (r) =>
          r.employeeType === struct.employeeType &&
          r.employeeId === struct.employeeId &&
          Number(r.month) === Number(month) &&
          Number(r.year) === Number(year)
      );
      if (exists) continue;
      const totals = calculateSalaryTotals(struct);
      s.payrollRecords.unshift({
        id: uid('pay'),
        employeeType: struct.employeeType,
        employeeId: struct.employeeId,
        month: Number(month),
        year: Number(year),
        basicSalary: totals.basic,
        totalAllowances: totals.totalAllowances,
        totalDeductions: totals.totalDeductions,
        netSalary: totals.netSalary,
        status: 'draft',
        paymentDate: '',
        paymentMethod: 'Bank Transfer (NEFT)',
        transactionRef: '',
        notes: ''
      });
      count += 1;
    }
    if (count > 0) {
      store.logActivity('Payroll', 'Cycle Generated', `Generated ${count} pending salary record(s) for ${month}/${year}`, {
        newValue: `${count} records`
      });
      store.notify();
    }
    return count;
  },

  saveClub(payload) {
    const s = store.getState();
    if (payload.id) {
      const idx = s.clubs.findIndex((c) => c.id === payload.id);
      if (idx !== -1) {
        const prev = s.clubs[idx].name;
        s.clubs[idx] = { ...s.clubs[idx], ...payload };
        store.logActivity('Clubs', 'Updated', `Updated club ${payload.name}`, {
          previousValue: prev,
          newValue: payload.name
        });
        store.notify();
        return s.clubs[idx];
      }
    }
    const seq = String(s.clubs.length + 1).padStart(2, '0');
    const created = {
      events: [],
      meetings: [],
      announcements: [],
      documents: [],
      status: 'active',
      ...payload,
      id: uid('club'),
      code: payload.code || `CLB-${seq}`
    };
    s.clubs.unshift(created);
    store.logActivity('Clubs', 'Created', `Created club ${created.name}`, { newValue: created.name });
    store.notify();
    return created;
  },

  deleteClub(id) {
    const s = store.getState();
    const target = this.findById(s.clubs, id);
    s.clubs = s.clubs.filter((c) => c.id !== id);
    s.clubMemberships = s.clubMemberships.filter((m) => m.clubId !== id);
    if (target) {
      store.logActivity('Clubs', 'Deleted', `Deleted club ${target.name}`, { previousValue: target.name });
    }
    store.notify();
  },

  addClubMember({ clubId, personType, personId, role = 'Member' }) {
    const s = store.getState();
    const club = this.findById(s.clubs, clubId);
    const activeMembers = s.clubMemberships.filter(
      (m) => m.clubId === clubId && m.status === 'active' && !m.leftDate
    );

    const alreadyActive = activeMembers.find(
      (m) => m.personType === personType && m.personId === personId
    );
    if (alreadyActive) {
      return { ok: false, error: 'This person is already an active member of this club.' };
    }

    if (club && Number(club.capacity) > 0 && activeMembers.length >= Number(club.capacity)) {
      return { ok: false, error: `${club.name} has reached its member capacity (${club.capacity}).` };
    }

    const created = {
      id: uid('cm'),
      clubId,
      personType,
      personId,
      role,
      joinedDate: todayISO(),
      leftDate: '',
      status: 'active'
    };
    s.clubMemberships.push(created);
    store.logActivity('Clubs', 'Member Added', `Added ${role} to ${club ? club.name : 'club'}`, { newValue: role });
    store.notify();
    return { ok: true, member: created };
  },

  removeClubMember(membershipId) {
    const s = store.getState();
    const member = this.findById(s.clubMemberships, membershipId);
    if (!member) return;
    member.status = 'inactive';
    member.leftDate = todayISO();
    store.logActivity('Clubs', 'Member Left', 'Recorded member exit from club', {
      previousValue: 'active',
      newValue: `left on ${member.leftDate}`
    });
    store.notify();
  },

  addClubSubItem(clubId, listKey, item) {
    const s = store.getState();
    const club = this.findById(s.clubs, clubId);
    if (!club) return;
    club[listKey] = club[listKey] || [];
    club[listKey].unshift({ id: uid('ci'), ...item });
    store.logActivity('Clubs', 'Activity Added', `Added ${listKey} item in ${club.name}`);
    store.notify();
  },

  updateInstitution(payload) {
    const s = store.getState();
    const prevName = s.institution.name;
    s.institution = { ...s.institution, ...payload };
    store.logActivity('Settings', 'Profile Updated', `Updated institution profile (${s.institution.name})`, {
      previousValue: prevName,
      newValue: s.institution.name
    });
    store.notify();
  },

  updateSettings(sectionKey, payload) {
    const s = store.getState();
    s.settings[sectionKey] = payload;
    store.logActivity('Settings', 'Rules Updated', `Updated ${sectionKey} configuration`);
    store.notify();
  }
};
