"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  User,
  UserRole,
  StudentProfile,
  PlacementDrive,
  DriveApplication,
  InterviewSchedule,
  InternshipOpportunity,
  AlumniReferral,
  MockDrive,
  MockResult,
  InAppNotification,
  AuditLogEntry,
  ApplicationStatus,
  DriveStatus,
  NOCRequest,
} from "@/types";
import {
  MOCK_USERS,
  MOCK_STUDENT_PROFILES,
  MOCK_PLACEMENT_DRIVES,
  MOCK_APPLICATIONS,
  MOCK_INTERVIEWS,
  MOCK_INTERNSHIPS,
  MOCK_ALUMNI_REFERRALS,
  MOCK_MOCK_DRIVES,
  MOCK_MOCK_RESULTS,
  MOCK_NOTIFICATIONS,
  MOCK_AUDIT_LOGS,
} from "./mock-data";
import { isSupabaseConfigured } from "./supabase/client";
import {
  fetchLivePlacementDrives,
  fetchLiveApplications,
  fetchLiveStudents,
  fetchLiveInterviews,
  fetchLiveInternships,
  fetchLiveAlumniReferrals,
  syncCreateDriveToSupabase,
  syncApplicationStatusToSupabase,
} from "./supabase/service";

const INITIAL_NOC_REQUESTS: NOCRequest[] = [
  {
    id: "noc-101",
    studentName: "Aarav Sharma",
    universityId: "2022CSB1042",
    branch: "Computer Science & Engineering",
    companyName: "Microsoft India R&D",
    duration: "6 Months (Jan - Jun 2026)",
    stipend: "₹1,25,000 / month",
    startDate: "2026-01-05",
    status: "Pending Verification",
  },
  {
    id: "noc-102",
    studentName: "Priya Nair",
    universityId: "2022ITB1088",
    branch: "Information Technology",
    companyName: "Amazon Development Centre",
    duration: "6 Months (Jan - Jun 2026)",
    stipend: "₹1,10,000 / month",
    startDate: "2026-01-10",
    status: "Approved",
    remarks: "Attendance and course credits cleared by Academic Dean.",
  },
  {
    id: "noc-103",
    studentName: "Rohan Varma",
    universityId: "2022ECB1015",
    branch: "Electronics & Communication",
    companyName: "Qualcomm Wireless Systems",
    duration: "6 Months (Jan - Jun 2026)",
    stipend: "₹75,000 / month",
    startDate: "2026-01-12",
    status: "Pending Verification",
  },
  {
    id: "noc-104",
    studentName: "Sneha Patel",
    universityId: "2022CSB1102",
    branch: "Computer Science & Engineering",
    companyName: "Goldman Sachs Services",
    duration: "Summer 2026 (2 Months)",
    stipend: "₹1,00,000 / month",
    startDate: "2026-05-15",
    status: "Approved",
  },
];

interface PlacementStoreContextType {
  isLiveSupabaseConnected: boolean;
  currentUser: User;
  currentRole: UserRole;
  currentStudent: StudentProfile;
  users: User[];
  students: StudentProfile[];
  drives: PlacementDrive[];
  applications: DriveApplication[];
  interviews: InterviewSchedule[];
  internships: InternshipOpportunity[];
  alumniReferrals: AlumniReferral[];
  mockDrives: MockDrive[];
  mockResults: MockResult[];
  notifications: InAppNotification[];
  auditLogs: AuditLogEntry[];
  nocRequests: NOCRequest[];

  // Actions
  switchRole: (role: UserRole) => void;
  switchUser: (userId: string) => void;
  setSessionUser: (user: User, studentProfile?: StudentProfile | null) => void;
  updateStudentProfile: (profile: Partial<StudentProfile>) => void;
  createDrive: (
    drive: Omit<
      PlacementDrive,
      "id" | "createdAt" | "updatedAt" | "totalApplicants" | "shortlistedCount" | "selectedCount"
    >
  ) => PlacementDrive;
  updateDrive: (id: string, updates: Partial<PlacementDrive>) => void;
  updateDriveStatus: (id: string, status: DriveStatus) => void;
  duplicateDrive: (id: string) => void;
  applyToDrive: (driveId: string) => { success: boolean; message: string };
  updateApplicationStatus: (
    applicationId: string,
    newStatus: ApplicationStatus,
    roundName?: string,
    remarks?: string
  ) => void;
  scheduleInterview: (interview: Omit<InterviewSchedule, "id" | "status">) => void;
  createInternship: (
    internship: Omit<InternshipOpportunity, "id" | "createdAt" | "appliedCount">
  ) => void;
  applyToInternship: (internshipId: string) => void;
  createAlumniReferral: (referral: Omit<AlumniReferral, "id" | "createdAt">) => void;
  createMockDrive: (
    drive: Omit<MockDrive, "id" | "registeredCount" | "completedCount">
  ) => void;
  updateNocRequestStatus: (
    id: string,
    status: NOCRequest["status"],
    remarks?: string
  ) => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  recordAuditLog: (
    action: string,
    targetType: AuditLogEntry["targetType"],
    targetId: string,
    targetTitle: string,
    details: string
  ) => void;
  resetToDefaultData: () => void;
}

const PlacementStoreContext = createContext<PlacementStoreContextType | null>(null);

const STORAGE_KEY_PREFIX = "placement_portal_state_v2";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "/api/backend";

function createUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

async function apiRequest(path: string, options?: RequestInit): Promise<Response | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers || {}),
      },
      ...options,
    });
    return res;
  } catch {
    return null;
  }
}

export function PlacementStoreProvider({ children }: { children: React.ReactNode }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLiveSupabaseConnected, setIsLiveSupabaseConnected] = useState(false);
  const [currentUser, setCurrentUser] = useState<User>(MOCK_USERS[0]);
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [students, setStudents] = useState<StudentProfile[]>(MOCK_STUDENT_PROFILES);
  const [drives, setDrives] = useState<PlacementDrive[]>(MOCK_PLACEMENT_DRIVES);
  const [applications, setApplications] = useState<DriveApplication[]>(MOCK_APPLICATIONS);
  const [interviews, setInterviews] = useState<InterviewSchedule[]>(MOCK_INTERVIEWS);
  const [internships, setInternships] = useState<InternshipOpportunity[]>(MOCK_INTERNSHIPS);
  const [alumniReferrals, setAlumniReferrals] = useState<AlumniReferral[]>(MOCK_ALUMNI_REFERRALS);
  const [mockDrives, setMockDrives] = useState<MockDrive[]>(MOCK_MOCK_DRIVES);
  const [mockResults, setMockResults] = useState<MockResult[]>(MOCK_MOCK_RESULTS);
  const [notifications, setNotifications] = useState<InAppNotification[]>(MOCK_NOTIFICATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(MOCK_AUDIT_LOGS);
  const [nocRequests, setNocRequests] = useState<NOCRequest[]>(INITIAL_NOC_REQUESTS);

  // Bootstrap from Supabase (direct client or Express + Supabase backend) with localStorage fallback
  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const savedUserRaw =
        typeof window !== "undefined"
          ? localStorage.getItem(`${STORAGE_KEY_PREFIX}_user`)
          : null;

      // 1. Direct Supabase client sync if NEXT_PUBLIC_SUPABASE_* env vars are set
      if (isSupabaseConfigured) {
        try {
          const [
            liveDrives,
            liveApps,
            liveStudents,
            liveInterviews,
            liveInternships,
            liveReferrals,
          ] = await Promise.all([
            fetchLivePlacementDrives(),
            fetchLiveApplications(),
            fetchLiveStudents(),
            fetchLiveInterviews(),
            fetchLiveInternships(),
            fetchLiveAlumniReferrals(),
          ]);

          if (!cancelled) {
            if (liveDrives && liveDrives.length > 0) setDrives(liveDrives);
            if (liveApps && liveApps.length > 0) setApplications(liveApps);
            if (liveStudents && liveStudents.length > 0) setStudents(liveStudents);
            if (liveInterviews && liveInterviews.length > 0) setInterviews(liveInterviews);
            if (liveInternships && liveInternships.length > 0) setInternships(liveInternships);
            if (liveReferrals && liveReferrals.length > 0) setAlumniReferrals(liveReferrals);
            if (savedUserRaw) setCurrentUser(JSON.parse(savedUserRaw) as User);
            setIsLiveSupabaseConnected(true);
            setIsLoaded(true);
            return;
          }
        } catch (err) {
          console.warn("Supabase direct sync fallback active:", err);
        }
      }

      // 2. Try Express + Supabase backend server
      const res = await apiRequest("/portal/bootstrap");
      if (cancelled) return;

      if (res && res.ok) {
        try {
          const payload = await res.json();
          const data = payload?.data;
          if (data && !cancelled) {
            if (Array.isArray(data.users) && data.users.length > 0) setUsers(data.users);
            if (Array.isArray(data.students) && data.students.length > 0) setStudents(data.students);
            if (Array.isArray(data.drives)) setDrives(data.drives);
            if (Array.isArray(data.applications)) setApplications(data.applications);
            if (Array.isArray(data.interviews)) setInterviews(data.interviews);
            if (Array.isArray(data.internships)) setInternships(data.internships);
            if (Array.isArray(data.alumniReferrals)) setAlumniReferrals(data.alumniReferrals);
            if (Array.isArray(data.mockDrives)) setMockDrives(data.mockDrives);
            if (Array.isArray(data.mockResults)) setMockResults(data.mockResults);
            if (Array.isArray(data.notifications)) setNotifications(data.notifications);
            if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
            if (Array.isArray(data.nocRequests)) setNocRequests(data.nocRequests);

            if (savedUserRaw) {
              const parsedUser = JSON.parse(savedUserRaw) as User;
              const matched = (data.users as User[] | undefined)?.find(
                (u) => u.id === parsedUser.id || u.email === parsedUser.email
              );
              setCurrentUser(matched || parsedUser);
            } else if (Array.isArray(data.users) && data.users.length > 0) {
              setCurrentUser(data.users[0]);
            }

            setIsLiveSupabaseConnected(Boolean(payload?.isSupabaseConfigured));
            setIsLoaded(true);
            return;
          }
        } catch (err) {
          console.warn("Backend bootstrap parse fallback active:", err);
        }
      }

      // 3. Offline / browser storage fallback
      if (!cancelled) {
        try {
          if (savedUserRaw) setCurrentUser(JSON.parse(savedUserRaw) as User);
          const savedDrives = localStorage.getItem(`${STORAGE_KEY_PREFIX}_drives`);
          const savedApps = localStorage.getItem(`${STORAGE_KEY_PREFIX}_apps`);
          const savedStudents = localStorage.getItem(`${STORAGE_KEY_PREFIX}_students`);
          const savedInterviews = localStorage.getItem(`${STORAGE_KEY_PREFIX}_interviews`);
          const savedInternships = localStorage.getItem(`${STORAGE_KEY_PREFIX}_internships`);
          const savedReferrals = localStorage.getItem(`${STORAGE_KEY_PREFIX}_referrals`);
          const savedLogs = localStorage.getItem(`${STORAGE_KEY_PREFIX}_logs`);
          const savedNotifs = localStorage.getItem(`${STORAGE_KEY_PREFIX}_notifs`);
          const savedNocs = localStorage.getItem(`${STORAGE_KEY_PREFIX}_nocs`);

          if (savedDrives) setDrives(JSON.parse(savedDrives) as PlacementDrive[]);
          if (savedApps) setApplications(JSON.parse(savedApps) as DriveApplication[]);
          if (savedStudents) setStudents(JSON.parse(savedStudents) as StudentProfile[]);
          if (savedInterviews) setInterviews(JSON.parse(savedInterviews) as InterviewSchedule[]);
          if (savedInternships) setInternships(JSON.parse(savedInternships) as InternshipOpportunity[]);
          if (savedReferrals) setAlumniReferrals(JSON.parse(savedReferrals) as AlumniReferral[]);
          if (savedLogs) setAuditLogs(JSON.parse(savedLogs) as AuditLogEntry[]);
          if (savedNotifs) setNotifications(JSON.parse(savedNotifs) as InAppNotification[]);
          if (savedNocs) setNocRequests(JSON.parse(savedNocs) as NOCRequest[]);
        } catch (e) {
          console.error("Failed to load fallback state from localStorage:", e);
        } finally {
          setIsLoaded(true);
        }
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  // Save changes to localStorage
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}_user`, JSON.stringify(currentUser));
      localStorage.setItem(`${STORAGE_KEY_PREFIX}_drives`, JSON.stringify(drives));
      localStorage.setItem(`${STORAGE_KEY_PREFIX}_apps`, JSON.stringify(applications));
      localStorage.setItem(`${STORAGE_KEY_PREFIX}_students`, JSON.stringify(students));
      localStorage.setItem(`${STORAGE_KEY_PREFIX}_interviews`, JSON.stringify(interviews));
      localStorage.setItem(`${STORAGE_KEY_PREFIX}_internships`, JSON.stringify(internships));
      localStorage.setItem(`${STORAGE_KEY_PREFIX}_referrals`, JSON.stringify(alumniReferrals));
      localStorage.setItem(`${STORAGE_KEY_PREFIX}_logs`, JSON.stringify(auditLogs));
      localStorage.setItem(`${STORAGE_KEY_PREFIX}_notifs`, JSON.stringify(notifications));
      localStorage.setItem(`${STORAGE_KEY_PREFIX}_nocs`, JSON.stringify(nocRequests));
    } catch (e) {
      console.error("Failed to save state to localStorage:", e);
    }
  }, [
    isLoaded,
    currentUser,
    drives,
    applications,
    students,
    interviews,
    internships,
    alumniReferrals,
    auditLogs,
    notifications,
    nocRequests,
  ]);

  const currentStudent =
    students.find((s) => s.userId === currentUser.id) || students[0];

  const currentRole = currentUser.role;

  const pushNotification = useCallback((notif: InAppNotification) => {
    setNotifications((prev) => [notif, ...prev]);
    void apiRequest("/notifications", {
      method: "POST",
      body: JSON.stringify(notif),
    });
  }, []);

  const recordAuditLog = useCallback(
    (
      action: string,
      targetType: AuditLogEntry["targetType"],
      targetId: string,
      targetTitle: string,
      details: string
    ) => {
      const entry: AuditLogEntry = {
        id: createUuid(),
        actorName: currentUser.name,
        actorRole: currentUser.role,
        action,
        targetType,
        targetId,
        targetTitle,
        details,
        ipAddress: "10.0.4.18 (Campus Net)",
        timestamp: new Date().toISOString(),
      };
      setAuditLogs((prev) => [entry, ...prev]);
      void apiRequest("/audit-logs", {
        method: "POST",
        body: JSON.stringify(entry),
      });
    },
    [currentUser.name, currentUser.role]
  );

  const switchRole = (role: UserRole) => {
    const userForRole = users.find((u) => u.role === role) || {
      id: `user-${role.toLowerCase()}`,
      name: `${role.replace("_", " ")} Officer`,
      email: `${role.toLowerCase()}@university.edu.in`,
      role,
    };
    setCurrentUser(userForRole);
    recordAuditLog(
      "ROLE_SWITCH",
      "System",
      userForRole.id,
      userForRole.name,
      `Active role switched to ${role}`
    );
  };

  const switchUser = (userId: string) => {
    const user = users.find((u) => u.id === userId);
    if (user) {
      setCurrentUser(user);
    }
  };

  const setSessionUser = (user: User, studentProfile?: StudentProfile | null) => {
    setUsers((prev) => (prev.some((u) => u.id === user.id) ? prev : [...prev, user]));
    if (studentProfile) {
      setStudents((prev) =>
        prev.some((s) => s.id === studentProfile.id) ? prev : [...prev, studentProfile]
      );
    }
    setCurrentUser(user);
  };

  const updateStudentProfile = (updates: Partial<StudentProfile>) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id === currentStudent.id) {
          const updated = { ...s, ...updates };
          let filledCount = 0;
          const totalFields = 12;
          if (updated.fullName) filledCount++;
          if (updated.universityId) filledCount++;
          if (updated.email && updated.phone) filledCount++;
          if (updated.branch && updated.degree) filledCount++;
          if (updated.cgpa) filledCount++;
          if (updated.tenthPercentage && updated.twelfthPercentage) filledCount++;
          if (updated.skills && updated.skills.length > 0) filledCount++;
          if (updated.projects && updated.projects.length > 0) filledCount++;
          if (updated.certifications && updated.certifications.length > 0) filledCount++;
          if (updated.internships && updated.internships.length > 0) filledCount++;
          if (updated.resumeUrl) filledCount++;
          if (updated.linkedinUrl || updated.githubUrl) filledCount++;

          updated.profileCompletionPercentage = Math.round((filledCount / totalFields) * 100);
          return updated;
        }
        return s;
      })
    );

    void apiRequest(`/students/${encodeURIComponent(currentStudent.id)}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    });

    recordAuditLog(
      "PROFILE_UPDATED",
      "Student",
      currentStudent.id,
      currentStudent.fullName,
      "Updated student academic details or credentials"
    );
  };

  const createDrive = (
    driveData: Omit<
      PlacementDrive,
      "id" | "createdAt" | "updatedAt" | "totalApplicants" | "shortlistedCount" | "selectedCount"
    >
  ) => {
    const now = new Date().toISOString();
    const newDrive: PlacementDrive = {
      ...driveData,
      id: createUuid(),
      totalApplicants: 0,
      shortlistedCount: 0,
      selectedCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    setDrives((prev) => [newDrive, ...prev]);

    if (isSupabaseConfigured) {
      void syncCreateDriveToSupabase(newDrive);
    } else {
      void apiRequest("/drives", {
        method: "POST",
        body: JSON.stringify(newDrive),
      });
    }

    recordAuditLog(
      "DRIVE_CREATED",
      "Drive",
      newDrive.id,
      `${newDrive.companyName} - ${newDrive.jobTitle}`,
      `Created placement drive with CTC ${newDrive.ctcLpa} LPA and min CGPA ${newDrive.minCgpa}`
    );

    pushNotification({
      id: createUuid(),
      userId: currentStudent.userId,
      title: `New Placement Drive: ${newDrive.companyName}`,
      message: `${newDrive.companyName} has opened applications for ${newDrive.jobTitle} (₹${newDrive.ctcLpa} LPA).`,
      type: "drive",
      link: "/dashboard/student/drives",
      isRead: false,
      createdAt: now,
    });

    return newDrive;
  };

  const updateDrive = (id: string, updates: Partial<PlacementDrive>) => {
    setDrives((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d))
    );
    void apiRequest(`/drives/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    });
    recordAuditLog("DRIVE_UPDATED", "Drive", id, "Drive Updates", "Updated placement drive terms or criteria");
  };

  const updateDriveStatus = (id: string, status: DriveStatus) => {
    const drive = drives.find((d) => d.id === id);
    if (!drive) return;
    setDrives((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status, updatedAt: new Date().toISOString() } : d))
    );
    void apiRequest(`/drives/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    recordAuditLog(
      "DRIVE_STATUS_CHANGED",
      "Drive",
      id,
      drive.companyName,
      `Changed status from ${drive.status} to ${status}`
    );
  };

  const duplicateDrive = (id: string) => {
    const original = drives.find((d) => d.id === id);
    if (!original) return;
    const newId = createUuid();
    const now = new Date().toISOString();
    const duplicated: PlacementDrive = {
      ...original,
      id: newId,
      jobTitle: `${original.jobTitle} (Duplicate)`,
      status: "Draft",
      totalApplicants: 0,
      shortlistedCount: 0,
      selectedCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    setDrives((prev) => [duplicated, ...prev]);

    void apiRequest(`/drives/${encodeURIComponent(id)}/duplicate`, {
      method: "POST",
      body: JSON.stringify({ newId }),
    });

    recordAuditLog(
      "DRIVE_DUPLICATED",
      "Drive",
      duplicated.id,
      duplicated.jobTitle,
      `Cloned drive from ${original.companyName}`
    );
  };

  const applyToDrive = (driveId: string): { success: boolean; message: string } => {
    const existing = applications.find(
      (a) => a.driveId === driveId && a.studentId === currentStudent.id
    );
    if (existing) {
      return { success: false, message: "You have already submitted an application for this drive." };
    }

    const drive = drives.find((d) => d.id === driveId);
    if (!drive) {
      return { success: false, message: "Placement drive not found." };
    }

    const now = new Date().toISOString();
    const newApp: DriveApplication = {
      id: createUuid(),
      driveId,
      studentId: currentStudent.id,
      drive,
      student: currentStudent,
      status: "Applied",
      currentRound: "Application Submitted",
      appliedAt: now,
      updatedAt: now,
      resumeUrl: currentStudent.resumeUrl,
      history: [
        {
          status: "Applied",
          roundName: "Application Submission",
          timestamp: now,
          updatedBy: currentStudent.fullName,
          remarks: "Candidate verified credentials and applied through portal.",
        },
      ],
    };

    setApplications((prev) => [newApp, ...prev]);
    setDrives((prev) =>
      prev.map((d) =>
        d.id === driveId ? { ...d, totalApplicants: d.totalApplicants + 1 } : d
      )
    );

    void apiRequest("/applications", {
      method: "POST",
      body: JSON.stringify({
        id: newApp.id,
        driveId,
        studentId: currentStudent.id,
        resumeUrl: currentStudent.resumeUrl,
      }),
    });

    recordAuditLog(
      "APPLICATION_SUBMITTED",
      "Application",
      newApp.id,
      `${currentStudent.fullName} → ${drive.companyName}`,
      `Application submitted for ${drive.jobTitle}`
    );

    pushNotification({
      id: createUuid(),
      userId: currentStudent.userId,
      title: "Application Submitted Successfully",
      message: `Your application for ${drive.companyName} (${drive.jobTitle}) has been submitted for review.`,
      type: "application",
      link: "/dashboard/student/applications",
      isRead: false,
      createdAt: now,
    });

    return { success: true, message: "Application submitted successfully." };
  };

  const updateApplicationStatus = (
    applicationId: string,
    newStatus: ApplicationStatus,
    roundName?: string,
    remarks?: string
  ) => {
    const now = new Date().toISOString();
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === applicationId) {
          const historyEntry = {
            status: newStatus,
            roundName: roundName || newStatus,
            timestamp: now,
            updatedBy: currentUser.name,
            remarks: remarks || `Advanced to ${newStatus}`,
          };
          return {
            ...app,
            status: newStatus,
            currentRound: roundName || newStatus,
            feedback: remarks || app.feedback,
            updatedAt: now,
            history: [...app.history, historyEntry],
          };
        }
        return app;
      })
    );

    if (isSupabaseConfigured) {
      void syncApplicationStatusToSupabase(applicationId, newStatus, roundName, remarks);
    } else {
      void apiRequest(`/applications/${encodeURIComponent(applicationId)}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: newStatus,
          roundName,
          remarks,
          updatedBy: currentUser.name,
        }),
      });
    }

    const app = applications.find((a) => a.id === applicationId);
    if (app) {
      recordAuditLog(
        "APPLICATION_STATUS_UPDATED",
        "Application",
        applicationId,
        `${app.student?.fullName || "Student"} - ${app.drive?.companyName || "Drive"}`,
        `Changed status to ${newStatus} (${roundName || ""})`
      );

      pushNotification({
        id: createUuid(),
        userId: app.student?.userId || currentStudent.userId,
        title: `Application Status: ${newStatus}`,
        message: `${app.drive?.companyName || "Company"}: Your application status changed to '${newStatus}'.`,
        type: "application",
        link: "/dashboard/student/applications",
        isRead: false,
        createdAt: now,
      });
    }
  };

  const scheduleInterview = (data: Omit<InterviewSchedule, "id" | "status">) => {
    const newInterview: InterviewSchedule = {
      ...data,
      id: createUuid(),
      status: "Scheduled",
    };
    setInterviews((prev) => [newInterview, ...prev]);

    void apiRequest("/interviews", {
      method: "POST",
      body: JSON.stringify(newInterview),
    });

    recordAuditLog(
      "INTERVIEW_SCHEDULED",
      "Interview",
      newInterview.id,
      `${newInterview.studentName} - ${newInterview.companyName}`,
      `Scheduled ${newInterview.roundName} on ${new Date(newInterview.scheduledAt).toLocaleString()}`
    );

    pushNotification({
      id: createUuid(),
      userId: currentStudent.userId,
      title: `Interview Scheduled: ${newInterview.companyName}`,
      message: `${newInterview.roundName} scheduled for ${new Date(newInterview.scheduledAt).toLocaleDateString()}.`,
      type: "interview",
      link: "/dashboard/student/interviews",
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  };

  const createInternship = (
    data: Omit<InternshipOpportunity, "id" | "createdAt" | "appliedCount">
  ) => {
    const newInternship: InternshipOpportunity = {
      ...data,
      id: createUuid(),
      appliedCount: 0,
      createdAt: new Date().toISOString(),
    };
    setInternships((prev) => [newInternship, ...prev]);

    void apiRequest("/internships", {
      method: "POST",
      body: JSON.stringify(newInternship),
    });

    recordAuditLog(
      "INTERNSHIP_POSTED",
      "Internship",
      newInternship.id,
      `${newInternship.companyName} - ${newInternship.roleTitle}`,
      `Posted internship opportunity with monthly stipend ₹${newInternship.stipendMonthly}`
    );
  };

  const applyToInternship = (internshipId: string) => {
    setInternships((prev) =>
      prev.map((item) =>
        item.id === internshipId ? { ...item, appliedCount: item.appliedCount + 1 } : item
      )
    );
    void apiRequest(`/internships/${encodeURIComponent(internshipId)}/apply`, {
      method: "POST",
    });

    const item = internships.find((i) => i.id === internshipId);
    if (item) {
      pushNotification({
        id: createUuid(),
        userId: currentStudent.userId,
        title: "Internship Application Sent",
        message: `Applied to ${item.companyName} for ${item.roleTitle}.`,
        type: "internship",
        link: "/dashboard/student/internships",
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    }
  };

  const createAlumniReferral = (data: Omit<AlumniReferral, "id" | "createdAt">) => {
    const newRef: AlumniReferral = {
      ...data,
      id: createUuid(),
      createdAt: new Date().toISOString(),
    };
    setAlumniReferrals((prev) => [newRef, ...prev]);

    void apiRequest("/referrals", {
      method: "POST",
      body: JSON.stringify(newRef),
    });

    recordAuditLog(
      "ALUMNI_REFERRAL_POSTED",
      "System",
      newRef.id,
      `${newRef.companyName} - ${newRef.roleTitle}`,
      `Alumni ${newRef.alumniName} posted referral opportunity`
    );
  };

  const createMockDrive = (
    data: Omit<MockDrive, "id" | "registeredCount" | "completedCount">
  ) => {
    const newMock: MockDrive = {
      ...data,
      id: createUuid(),
      registeredCount: 0,
      completedCount: 0,
    };
    setMockDrives((prev) => [newMock, ...prev]);

    void apiRequest("/mock-drives", {
      method: "POST",
      body: JSON.stringify(newMock),
    });

    recordAuditLog(
      "MOCK_DRIVE_CREATED",
      "Drive",
      newMock.id,
      newMock.title,
      `Scheduled simulation drive for ${new Date(newMock.scheduledAt).toLocaleDateString()}`
    );
  };

  const updateNocRequestStatus = (
    id: string,
    status: NOCRequest["status"],
    remarks?: string
  ) => {
    setNocRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status, remarks } : r))
    );
    void apiRequest(`/noc-requests/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ status, remarks }),
    });
    recordAuditLog(
      "NOC_STATUS_UPDATED",
      "Internship",
      id,
      `NOC Request ${id}`,
      `Marked NOC request as ${status}`
    );
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    void apiRequest(`/notifications/${encodeURIComponent(id)}/read`, {
      method: "PATCH",
    });
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    void apiRequest("/notifications/read-all", {
      method: "PATCH",
    });
  };

  const resetToDefaultData = () => {
    setUsers(MOCK_USERS);
    setCurrentUser(MOCK_USERS[0]);
    setStudents(MOCK_STUDENT_PROFILES);
    setDrives(MOCK_PLACEMENT_DRIVES);
    setApplications(MOCK_APPLICATIONS);
    setInterviews(MOCK_INTERVIEWS);
    setInternships(MOCK_INTERNSHIPS);
    setAlumniReferrals(MOCK_ALUMNI_REFERRALS);
    setMockDrives(MOCK_MOCK_DRIVES);
    setMockResults(MOCK_MOCK_RESULTS);
    setNotifications(MOCK_NOTIFICATIONS);
    setAuditLogs(MOCK_AUDIT_LOGS);
    setNocRequests(INITIAL_NOC_REQUESTS);
    void apiRequest("/portal/reset", { method: "POST" });
    try {
      localStorage.clear();
    } catch {}
  };

  return (
    <PlacementStoreContext.Provider
      value={{
        isLiveSupabaseConnected,
        currentUser,
        currentRole,
        currentStudent,
        users,
        students,
        drives,
        applications,
        interviews,
        internships,
        alumniReferrals,
        mockDrives,
        mockResults,
        notifications,
        auditLogs,
        nocRequests,
        switchRole,
        switchUser,
        setSessionUser,
        updateStudentProfile,
        createDrive,
        updateDrive,
        updateDriveStatus,
        duplicateDrive,
        applyToDrive,
        updateApplicationStatus,
        scheduleInterview,
        createInternship,
        applyToInternship,
        createAlumniReferral,
        createMockDrive,
        updateNocRequestStatus,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        recordAuditLog,
        resetToDefaultData,
      }}
    >
      {children}
    </PlacementStoreContext.Provider>
  );
}

export function usePlacementStore() {
  const context = useContext(PlacementStoreContext);
  if (!context) {
    throw new Error("usePlacementStore must be used within a PlacementStoreProvider");
  }
  return context;
}
