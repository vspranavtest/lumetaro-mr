import type {
  CommunityAttendancePair,
  KudikanakkuData,
  KudikanakkuGroup4,
  MonthlyReturnData,
  PodhuViparangalData,
  SanctionedPostCounts,
  SchoolCategory,
  SchoolProfile,
  StudentAttendanceRow,
  TeacherRosterRow,
} from '../types/mr';

export const TAMIL_MONTHS = [
  'ஜனவரி',
  'பிப்ரவரி',
  'மார்ச்',
  'ஏப்ரல்',
  'மே',
  'ஜூன்',
  'ஜூலை',
  'ஆகஸ்ட்',
  'செப்டம்பர்',
  'அக்டோபர்',
  'நவம்பர்',
  'டிசம்பர்',
];

export const ROMAN_CLASSES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export const KUDIKANAKKU_ROW_LABELS = [
  'பள்ளி வயதுடையவர்',
  'இப்பள்ளியில் படிப்பவர்',
  'வேறு பள்ளியில் படிப்பவர்',
  'பள்ளியில் சேர்க்க வேண்டியவர்',
  'வேறு ஊர்களிலிருந்து வந்து படிப்பவர்',
];

export function createEmptyTeacherRow(index = 0): TeacherRosterRow {
  return {
    id: `t-${Date.now()}-${index}`,
    name: '',
    designation: '',
    grade: '',
    gender: '',
    religion: '',
    caste: '',
    community: '',
    classesHandled: '',
    appointmentType: 'நிரந்தரம்',
    dateOfBirth: '',
    firstJoiningDate: '',
    schoolJoiningDate: '',
    generalQualification: '',
    professionalQualification: '',
    otherTrainings: '',
    leaveDetails: '',
    gpfAccountNo: '',
    gpfSubscription: '',
    licPolicyNo: '',
    licAmount: '',
    basicPay: '',
    residentialPlace: '',
    remarks: '',
  };
}

export function createEmptyGroup4(): KudikanakkuGroup4 {
  return { boys6to11: 0, girls6to11: 0, boys11to14: 0, girls11to14: 0 };
}

export function createEmptyKudikanakku(): KudikanakkuData {
  return {
    villagePopulation: {
      sc: { boys: 0, girls: 0 },
      scaSt: { boys: 0, girls: 0 },
      bcBcm: { boys: 0, girls: 0 },
      mbc: { boys: 0, girls: 0 },
      dncOc: { boys: 0, girls: 0 },
    },
    rows: KUDIKANAKKU_ROW_LABELS.map((label, idx) => ({
      id: `kudi-${idx}`,
      label,
      sc: createEmptyGroup4(),
      scaSt: createEmptyGroup4(),
      bcBcm: createEmptyGroup4(),
      mbc: createEmptyGroup4(),
      dncOc: createEmptyGroup4(),
    })),
  };
}

export function createDefaultPodhu(profile?: SchoolProfile): PodhuViparangalData {
  const category: SchoolCategory = profile?.schoolCategory || 'தொடக்கப்பள்ளி';
  const defaultToClass = category === 'நடுநிலைப்பள்ளி' ? 'VIII' : 'V';
  return {
    schoolCategory: category,
    schoolPlace: profile?.schoolName || '',
    schoolStartDate: '',
    schoolStartOrder: '',
    recognizedClassFrom: 'I',
    recognizedClassTo: defaultToClass,
    permanentOrderNoDate: '',
    temporaryOrderNoDate: '',
    recognitionExpiryDate: '',
    sanctionedPosts: { hm: 0, tamilTeacher: 0, physicalEd: 0, craftTeacher: 0, sgt: 0, others: 0 },
    adminOfficePlace: profile?.block || '',
    timingMorningFrom: '09:15',
    timingMorningTo: '12:30',
    timingEveningFrom: '13:30',
    timingEveningTo: '16:10',
    weeklyHolidays: 'சனி, ஞாயிறு',
    buildingArea: '',
    buildingCapacity: '',
    buildingOwnership: 'சொந்தம்',
    buildingRent: '',
    classroomCount: '',
    fireCertificate: '',
    sanitaryCertificate: '',
    gardenArea: '',
    playgroundArea: '',
    sanitary: {
      boysUrinal: '',
      boysToilet: '',
      girlsUrinal: '',
      girlsToilet: '',
      teachersUrinal: '',
      teachersToilet: '',
    },
    drinkingWaterAvailable: 'ஆம்',
    drinkingWaterMethod: '',
    workingDaysThisMonth: '',
    workingDaysFromJune: '',
    midDayMealCount: '',
    beoVisitDate: '',
    auditDate: '',
  };
}

export function createEmptyCommunityPair(): CommunityAttendancePair {
  return { regBoys: 0, regGirls: 0, attBoys: 0, attGirls: 0 };
}

export function createEmptyStudentRow(className: string, sectionName = ''): StudentAttendanceRow {
  return {
    id: `stu-${className}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    className,
    sectionName,
    openingBoys: 0,
    openingGirls: 0,
    admittedBoys: 0,
    admittedGirls: 0,
    leftBoys: 0,
    leftGirls: 0,
    closingBoys: 0,
    closingGirls: 0,
    avgAttendanceBoys: 0,
    avgAttendanceGirls: 0,
    sc: createEmptyCommunityPair(),
    sca: createEmptyCommunityPair(),
    st: createEmptyCommunityPair(),
    bcBcm: createEmptyCommunityPair(),
    mbc: createEmptyCommunityPair(),
    dncOc: createEmptyCommunityPair(),
    remarks: '',
  };
}

export function getClassesForSchoolCategory(category: SchoolCategory): string[] {
  return category === 'நடுநிலைப்பள்ளி'
    ? ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
    : ['I', 'II', 'III', 'IV', 'V'];
}

export function sumSanctionedPosts(p: SanctionedPostCounts): number {
  return (
    (Number(p.hm) || 0) +
    (Number(p.tamilTeacher) || 0) +
    (Number(p.physicalEd) || 0) +
    (Number(p.craftTeacher) || 0) +
    (Number(p.sgt) || 0) +
    (Number(p.others) || 0)
  );
}

export function sumKudikanakkuRowTotals(row: KudikanakkuData['rows'][number]): KudikanakkuGroup4 {
  const groups = [row.sc, row.scaSt, row.bcBcm, row.mbc, row.dncOc];
  return groups.reduce(
    (acc, g) => ({
      boys6to11: acc.boys6to11 + (Number(g.boys6to11) || 0),
      girls6to11: acc.girls6to11 + (Number(g.girls6to11) || 0),
      boys11to14: acc.boys11to14 + (Number(g.boys11to14) || 0),
      girls11to14: acc.girls11to14 + (Number(g.girls11to14) || 0),
    }),
    createEmptyGroup4()
  );
}

export function sumVillagePopTotals(pop: KudikanakkuData['villagePopulation']) {
  const groups = [pop.sc, pop.scaSt, pop.bcBcm, pop.mbc, pop.dncOc];
  return groups.reduce(
    (acc, g) => ({
      boys: acc.boys + (Number(g.boys) || 0),
      girls: acc.girls + (Number(g.girls) || 0),
    }),
    { boys: 0, girls: 0 }
  );
}

export function computeStudentTotals(rows: StudentAttendanceRow[]) {
  const sumPair = (
    acc: CommunityAttendancePair,
    val: CommunityAttendancePair
  ): CommunityAttendancePair => ({
    regBoys: acc.regBoys + (Number(val.regBoys) || 0),
    regGirls: acc.regGirls + (Number(val.regGirls) || 0),
    attBoys: acc.attBoys + (Number(val.attBoys) || 0),
    attGirls: acc.attGirls + (Number(val.attGirls) || 0),
  });

  return rows.reduce(
    (acc, r) => ({
      openingBoys: acc.openingBoys + (Number(r.openingBoys) || 0),
      openingGirls: acc.openingGirls + (Number(r.openingGirls) || 0),
      admittedBoys: acc.admittedBoys + (Number(r.admittedBoys) || 0),
      admittedGirls: acc.admittedGirls + (Number(r.admittedGirls) || 0),
      leftBoys: acc.leftBoys + (Number(r.leftBoys) || 0),
      leftGirls: acc.leftGirls + (Number(r.leftGirls) || 0),
      closingBoys: acc.closingBoys + (Number(r.closingBoys) || 0),
      closingGirls: acc.closingGirls + (Number(r.closingGirls) || 0),
      avgAttendanceBoys: acc.avgAttendanceBoys + (Number(r.avgAttendanceBoys) || 0),
      avgAttendanceGirls: acc.avgAttendanceGirls + (Number(r.avgAttendanceGirls) || 0),
      sc: sumPair(acc.sc, r.sc),
      sca: sumPair(acc.sca, r.sca),
      st: sumPair(acc.st, r.st),
      bcBcm: sumPair(acc.bcBcm, r.bcBcm),
      mbc: sumPair(acc.mbc, r.mbc),
      dncOc: sumPair(acc.dncOc, r.dncOc),
    }),
    {
      openingBoys: 0,
      openingGirls: 0,
      admittedBoys: 0,
      admittedGirls: 0,
      leftBoys: 0,
      leftGirls: 0,
      closingBoys: 0,
      closingGirls: 0,
      avgAttendanceBoys: 0,
      avgAttendanceGirls: 0,
      sc: createEmptyCommunityPair(),
      sca: createEmptyCommunityPair(),
      st: createEmptyCommunityPair(),
      bcBcm: createEmptyCommunityPair(),
      mbc: createEmptyCommunityPair(),
      dncOc: createEmptyCommunityPair(),
    }
  );
}

export function formatDateDDMMYYYY(isoDate?: string): string {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  return isoDate;
}

export function createNewMRFromProfile(
  profile: SchoolProfile,
  localSalaries?: Record<string, string>
): MonthlyReturnData {
  const now = new Date();
  const month = TAMIL_MONTHS[now.getMonth()];
  const year = String(now.getFullYear());
  const podhu = profile.lastPodhuDefaults
    ? { ...profile.lastPodhuDefaults }
    : createDefaultPodhu(profile);
  const kudikanakku = profile.lastKudikanakkuDefaults
    ? JSON.parse(JSON.stringify(profile.lastKudikanakkuDefaults)) as KudikanakkuData
    : createEmptyKudikanakku();

  // Only prefill teachers added in the Teacher Roster (never auto-add the portal user)
  const teacherDetails: TeacherRosterRow[] = (profile.teachers || []).map((t) => ({
    ...createEmptyTeacherRow(),
    ...t,
    basicPay: (localSalaries && localSalaries[t.id]) || t.basicPay || '',
  }));

  const classes = getClassesForSchoolCategory(podhu.schoolCategory);
  const studentAttendance = classes.map((cls) => createEmptyStudentRow(cls, ''));

  return {
    month,
    year,
    podhu,
    kudikanakku,
    workingTeachersCounts: {
      hm: 0,
      tamilTeacher: 0,
      physicalEd: 0,
      craftTeacher: 0,
      sgt: teacherDetails.length,
      others: 0,
    },
    teacherDetails,
    studentAttendance,
    declarationPlace: podhu.schoolPlace || profile.villagePanchayat || '',
    declarationDate: now.toISOString().slice(0, 10),
    updatedAt: now.toISOString(),
  };
}
