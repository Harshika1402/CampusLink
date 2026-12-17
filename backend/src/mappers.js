function mapUserFromDB(row) {
  return {
    id: row.id,
    name: row.full_name,
    email: row.email,
    role: row.role,
    avatarUrl: row.avatar_url || undefined,
    department: row.department || undefined,
  };
}

function mapStudentFromDB(row) {
  return {
    id: row.id,
    userId: row.user_id,
    fullName: (row.profiles && row.profiles.full_name) || row.full_name || 'Student',
    email: (row.profiles && row.profiles.email) || row.email || '',
    universityId: row.university_id,
    phone: row.phone || '',
    branch: row.branch,
    degree: row.degree || 'B.Tech',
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
    profileCompletionPercentage: row.profile_completion_percentage ?? 50,
    placementStatus: row.placement_status || 'Not Placed',
  };
}

function mapDriveFromDB(row) {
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
    stipendMonthly: row.stipend_monthly != null ? Number(row.stipend_monthly) : undefined,
    applicationDeadline: row.application_deadline,
    driveDate: row.drive_date,
    selectionRounds: row.selection_rounds || [],
    eligibleBranches: row.eligible_branches || [],
    minCgpa: Number(row.min_cgpa),
    maxBacklogs: row.max_backlogs,
    minTenthPercentage: row.min_tenth_percentage != null ? Number(row.min_tenth_percentage) : 60,
    minTwelfthPercentage: row.min_twelfth_percentage != null ? Number(row.min_twelfth_percentage) : 60,
    allowedGraduationYears: row.allowed_graduation_years || [2026],
    requiredSkills: row.required_skills || [],
    otherConditions: row.other_conditions || undefined,
    status: row.status,
    totalApplicants: row.total_applicants || 0,
    shortlistedCount: row.shortlisted_count || 0,
    selectedCount: row.selected_count || 0,
    createdBy: row.created_by || 'user-admin-1',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapApplicationFromDB(row) {
  return {
    id: row.id,
    driveId: row.drive_id,
    studentId: row.student_id,
    drive: row.placement_drives ? mapDriveFromDB(row.placement_drives) : undefined,
    student: row.student_profiles ? mapStudentFromDB(row.student_profiles) : undefined,
    status: row.status,
    currentRound: row.current_round,
    appliedAt: row.applied_at,
    updatedAt: row.updated_at,
    resumeUrl: row.resume_url || undefined,
    feedback: row.feedback || undefined,
    history: (row.application_status_history || []).map((h) => ({
      status: h.status,
      roundName: h.round_name,
      timestamp: h.timestamp,
      updatedBy: h.updated_by || 'Placement Cell',
      remarks: h.remarks || undefined,
    })),
  };
}

function mapInterviewFromDB(row) {
  return {
    id: row.id,
    applicationId: row.application_id || '',
    driveId: row.drive_id,
    studentId: row.student_id,
    studentName:
      (row.student_profiles && row.student_profiles.profiles && row.student_profiles.profiles.full_name) ||
      'Candidate',
    companyName: (row.placement_drives && row.placement_drives.company_name) || 'Company',
    jobTitle: (row.placement_drives && row.placement_drives.job_title) || 'Role',
    roundName: row.round_name,
    scheduledAt: row.scheduled_at,
    mode: row.mode,
    locationOrLink: row.location_or_link,
    interviewerName: row.interviewer_name,
    status: row.status,
    feedback: row.feedback || undefined,
  };
}

function mapInternshipFromDB(row) {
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

function mapReferralFromDB(row) {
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

function mapMockDriveFromDB(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    rounds: row.rounds || [],
    durationMinutes: row.duration_minutes,
    totalMarks: row.total_marks,
    scheduledAt: row.scheduled_at,
    status: row.status,
    registeredCount: row.registered_count || 0,
    completedCount: row.completed_count || 0,
  };
}

function mapMockResultFromDB(row) {
  return {
    id: row.id,
    mockDriveId: row.mock_drive_id,
    mockTitle: (row.mock_drives && row.mock_drives.title) || 'Mock Drive',
    studentId: row.student_id,
    studentName:
      (row.student_profiles && row.student_profiles.profiles && row.student_profiles.profiles.full_name) ||
      'Student',
    aptitudeScore: Number(row.aptitude_score),
    codingScore: Number(row.coding_score),
    interviewScore: Number(row.interview_score),
    totalScore: Number(row.total_score),
    percentile: Number(row.percentile),
    strengths: row.strengths || [],
    areasToImprove: row.areas_to_improve || [],
    overallAssessment: row.overall_assessment || '',
    completedAt: row.completed_at,
  };
}

function mapNotificationFromDB(row) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    message: row.message,
    type: row.type,
    link: row.link || undefined,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

function mapAuditLogFromDB(row) {
  return {
    id: row.id,
    actorName: row.actor_name,
    actorRole: row.actor_role,
    action: row.action,
    targetType: row.target_type,
    targetId: row.target_id,
    targetTitle: row.target_title,
    details: row.details,
    ipAddress: row.ip_address || '127.0.0.1',
    timestamp: row.timestamp,
  };
}

function mapNocFromDB(row) {
  return {
    id: row.id,
    studentName: row.student_name,
    universityId: row.university_id,
    branch: row.branch,
    companyName: row.company_name,
    duration: row.duration,
    stipend: row.stipend,
    startDate: row.start_date,
    status: row.status,
    remarks: row.remarks || undefined,
  };
}

module.exports = {
  mapUserFromDB,
  mapStudentFromDB,
  mapDriveFromDB,
  mapApplicationFromDB,
  mapInterviewFromDB,
  mapInternshipFromDB,
  mapReferralFromDB,
  mapMockDriveFromDB,
  mapMockResultFromDB,
  mapNotificationFromDB,
  mapAuditLogFromDB,
  mapNocFromDB,
};
