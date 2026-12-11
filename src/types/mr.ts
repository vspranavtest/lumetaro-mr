export type SchoolCategory = 'தொடக்கப்பள்ளி' | 'நடுநிலைப்பள்ளி';

export interface TeacherRosterRow {
  id: string;
  name: string;
  designation: string;
  grade: string;
  gender: 'ஆண்' | 'பெண்' | 'மற்றவை' | '';
  religion: string;
  caste: string;
  community: string; // SC / SC-A / ST / BC / BC-M / MBC / DNC / OC
  classesHandled: string; // e.g. I முதல் V வரை
  appointmentType: 'நிரந்தரம்' | 'தற்காலிகம்' | '';
  dateOfBirth: string;
  firstJoiningDate: string;
  schoolJoiningDate: string;
  generalQualification: string;
  professionalQualification: string;
  otherTrainings: string;
  leaveDetails: string; // மருத்துவ விடுப்பு ஈட்டிய விடுப்பு விபரம்
  gpfAccountNo: string; // சேமநலநிதி சந்தா எண்
  gpfSubscription: string; // சேமநலநிதி சந்தா தொகை ரூ.
  licPolicyNo: string; // ஆயுள் காப்பீடு பாலிசி எண்
  licAmount: string; // ஆயுள் காப்பீடு தொகை ரூ.
  basicPay: string; // அடிப்படை ஊதியம் (kept private locally / Drive only)
  residentialPlace: string; // குடியிருக்கும் ஊர்
  remarks: string; // குறிப்பு
}

export interface SanctionedPostCounts {
  hm: number; // த.ஆ.
  tamilTeacher: number; // தமிழ் ஆ.
  physicalEd: number; // உ.க.ஆ.
  craftTeacher: number; // கைதொ.ஆ.
  sgt: number; // இ.நி.ஆ.
  others: number; // இதரர்
}

export interface SanitaryCounts {
  boysUrinal: string;
  boysToilet: string;
  girlsUrinal: string;
  girlsToilet: string;
  teachersUrinal: string;
  teachersToilet: string;
}

export interface KudikanakkuGroup4 {
  boys6to11: number;
  girls6to11: number;
  boys11to14: number;
  girls11to14: number;
}

export interface KudikanakkuVillagePopGroup {
  boys: number;
  girls: number;
}

export interface KudikanakkuRow4 {
  id: string;
  label: string;
  sc: KudikanakkuGroup4;
  scaSt: KudikanakkuGroup4;
  bcBcm: KudikanakkuGroup4;
  mbc: KudikanakkuGroup4;
  dncOc: KudikanakkuGroup4;
}

export interface KudikanakkuData {
  // Row 43-44: கிராமத்தின் ஜனத்தொகை (2 inputs per community: ஆண், பெண்)
  villagePopulation: {
    sc: KudikanakkuVillagePopGroup;
    scaSt: KudikanakkuVillagePopGroup;
    bcBcm: KudikanakkuVillagePopGroup;
    mbc: KudikanakkuVillagePopGroup;
    dncOc: KudikanakkuVillagePopGroup;
  };
  // Rows 45-49: 4 inputs per community (6-11 ஆண்/பெண், 11-14 ஆண்/பெண்)
  rows: KudikanakkuRow4[];
}

export interface PodhuViparangalData {
  schoolCategory: SchoolCategory;
  schoolPlace: string;
  schoolStartDate: string; // 1. பள்ளி திறந்த தேதி
  schoolStartOrder: string; // 1. மேற்படி உத்தரவு எண்ணும் தேதியும்
  recognizedClassFrom: string; // 2. Roman I-X
  recognizedClassTo: string;
  permanentOrderNoDate: string; // அ) நிரந்தரம் உத்தரவு எண்ணும் தேதியும்
  temporaryOrderNoDate: string; // ஆ) தற்காலிகம் உத்தரவு எண்ணும் தேதியும்
  recognitionExpiryDate: string; // அங்கீகாரம் முடியும் தேதி
  sanctionedPosts: SanctionedPostCounts;
  adminOfficePlace: string; // 3. ஊராட்சி ஒன்றியம் ____
  timingMorningFrom: string; // 4. காலை முதல்
  timingMorningTo: string; // காலை முடிய
  timingEveningFrom: string; // மாலை முதல்
  timingEveningTo: string; // மாலை முடிய
  weeklyHolidays: string; // 5. வாராந்திர விடுமுறை நாட்கள்
  buildingArea: string; // 6. அ) விஸ்தீரணம்
  buildingCapacity: string; // ஆ) எத்தனை பிள்ளைகளுக்கு இடவசதி உண்டு
  buildingOwnership: string; // இ) சொந்தமா? வாடகையா?
  buildingRent: string; // ஈ) வாடகையானால் வாடகைத் தொகை
  classroomCount: string; // உ) எத்தனை வகுப்பறைகள் உள்ளன?
  fireCertificate: string; // ஊ) தீயணைப்பு சான்று
  sanitaryCertificate: string; // எ) சுகாதார சான்று
  gardenArea: string; // 7. தோட்ட விஸ்தீரணம்
  playgroundArea: string; // 8. விளையாட்டுமிடம் விஸ்தீரணம்
  sanitary: SanitaryCounts; // 9. சுகாதார வசதிகள்
  drinkingWaterAvailable: string; // 10. குடிநீர் வசதி செய்யப்பட்டுள்ளதா?
  drinkingWaterMethod: string; // எந்த முறையில்?
  workingDaysThisMonth: string; // 11. அ) இம்மாதம்
  workingDaysFromJune: string; // ஆ) ஜூன் மாதம் முதல் மொத்த நாட்கள்
  midDayMealCount: string; // 12. மதிய உணவு உண்ணும் மாணவர்களின் எண்ணிக்கை
  beoVisitDate: string; // 13. வட்டாரக் கல்வி அலுவலர் பார்வை தேதி
  auditDate: string; // தணிக்கை செய்த தேதி
}

export interface CommunityAttendancePair {
  regBoys: number; // பதிவு ஆ
  regGirls: number; // பதிவு பெ
  attBoys: number; // வருகை ஆ
  attGirls: number; // வருகை பெ
}

export interface StudentAttendanceRow {
  id: string;
  className: string; // I .. X
  sectionName: string; // e.g. A, E, M, T
  openingBoys: number; // மாத துவக்கத்தில் சேரல் ஆண்
  openingGirls: number; // மாத துவக்கத்தில் சேரல் பெண்
  admittedBoys: number; // சேர்ந்தவர்கள் ஆண்
  admittedGirls: number; // சேர்ந்தவர்கள் பெண்
  leftBoys: number; // விட்டவர்கள் ஆண்
  leftGirls: number; // விட்டவர்கள் பெண்
  closingBoys: number; // நாளது மாத முடிவில் சேரல் ஆண்
  closingGirls: number; // நாளது மாத முடிவில் சேரல் பெண்
  avgAttendanceBoys: number; // நாளது மாத சராசரி ஆஜர் ஆண்
  avgAttendanceGirls: number; // நாளது மாத சராசரி ஆஜர் பெண்
  sc: CommunityAttendancePair;
  sca: CommunityAttendancePair;
  st: CommunityAttendancePair;
  bcBcm: CommunityAttendancePair;
  mbc: CommunityAttendancePair;
  dncOc: CommunityAttendancePair;
  remarks: string; // குறிப்பு
}

export interface SchoolProfile {
  ownerName?: string;
  ownerEmail?: string;
  ownerDesignation?: string;
  ownerPhotoDataUrl?: string;
  profileCompleted?: boolean;
  reportsSavedCount?: number;
  lastReportPeriod?: string;
  schoolCategory?: SchoolCategory;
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
  // Prefilled defaults from last saved MR (non-sensitive school details & kudikanakku)
  lastPodhuDefaults?: PodhuViparangalData;
  lastKudikanakkuDefaults?: KudikanakkuData;
  createdAt?: string;
  updatedAt: string;
}

export interface AdminTeacherRecord {
  uid: string;
  profile: SchoolProfile;
}

export interface UsageStats {
  firstUsedAt: string;
}

export interface MonthlyReturnData {
  id?: string;
  month: string; // Tamil month name
  year: string; // e.g. 2026
  customFileName?: string;
  driveJsonFileId?: string;
  drivePdfFileId?: string;
  // Page 1: பொது விபரங்கள் & குடிக்கணக்கு விபரம்
  podhu: PodhuViparangalData;
  kudikanakku: KudikanakkuData;
  // Pages 2 & 3: ஆசிரியர்கள் விபரம்
  workingTeachersCounts: SanctionedPostCounts;
  teacherDetails: TeacherRosterRow[];
  // Page 4: மாணவர் வருகை விபரம்
  studentAttendance: StudentAttendanceRow[];
  declarationPlace: string; // இடம்
  declarationDate: string; // தேதி
  updatedAt: string;
}

export interface SavedMRPair {
  key: string;
  displayName: string;
  month: string;
  year: string;
  modifiedTime: string;
  pdfFileId?: string;
  pdfFileName?: string;
  pdfWebContentLink?: string;
  jsonFileId?: string;
  jsonFileName?: string;
}
