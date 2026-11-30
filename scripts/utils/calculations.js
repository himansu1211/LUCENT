export function calculateAttendanceSummary(records, rules = { lateCountsAsPresent: true, lateWeight: 0.75 }) {
  const total = records.length;
  if (total === 0) {
    return { total: 0, present: 0, absent: 0, late: 0, leave: 0, percentage: 0 };
  }

  let present = 0;
  let absent = 0;
  let late = 0;
  let leave = 0;

  for (const rec of records) {
    if (rec.status === 'present') present += 1;
    else if (rec.status === 'absent') absent += 1;
    else if (rec.status === 'late') late += 1;
    else if (rec.status === 'leave') leave += 1;
  }

  const weight = rules.lateWeight ?? 1;
  const counted = present + (rules.lateCountsAsPresent ? late * weight : 0);
  const percentage = Math.round((counted / total) * 1000) / 10;

  return { total, present, absent, late, leave, percentage };
}

export function resolveGrade(percentage, gradingRules = []) {
  const pct = Number(percentage) || 0;
  for (const band of gradingRules) {
    if (pct >= Number(band.minPct) && pct <= Number(band.maxPct)) {
      return band;
    }
  }
  return { grade: 'N/A', points: 0, remark: 'Unclassified' };
}

export function calculateExamResult(exam, studentMarks, gradingRules = []) {
  if (!exam || !Array.isArray(exam.subjects) || exam.subjects.length === 0) {
    return { totalMax: 0, totalObtained: 0, percentage: 0, grade: 'N/A', remark: 'No Subjects', passed: false, subjectRows: [] };
  }

  let totalMax = 0;
  let totalObtained = 0;
  let allPassed = true;
  let enteredCount = 0;
  const subjectRows = [];

  for (const sub of exam.subjects) {
    const mark = studentMarks.find((m) => m.subjectId === sub.subjectId);
    const maxMarks = Number(sub.maxMarks) || 0;
    const passingMarks = Number(sub.passingMarks) || 0;
    totalMax += maxMarks;

    if (!mark) {
      allPassed = false;
      subjectRows.push({
        subjectId: sub.subjectId,
        maxMarks,
        passingMarks,
        marksObtained: null,
        isAbsent: false,
        status: 'Pending',
        percentage: 0,
        grade: '—'
      });
      continue;
    }

    enteredCount += 1;
    const obtained = mark.isAbsent ? 0 : Number(mark.marksObtained) || 0;
    totalObtained += obtained;

    const subPct = maxMarks > 0 ? Math.round((obtained / maxMarks) * 1000) / 10 : 0;
    const subPassed = !mark.isAbsent && obtained >= passingMarks;
    if (!subPassed) allPassed = false;

    const band = resolveGrade(subPct, gradingRules);
    subjectRows.push({
      subjectId: sub.subjectId,
      maxMarks,
      passingMarks,
      marksObtained: mark.isAbsent ? 'AB' : obtained,
      isAbsent: Boolean(mark.isAbsent),
      status: mark.isAbsent ? 'Absent' : subPassed ? 'Pass' : 'Fail',
      percentage: subPct,
      grade: mark.isAbsent ? 'F' : band.grade,
      remarks: mark.remarks || ''
    });
  }

  const percentage = totalMax > 0 ? Math.round((totalObtained / totalMax) * 1000) / 10 : 0;
  const overallBand = resolveGrade(percentage, gradingRules);
  const passed = enteredCount === exam.subjects.length && allPassed;

  return {
    totalMax,
    totalObtained,
    percentage,
    grade: enteredCount === 0 ? '—' : overallBand.grade,
    remark: enteredCount === 0 ? 'Pending Entry' : overallBand.remark,
    passed,
    enteredCount,
    subjectRows
  };
}

export function calculateSalaryTotals(structure) {
  const basic = Number(structure?.basicSalary) || 0;
  let totalAllowances = 0;
  let totalDeductions = 0;

  for (const item of structure?.allowances || []) {
    totalAllowances += Number(item.amount) || 0;
  }
  for (const item of structure?.deductions || []) {
    totalDeductions += Number(item.amount) || 0;
  }

  return {
    basic,
    totalAllowances,
    totalDeductions,
    netSalary: Math.max(0, basic + totalAllowances - totalDeductions)
  };
}
