"use client";

import React, { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Briefcase,
  Users,
  Calendar,
  CheckCircle2,
  Star,
  Download,
  Search,
  ExternalLink,
  Clock,
  ArrowRight,
} from "lucide-react";
import { usePlacementStore } from "@/lib/store";
import { DriveApplication, ApplicationStatus } from "@/types";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { formatDate, exportToCSV } from "@/lib/utils";

export default function RecruiterConsolePage() {
  const {
    currentUser,
    applications,
    drives,
    students,
    interviews,
    updateApplicationStatus,
    scheduleInterview,
  } = usePlacementStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDriveFilter, setSelectedDriveFilter] = useState<string>("all");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("all");
  
  // Feedback / Evaluation modal state
  const [evaluatingApp, setEvaluatingApp] = useState<DriveApplication | null>(null);
  const [evalRating, setEvalRating] = useState<number>(4);
  const [evalRound, setEvalRound] = useState("Technical Interview 1");
  const [evalStatus, setEvalStatus] = useState<ApplicationStatus>("Technical Interview");
  const [evalRemarks, setEvalRemarks] = useState(
    "Demonstrated exceptional algorithmic problem solving in dynamic programming. Clear communication of space-time trade-offs."
  );
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  // Quick interview scheduling from console
  const [schedulingApp, setSchedulingApp] = useState<DriveApplication | null>(null);
  const [interviewDate, setInterviewDate] = useState("2026-10-20T14:00");
  const [interviewRoundName, setInterviewRoundName] = useState("Technical Interview 1");
  const [interviewMode, setInterviewMode] = useState<"Virtual" | "In-Person (Campus)">("Virtual");
  const [interviewVenue, setInterviewVenue] = useState("https://teams.microsoft.com/l/meetup-join/recruiter-session");

  // Helper to extract enriched application data
  const getAppMeta = useCallback(
    (app: DriveApplication) => {
      const student = app.student || students.find((s) => s.id === app.studentId);
      const drive = app.drive || drives.find((d) => d.id === app.driveId);
      return {
        studentName: student?.fullName || "Candidate",
        studentRoll: student?.universityId || "2022CSB1000",
        companyName: drive?.companyName || "Partner Enterprise",
        jobTitle: drive?.jobTitle || "Software Engineer",
        cgpa: student?.cgpa ?? 8.0,
        branch: student?.branch || "Computer Science & Engineering",
        resumeUrl: app.resumeUrl || student?.resumeUrl || "#",
      };
    },
    [students, drives]
  );

  // Filtered applications
  const filteredApps = useMemo(() => {
    return applications.filter((app) => {
      if (selectedDriveFilter !== "all" && app.driveId !== selectedDriveFilter) return false;
      if (selectedStatusFilter !== "all" && app.status !== selectedStatusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const meta = getAppMeta(app);
        const matchesName = meta.studentName.toLowerCase().includes(q);
        const matchesRoll = meta.studentRoll.toLowerCase().includes(q);
        const matchesRole = meta.jobTitle.toLowerCase().includes(q);
        const matchesCompany = meta.companyName.toLowerCase().includes(q);
        if (!matchesName && !matchesRoll && !matchesRole && !matchesCompany) return false;
      }
      return true;
    });
  }, [applications, selectedDriveFilter, selectedStatusFilter, searchQuery, getAppMeta]);

  // Key metrics
  const totalApplied = applications.length;
  const inReviewCount = applications.filter((a) =>
    ["Applied", "Under Review", "Shortlisted", "Assessment"].includes(a.status)
  ).length;
  const inInterviewCount = applications.filter((a) =>
    ["Technical Interview", "HR Interview"].includes(a.status)
  ).length;
  const selectedCount = applications.filter((a) => a.status === "Selected").length;

  const handleSaveEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evaluatingApp) return;

    updateApplicationStatus(
      evaluatingApp.id,
      evalStatus,
      evalRound,
      `[Score: ${evalRating}/5] ${evalRemarks}`
    );

    setEvaluatingApp(null);
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 3500);
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulingApp) return;

    const meta = getAppMeta(schedulingApp);

    scheduleInterview({
      driveId: schedulingApp.driveId,
      applicationId: schedulingApp.id,
      studentId: schedulingApp.studentId,
      studentName: meta.studentName,
      companyName: meta.companyName,
      jobTitle: meta.jobTitle,
      roundName: interviewRoundName,
      scheduledAt: new Date(interviewDate).toISOString(),
      mode: interviewMode,
      locationOrLink: interviewVenue,
      interviewerName: currentUser.name || "Corporate Technical Panel",
    });

    setSchedulingApp(null);
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 3500);
  };

  const handleExportCandidateList = () => {
    const rows = filteredApps.map((a) => {
      const meta = getAppMeta(a);
      return {
        Candidate_Name: meta.studentName,
        University_ID: meta.studentRoll,
        Company: meta.companyName,
        Job_Role: meta.jobTitle,
        CGPA: meta.cgpa,
        Branch: meta.branch,
        Status: a.status,
        Current_Round: a.currentRound,
        Applied_At: formatDate(a.appliedAt),
      };
    });
    exportToCSV(rows, "Recruiter_Candidate_Pipeline");
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded-[4px] bg-forest-subtle text-deep-forest border border-forest-border text-[11px] font-bold uppercase tracking-wider">
              Corporate HR & Technical Panel
            </span>
            <span className="text-muted-sage text-xs">• Active Campus Hiring Session</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary-ink font-sans">
            Recruiter Candidate Console
          </h1>
          <p className="text-xs text-muted-sage mt-0.5">
            Evaluate candidate profiles, submit technical interview rubrics, and manage hiring stages
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={handleExportCandidateList}
          >
            Export Candidate CSV
          </Button>
          <Link href="/dashboard/admin/drives">
            <Button size="sm" icon={<Briefcase className="w-3.5 h-3.5" />}>
              View Job Openings
            </Button>
          </Link>
        </div>
      </div>

      {showSuccessToast && (
        <div className="p-3 bg-success-subtle border border-success-border rounded-[6px] text-xs text-brand-success flex items-center gap-2 shadow-2xs">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Candidate stage transition and assessment notes updated successfully.</span>
        </div>
      )}

      {/* 2. Recruitment Pipeline Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Candidates Applied"
          value={totalApplied}
          subtext="Across active campus listings"
          icon={<Users className="w-4 h-4" />}
        />
        <StatCard
          label="Under Review / Assessment"
          value={inReviewCount}
          subtext="Screening & coding tests"
          icon={<Clock className="w-4 h-4" />}
        />
        <StatCard
          label="Interviewing Stage"
          value={inInterviewCount}
          subtext="Technical & HR discussions"
          icon={<Calendar className="w-4 h-4" />}
        />
        <StatCard
          label="Selected / Offered"
          value={selectedCount}
          subtext="Final hires confirmed"
          icon={<CheckCircle2 className="w-4 h-4" />}
        />
      </div>

      {/* 3. Filter & Search Controls */}
      <div className="bg-white border border-stone-border rounded-[8px] p-4 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-sage" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by candidate name, roll number, role, or company..."
              className="w-full pl-8.5 pr-4 py-1.5 text-xs bg-stone-light/40 border border-stone-border rounded-[6px] focus:outline-hidden focus:border-deep-forest focus:bg-white text-primary-ink placeholder:text-muted-sage/70"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Drive filter */}
            <select
              value={selectedDriveFilter}
              onChange={(e) => setSelectedDriveFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink focus:outline-hidden focus:border-deep-forest cursor-pointer"
            >
              <option value="all">All Company Drives</option>
              {drives.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.companyName} — {d.jobTitle}
                </option>
              ))}
            </select>

            {/* Status filter */}
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink focus:outline-hidden focus:border-deep-forest cursor-pointer"
            >
              <option value="all">All Stages</option>
              <option value="Applied">Applied</option>
              <option value="Under Review">Under Review</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Assessment">Assessment</option>
              <option value="Technical Interview">Technical Interview</option>
              <option value="HR Interview">HR Interview</option>
              <option value="Selected">Selected</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Candidate Evaluation Table */}
        <div className="overflow-x-auto border-t border-stone-border/80 pt-2">
          {filteredApps.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-sage">
              No candidates match the selected filters or search query.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-border text-muted-sage font-medium uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-3">Candidate</th>
                  <th className="py-2.5 px-3">Academic Standing</th>
                  <th className="py-2.5 px-3">Drive Role</th>
                  <th className="py-2.5 px-3">Hiring Stage</th>
                  <th className="py-2.5 px-3">Current Round</th>
                  <th className="py-2.5 px-3 text-right">Recruiter Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/60">
                {filteredApps.map((app) => {
                  const meta = getAppMeta(app);
                  return (
                    <tr key={app.id} className="hover:bg-stone-light/30 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-primary-ink">{meta.studentName}</div>
                        <div className="text-[11px] text-muted-sage font-mono">{meta.studentRoll}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-deep-forest font-sans">
                            {meta.cgpa.toFixed(2)} CGPA
                          </span>
                          <span className="text-stone-border">•</span>
                          <span className="text-[11px] text-ink-muted truncate max-w-[150px]">
                            {meta.branch}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-primary-ink">{meta.jobTitle}</div>
                        <div className="text-[11px] text-muted-sage">{meta.companyName}</div>
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="py-3 px-3">
                        <span className="text-xs text-ink-muted">{app.currentRound}</span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            icon={<Star className="w-3 h-3 text-amber-500" />}
                            onClick={() => {
                              setEvaluatingApp(app);
                              setEvalStatus(app.status);
                              setEvalRound(app.currentRound);
                            }}
                          >
                            Evaluate
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={<Calendar className="w-3 h-3" />}
                            onClick={() => setSchedulingApp(app)}
                          >
                            Schedule
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 4. Upcoming Corporate Interviews Preview */}
      <div className="bg-white border border-stone-border rounded-[8px] p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-stone-border">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-deep-forest" />
            <h2 className="text-sm font-bold text-primary-ink font-sans uppercase tracking-wider">
              Upcoming Technical Interviews Scheduled
            </h2>
          </div>
          <Link
            href="/dashboard/admin/interviews"
            className="text-xs text-deep-forest hover:underline flex items-center gap-1 font-semibold"
          >
            Full Calendar <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {interviews.length === 0 ? (
          <p className="text-xs text-muted-sage py-4 text-center">No upcoming interviews scheduled today.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {interviews.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-[6px] border border-stone-border bg-stone-light/20 flex flex-col justify-between space-y-2"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] text-muted-sage">
                    <span>{formatDate(item.scheduledAt)}</span>
                    <span className="font-semibold text-deep-forest">{item.mode}</span>
                  </div>
                  <h4 className="text-sm font-bold text-primary-ink mt-1">{item.studentName}</h4>
                  <p className="text-xs text-ink-muted">{item.roundName} • {item.companyName}</p>
                </div>

                <div className="pt-2 border-t border-stone-border/60 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-muted-sage truncate max-w-[160px]">
                    Panel: {item.interviewerName}
                  </span>
                  {item.locationOrLink && item.locationOrLink.startsWith("http") && (
                    <a
                      href={item.locationOrLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-deep-forest font-semibold hover:underline flex items-center gap-1 text-[11px]"
                    >
                      Join Link <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Evaluation & Scoring Modal */}
      {evaluatingApp && (
        <Modal
          isOpen={true}
          onClose={() => setEvaluatingApp(null)}
          title={`Evaluate Candidate: ${getAppMeta(evaluatingApp).studentName}`}
          subtitle={`Roll: ${getAppMeta(evaluatingApp).studentRoll} • ${getAppMeta(evaluatingApp).jobTitle} at ${getAppMeta(evaluatingApp).companyName}`}
          maxWidth="lg"
        >
          <form onSubmit={handleSaveEvaluation} className="space-y-4 pt-1">
            {/* Rating Stars */}
            <div>
              <label className="block text-xs font-semibold text-primary-ink mb-1.5">
                Technical Competency Rating (1 to 5)
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setEvalRating(star)}
                    className="p-1 rounded-[4px] hover:bg-stone-light/60 cursor-pointer"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= evalRating
                          ? "fill-amber-400 text-amber-500"
                          : "text-stone-border stroke-[1.5]"
                      }`}
                    />
                  </button>
                ))}
                <span className="text-xs font-bold text-primary-ink ml-2">
                  {evalRating} / 5 Stars
                </span>
              </div>
            </div>

            {/* Stage Decision */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-primary-ink mb-1">
                  Transition to Stage
                </label>
                <select
                  value={evalStatus}
                  onChange={(e) => setEvalStatus(e.target.value as ApplicationStatus)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink focus:border-deep-forest"
                >
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="Assessment">Assessment</option>
                  <option value="Technical Interview">Technical Interview</option>
                  <option value="HR Interview">HR Interview</option>
                  <option value="Selected">Selected (Offer Rollout)</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary-ink mb-1">
                  Round Title
                </label>
                <input
                  type="text"
                  value={evalRound}
                  onChange={(e) => setEvalRound(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink focus:border-deep-forest"
                />
              </div>
            </div>

            {/* Assessment Remarks */}
            <div>
              <label className="block text-xs font-semibold text-primary-ink mb-1">
                Interviewer Assessment Notes & Rubric Feedback
              </label>
              <textarea
                rows={3}
                value={evalRemarks}
                onChange={(e) => setEvalRemarks(e.target.value)}
                placeholder="Enter technical observations, problem-solving speed, system architecture clarity..."
                className="w-full p-2.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink focus:border-deep-forest"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-border">
              <Button variant="outline" size="sm" onClick={() => setEvaluatingApp(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" icon={<CheckCircle2 className="w-3.5 h-3.5" />}>
                Confirm Stage Transition
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Schedule Interview Modal */}
      {schedulingApp && (
        <Modal
          isOpen={true}
          onClose={() => setSchedulingApp(null)}
          title={`Schedule Interview: ${getAppMeta(schedulingApp).studentName}`}
          subtitle={`${getAppMeta(schedulingApp).jobTitle} • ${getAppMeta(schedulingApp).companyName}`}
          maxWidth="md"
        >
          <form onSubmit={handleScheduleSubmit} className="space-y-3.5 pt-1">
            <div>
              <label className="block text-xs font-semibold text-primary-ink mb-1">Round Name</label>
              <input
                type="text"
                value={interviewRoundName}
                onChange={(e) => setInterviewRoundName(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary-ink mb-1">Date & Time</label>
              <input
                type="datetime-local"
                value={interviewDate}
                onChange={(e) => setInterviewDate(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary-ink mb-1">Interview Mode</label>
              <select
                value={interviewMode}
                onChange={(e) =>
                  setInterviewMode(e.target.value as "Virtual" | "In-Person (Campus)")
                }
                className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
              >
                <option value="Virtual">Virtual (Online Video Call)</option>
                <option value="In-Person (Campus)">In-Person (Campus Placement Block)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary-ink mb-1">
                Meeting URL or Campus Room
              </label>
              <input
                type="text"
                value={interviewVenue}
                onChange={(e) => setInterviewVenue(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-border">
              <Button variant="outline" size="sm" onClick={() => setSchedulingApp(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" icon={<Calendar className="w-3.5 h-3.5" />}>
                Schedule & Notify Candidate
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
