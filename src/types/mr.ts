export interface TeacherRosterRow {
  id: string;
  name: string;
  designation: string;
  qualification: string;
  scaleOfPay: string;
  dateOfBirth: string;
  dateOfJoining: string;
  aadhaarOrIfhrms: string;
  subjectHandled: string;
}

export interface SchoolProfile {
  schoolName: string;
  udiseCode: string;
  district: string;
  block: string;
  villagePanchayat: string;
  schoolType: string;
  medium: string;
  headmasterName: string;
  headmasterPhone: string;
  teachers: TeacherRosterRow[];
  updatedAt: string;
}

export interface ClassEnrolmentRow {
  className: string;
  boysOC: number;
  girlsOC: number;
  boysBC: number;
  girlsBC: number;
  boysMBC: number;
  girlsMBC: number;
  boysSC: number;
  girlsSC: number;
  boysST: number;
  girlsST: number;
  workingDays: number;
  totalAttendanceBoys: number;
  totalAttendanceGirls: number;
}

export interface TeacherAttendanceRow {
  id: string;
  name: string;
  designation: string;
  ifhrmsId: string;
  daysPresent: number;
  casualLeave: number;
  earnedLeave: number;
  medicalLeave: number;
  otherLeave: number;
  grossPay: number;
  deductions: number;
  netPay: number;
  remarks: string;
}

export interface MidDayMealData {
  beneficiariesEnrolled: number;
  mealsServedTotal: number;
  riceOpeningKg: number;
  riceReceivedKg: number;
  riceConsumedKg: number;
  dalConsumedKg: number;
  oilConsumedLitres: number;
  eggsDistributed: number;
  cookingCostSpent: number;
  organizerName: string;
}

export interface FreebiesAndSchemes {
  textbooksDistributed: string;
  notebooksDistributed: string;
  uniformsDistributed: string;
  bicyclesOrBags: string;
  scholarshipsClaimed: string;
  smcMeetingDate: string;
  smcMembersPresent: number;
  inspectionRemarks: string;
}

export interface MonthlyReturnData {
  id?: string;
  month: string;
  year: string;
  isSample?: boolean;
  driveJsonFileId?: string;
  drivePdfFileId?: string;
  // Section 1: Front Left (Page 1) - School & General Info + Enrolment Summary
  schoolName: string;
  udiseCode: string;
  district: string;
  block: string;
  villagePanchayat: string;
  schoolType: string;
  medium: string;
  totalWorkingDays: number;
  schoolStartDate: string;
  schoolEndDate: string;
  classEnrolment: ClassEnrolmentRow[];
  // Section 2: Front Right (Page 2) - Staff / Teacher Particulars & Attendance / Pay
  teacherAttendance: TeacherAttendanceRow[];
  sanctionedPosts: number;
  workingPosts: number;
  vacantPosts: number;
  // Section 3: Back Top Half (Page 3) - Mid-Day Meal (MDM) & Nutrition
  midDayMeal: MidDayMealData;
  // Section 4: Back Bottom Half (Page 4) - Schemes, SMC, Inspection & Declaration
  schemes: FreebiesAndSchemes;
  headmasterName: string;
  declarationDate: string;
  declarationPlace: string;
  updatedAt: string;
}

export interface SavedMRPair {
  key: string;
  month: string;
  year: string;
  modifiedTime: string;
  pdfFileId?: string;
  pdfFileName?: string;
  pdfWebContentLink?: string;
  jsonFileId?: string;
  jsonFileName?: string;
}
