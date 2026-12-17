import { supabase, isSupabaseConfigured } from "./client";
import {
  PlacementDrive,
  DriveApplication,
  StudentProfile,
  InterviewSchedule,
  InternshipOpportunity,
  AlumniReferral,
  ApplicationStatus,
  UserRole,
  DriveStatus,
  EmploymentType,
} from "@/types";

interface DBProfileRow {
  full_name?: string;
  email?: string;
}

interface DBDriveRow {
  id: string;
  company_name: string;
  company_logo?: string | null;
  company_tier: PlacementDrive["companyTier"];
  job_title: string;
  job_description: string;
  job_location: string;
  employment_type: EmploymentType;
  ctc_lpa: number | string;
  stipend_monthly?: number | string | null;
  application_deadline: string;
  drive_date: string;
  selection_rounds?: string[];
  eligible_branches?: string[];
  min_cgpa: number | string;
  max_backlogs: number;
  min_tenth_percentage?: number | string | null;
  min_twelfth_percentage?: number | string | null;
  allowed_graduation_years?: number[];
  required_skills?: string[];
  other_conditions?: string | null;
  status: DriveStatus;
  total_applicants?: number;
  shortlisted_count?: number;
  selected_count?: number;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

interface DBStudentRow {
  id: string;
  user_id: string;
  profiles?: DBProfileRow | null;
  university_id: string;
  phone?: string | null;
  branch: string;
  degree?: string;
  graduation_year: number;
  cgpa: number | string;
  tenth_percentage: number | string;
  twelfth_percentage: number | string;
  active_backlogs: number;
  history_of_backlogs: number;
  skills?: string[];
  projects?: StudentProfile["projects"];
  certifications?: StudentProfile["certifications"];
  internships?: StudentProfile["internships"];
  resume_url?: string | null;
  github_url?: string | null;
  linkedin_url?: string | null;
  portfolio_url?: string | null;
  bio?: string | null;
  profile_completion_percentage?: number | null;
  placement_status?: StudentProfile["placementStatus"];
}

interface DBStatusHistoryRow {
  status: ApplicationStatus;
  round_name: string;
  timestamp: string;
  updated_by?: string | null;
  remarks?: string | null;
}

interface DBApplicationRow {
  id: string;
  drive_id: string;
  student_id: string;
  placement_drives?: DBDriveRow | null;
  student_profiles?: DBStudentRow | null;
  status: ApplicationStatus;
  current_round: string;
  resume_url?: string | null;
  feedback?: string | null;
  applied_at: string;
  updated_at: string;
  application_status_history?: DBStatusHistoryRow[];
}

interface DBInterviewRow {
  id: string;
  application_id?: string | null;
  drive_id: string;
  student_id: string;
  student_profiles?: { profiles?: DBProfileRow | null } | null;
  placement_drives?: { company_name?: string; job_title?: string } | null;
  round_name: string;
  scheduled_at: string;
  mode: InterviewSchedule["mode"];
  location_or_link: string;
  interviewer_name: string;
  status: InterviewSchedule["status"];
  feedback?: string | null;
}

interface DBInternshipRow {
  id: string;
  company_name: string;
  company_logo?: string | null;
  role_title: string;
  duration: string;
  stipend_monthly: number | string;
  location: string;
  type: InternshipOpportunity["type"];
  required_skills?: string[];
  eligibility_summary: string;
  application_deadline: string;
  description: string;
  openings: number;
  status: InternshipOpportunity["status"];
  applied_count?: number;
  created_at: string;
}

interface DBReferralRow {
  id: string;
  alumni_name: string;
  alumni_batch: string;
  alumni_current_role: string;
  company_name: string;
  company_logo?: string | null;
  role_title: string;
  location: string;
  job_type: AlumniReferral["jobType"];
  experience_required: string;
  skills?: string[];
  referral_deadline: string;
  referral_instructions: string;
  contact_email: string;
  openings: number;
  status: AlumniReferral["status"];
  created_at: string;
}

export function mapDriveFromDB(row: DBDriveRow): PlacementDrive {
  return {
    id: row.id,
    companyName: row.company_name,
    companyLogo: row.company_logo || undefined,
    companyTier: row.company_tier,
    jobTitle: row.job_title,
    jobDescription: row.job_description,
    jobLocation: row.job_location,
    employmentType: row.employment_type,
    ctcLpa: Number(row.ctc_lpa),
    stipendMonthly: row.stipend_monthly ? Number(row.stipend_monthly) : undefined,
    applicationDeadline: row.application_deadline,
    driveDate: row.drive_date,
    selectionRounds: row.selection_rounds || [],
    eligibleBranches: row.eligible_branches || [],
    minCgpa: Number(row.min_cgpa),
    maxBacklogs: row.max_backlogs,
    minTenthPercentage: row.min_tenth_percentage ? Number(row.min_tenth_percentage) : 60,
    minTwelfthPercentage: row.min_twelfth_percentage ? Number(row.min_twelfth_percentage) : 60,
    allowedGraduationYears: row.allowed_graduation_years || [2026],
    requiredSkills: row.required_skills || [],
    otherConditions: row.other_conditions || undefined,
    status: row.status,
    totalApplicants: row.total_applicants || 0,
    shortlistedCount: row.shortlisted_count || 0,
    selectedCount: row.selected_count || 0,
    createdBy: row.created_by || "Placement Admin",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapStudentFromDB(row: DBStudentRow): StudentProfile {
  return {
    id: row.id,
    userId: row.user_id,
    fullName: row.profiles?.full_name || "Student",
    email: row.profiles?.email || "",
    universityId: row.university_id,
    phone: row.phone || "",
    branch: row.branch,
    degree: row.degree || "B.Tech",
    graduationYear: row.graduation_year,
    cgpa: Number(row.cgpa),
    tenthPercentage: Number(row.tenth_percentage),
    twelfthPercentage: Number(row.twelfth_percentage),
    activeBacklogs: row.active_backlogs,
    historyOfBacklogs: row.history_of_backlogs,
    skills: row.skills || [],
    projects: row.projects || [],
    certifications: row.certifications || [],
    internships: row.internships || [],
    resumeUrl: row.resume_url || undefined,
    githubUrl: row.github_url || undefined,
    linkedinUrl: row.linkedin_url || undefined,
    portfolioUrl: row.portfolio_url || undefined,
    bio: row.bio || undefined,
    profileCompletionPercentage: row.profile_completion_percentage || 50,
    placementStatus: row.placement_status || "Not Placed",
  };
}

export function mapApplicationFromDB(row: DBApplicationRow): DriveApplication {
  return {
    id: row.id,
    driveId: row.drive_id,
    studentId: row.student_id,
    drive: row.placement_drives ? mapDriveFromDB(row.placement_drives) : undefined,
    student: row.student_profiles ? mapStudentFromDB(row.student_profiles) : undefined,
    status: row.status,
    currentRound: row.current_round,
    resumeUrl: row.resume_url || undefined,
    feedback: row.feedback || undefined,
    appliedAt: row.applied_at,
    updatedAt: row.updated_at,
    history: (row.application_status_history || []).map((h) => ({
      status: h.status,
      roundName: h.round_name,
      timestamp: h.timestamp,
      updatedBy: h.updated_by || "Placement Cell",
      remarks: h.remarks || undefined,
    })),
  };
}

export function mapInterviewFromDB(row: DBInterviewRow): InterviewSchedule {
  return {
    id: row.id,
    applicationId: row.application_id || "",
    driveId: row.drive_id,
    studentId: row.student_id,
    studentName: row.student_profiles?.profiles?.full_name || "Candidate",
    companyName: row.placement_drives?.company_name || "Company",
    jobTitle: row.placement_drives?.job_title || "Role",
    roundName: row.round_name,
    scheduledAt: row.scheduled_at,
    mode: row.mode,
    locationOrLink: row.location_or_link,
    interviewerName: row.interviewer_name,
    status: row.status,
    feedback: row.feedback || undefined,
  };
}

export function mapInternshipFromDB(row: DBInternshipRow): InternshipOpportunity {
  return {
    id: row.id,
    companyName: row.company_name,
    companyLogo: row.company_logo || undefined,
    roleTitle: row.role_title,
    duration: row.duration,
    stipendMonthly: Number(row.stipend_monthly),
    location: row.location,
    type: row.type,
    requiredSkills: row.required_skills || [],
    eligibilitySummary: row.eligibility_summary,
    applicationDeadline: row.application_deadline,
    description: row.description,
    openings: row.openings,
    status: row.status,
    appliedCount: row.applied_count || 0,
    createdAt: row.created_at,
  };
}

export function mapAlumniReferralFromDB(row: DBReferralRow): AlumniReferral {
  return {
    id: row.id,
    alumniName: row.alumni_name,
    alumniBatch: row.alumni_batch,
    alumniCurrentRole: row.alumni_current_role,
    companyName: row.company_name,
    companyLogo: row.company_logo || undefined,
    roleTitle: row.role_title,
    location: row.location,
    jobType: row.job_type,
    experienceRequired: row.experience_required,
    skills: row.skills || [],
    referralDeadline: row.referral_deadline,
    referralInstructions: row.referral_instructions,
    contactEmail: row.contact_email,
    openings: row.openings,
    status: row.status,
    createdAt: row.created_at,
  };
}

export async function fetchLivePlacementDrives(): Promise<PlacementDrive[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from("placement_drives")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return ((data as DBDriveRow[]) || []).map(mapDriveFromDB);
  } catch (err) {
    console.warn("Error fetching placement drives from Supabase:", err);
    return null;
  }
}

export async function fetchLiveApplications(): Promise<DriveApplication[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from("drive_applications")
      .select(
        `*, placement_drives (*), student_profiles (*, profiles (*)), application_status_history (*)`
      )
      .order("applied_at", { ascending: false });
    if (error) throw error;
    return ((data as DBApplicationRow[]) || []).map(mapApplicationFromDB);
  } catch (err) {
    console.warn("Error fetching applications from Supabase:", err);
    return null;
  }
}

export async function fetchLiveStudents(): Promise<StudentProfile[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from("student_profiles")
      .select(`*, profiles (*)`);
    if (error) throw error;
    return ((data as DBStudentRow[]) || []).map(mapStudentFromDB);
  } catch (err) {
    console.warn("Error fetching students from Supabase:", err);
    return null;
  }
}

export async function fetchLiveInterviews(): Promise<InterviewSchedule[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from("interviews")
      .select(`*, placement_drives (company_name, job_title), student_profiles (profiles (full_name))`)
      .order("scheduled_at", { ascending: true });
    if (error) throw error;
    return ((data as DBInterviewRow[]) || []).map(mapInterviewFromDB);
  } catch (err) {
    console.warn("Error fetching interviews from Supabase:", err);
    return null;
  }
}

export async function fetchLiveInternships(): Promise<InternshipOpportunity[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from("internship_opportunities")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return ((data as DBInternshipRow[]) || []).map(mapInternshipFromDB);
  } catch (err) {
    console.warn("Error fetching internships from Supabase:", err);
    return null;
  }
}

export async function fetchLiveAlumniReferrals(): Promise<AlumniReferral[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from("alumni_referrals")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return ((data as DBReferralRow[]) || []).map(mapAlumniReferralFromDB);
  } catch (err) {
    console.warn("Error fetching alumni referrals from Supabase:", err);
    return null;
  }
}

export async function syncCreateDriveToSupabase(drive: PlacementDrive): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const { error } = await supabase.from("placement_drives").insert({
      company_name: drive.companyName,
      company_logo: drive.companyLogo,
      company_tier: drive.companyTier,
      job_title: drive.jobTitle,
      job_description: drive.jobDescription,
      job_location: drive.jobLocation,
      employment_type: drive.employmentType,
      ctc_lpa: drive.ctcLpa,
      stipend_monthly: drive.stipendMonthly,
      application_deadline: drive.applicationDeadline,
      drive_date: drive.driveDate,
      selection_rounds: drive.selectionRounds,
      eligible_branches: drive.eligibleBranches,
      min_cgpa: drive.minCgpa,
      max_backlogs: drive.maxBacklogs,
      min_tenth_percentage: drive.minTenthPercentage,
      min_twelfth_percentage: drive.minTwelfthPercentage,
      allowed_graduation_years: drive.allowedGraduationYears,
      required_skills: drive.requiredSkills,
      status: drive.status,
    });
    return !error;
  } catch (err) {
    console.warn("Failed to sync drive to Supabase:", err);
    return false;
  }
}

export async function syncApplicationStatusToSupabase(
  applicationId: string,
  newStatus: ApplicationStatus,
  roundName?: string,
  remarks?: string
): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const { error: updateError } = await supabase
      .from("drive_applications")
      .update({
        status: newStatus,
        current_round: roundName || newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", applicationId);

    if (updateError) throw updateError;

    await supabase.from("application_status_history").insert({
      application_id: applicationId,
      status: newStatus,
      round_name: roundName || newStatus,
      remarks: remarks || "",
      timestamp: new Date().toISOString(),
    });

    return true;
  } catch (err) {
    console.warn("Failed to sync application status to Supabase:", err);
    return false;
  }
}

export async function signInWithSupabase(email: string, password: string) {
  if (!isSupabaseConfigured) {
    return {
      data: { user: null, session: null },
      error: new Error("Supabase credentials not configured in environment."),
    };
  }
  return await supabase.auth.signInWithPassword({ email, password });
}

export async function signUpWithSupabase(
  email: string,
  password: string,
  fullName: string,
  role: UserRole
) {
  if (!isSupabaseConfigured) {
    return {
      data: { user: null, session: null },
      error: new Error("Supabase credentials not configured in environment."),
    };
  }
  return await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        role,
      },
    },
  });
}

export async function signOutFromSupabase() {
  if (!isSupabaseConfigured) return;
  await supabase.auth.signOut();
}
