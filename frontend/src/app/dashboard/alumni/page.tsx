"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Users,
  Plus,
  Briefcase,
  CheckCircle2,
  Send,
  Mail,
  MapPin,
  Sparkles,
  BookOpen,
  Clock,
} from "lucide-react";
import { usePlacementStore } from "@/lib/store";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { formatDate } from "@/lib/utils";

export default function AlumniConsolePage() {
  const { currentUser, alumniReferrals, createAlumniReferral } = usePlacementStore();

  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [successToast, setSuccessToast] = useState(false);

  // Referral form state
  const [companyName, setCompanyName] = useState("Google");
  const [roleTitle, setRoleTitle] = useState("Associate Cloud Engineer");
  const [jobType, setJobType] = useState<"Full-Time" | "Internship">("Full-Time");
  const [location, setLocation] = useState("Bengaluru / Hyderabad");
  const [experienceRequired] = useState("0-1 Years (2026 Batch Graduates)");
  const [skills, setSkills] = useState("GCP, Kubernetes, Go, Python, Distributed Systems");
  const [openings, setOpenings] = useState(3);
  const [referralDeadline, setReferralDeadline] = useState("2026-11-30T23:59:59Z");
  const [contactEmail] = useState(currentUser.email || "alumni@corporate.com");
  const [referralInstructions, setReferralInstructions] = useState(
    "Please send your resume directly along with your university roll number and LeetCode/GitHub link. Subject: [CampusLink Referral] Your Name - Role."
  );

  const handlePostReferral = (e: React.FormEvent) => {
    e.preventDefault();
    createAlumniReferral({
      alumniName: currentUser.name || "Alumni Contributor",
      alumniBatch: "Class of 2022",
      alumniCurrentRole: "Senior Software Engineer",
      companyName,
      roleTitle,
      jobType,
      location,
      experienceRequired,
      skills: skills.split(",").map((s) => s.trim()),
      openings: Number(openings),
      referralDeadline,
      contactEmail,
      referralInstructions,
      status: "Active",
    });

    setIsPostModalOpen(false);
    setSuccessToast(true);
    setTimeout(() => setSuccessToast(false), 3500);
  };

  const activeReferralsCount = alumniReferrals.filter((r) => r.status === "Active").length;
  const totalSlots = alumniReferrals.reduce((acc, curr) => acc + curr.openings, 0);

  return (
    <div className="space-y-6">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded-[4px] bg-forest-subtle text-deep-forest border border-forest-border text-[11px] font-bold uppercase tracking-wider">
              Alumni Mentorship & Career Network
            </span>
            <span className="text-muted-sage text-xs">• Giving back to our Alma Mater</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary-ink font-sans">
            Alumni Contributor Console
          </h1>
          <p className="text-xs text-muted-sage mt-0.5">
            Share internal employee referral openings and mentor graduating students for recruitment drives
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsPostModalOpen(true)}
          >
            Post Internal Referral
          </Button>
          <Link href="/dashboard/student/alumni-referrals">
            <Button size="sm" variant="outline">
              Student Directory View
            </Button>
          </Link>
        </div>
      </div>

      {successToast && (
        <div className="p-3 bg-success-subtle border border-success-border rounded-[6px] text-xs text-brand-success flex items-center gap-2 shadow-2xs">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>New corporate referral opening listed successfully in the student network!</span>
        </div>
      )}

      {/* 2. Impact & Contribution Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Referral Openings"
          value={activeReferralsCount}
          subtext="Currently listed for students"
          icon={<Briefcase className="w-4 h-4" />}
        />
        <StatCard
          label="Total Referral Slots"
          value={totalSlots}
          subtext="Available junior batch slots"
          icon={<Users className="w-4 h-4" />}
        />
        <StatCard
          label="Mentorship Sessions"
          value={18}
          subtext="Mock interviews conducted"
          icon={<BookOpen className="w-4 h-4" />}
        />
        <StatCard
          label="Placement Conversions"
          value={12}
          subtext="Students hired through alumni"
          icon={<CheckCircle2 className="w-4 h-4" />}
        />
      </div>

      {/* 3. My Posted Corporate Referrals */}
      <div className="bg-white border border-stone-border rounded-[8px] p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-stone-border">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-deep-forest" />
            <h2 className="text-sm font-bold text-primary-ink font-sans uppercase tracking-wider">
              Corporate Job Referrals Posted
            </h2>
          </div>
          <span className="text-xs text-muted-sage font-medium">
            {alumniReferrals.length} Total Listings
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {alumniReferrals.map((referral) => (
            <div
              key={referral.id}
              className="p-4 rounded-[6px] border border-stone-border bg-stone-light/20 flex flex-col justify-between space-y-3 hover:border-muted-sage transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold text-deep-forest uppercase tracking-wider">
                      {referral.companyName}
                    </span>
                    <h3 className="text-sm font-bold text-primary-ink mt-0.5">
                      {referral.roleTitle}
                    </h3>
                  </div>
                  <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-semibold bg-forest-subtle text-deep-forest border border-forest-border">
                    {referral.status}
                  </span>
                </div>

                <div className="mt-2 text-xs text-ink-muted flex flex-wrap gap-x-3 gap-y-1">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-muted-sage" /> {referral.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-muted-sage" /> {referral.jobType}
                  </span>
                  <span className="font-semibold text-deep-forest">
                    {referral.openings} Open Slots
                  </span>
                </div>

                <p className="text-[11px] text-muted-sage mt-2 line-clamp-2">
                  {referral.referralInstructions}
                </p>

                <div className="flex flex-wrap gap-1 mt-2.5">
                  {referral.skills.slice(0, 4).map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-1.5 py-0.5 bg-white border border-stone-border rounded-[3px] text-[10px] text-ink-muted"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-stone-border/60 flex items-center justify-between text-xs">
                <span className="text-[10px] text-muted-sage">
                  Deadline: {formatDate(referral.referralDeadline)}
                </span>
                <span className="text-[11px] text-deep-forest font-semibold flex items-center gap-1">
                  <Mail className="w-3 h-3" /> {referral.contactEmail}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Mentorship & Career Guidance Panel */}
      <div className="bg-forest-subtle/40 border border-forest-border rounded-[8px] p-5 shadow-2xs space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-deep-forest" />
          <h3 className="text-sm font-bold text-primary-ink font-sans">
            Junior Batch Guidance & 1-on-1 AMA Sessions
          </h3>
        </div>
        <p className="text-xs text-ink-muted max-w-2xl leading-relaxed">
          As an alumnus, your guidance plays a pivotal role in college accreditation and junior placement success.
          You can volunteer for resume teardowns, DSA mock interviews, or system architecture sessions.
        </p>
        <div className="flex items-center gap-3 pt-1">
          <Link href="/dashboard/student/mock-drives">
            <Button size="sm" variant="outline">
              Review Campus Mock Drives
            </Button>
          </Link>
          <button
            onClick={() => alert("Mentorship calendar availability link shared with Placement Cell.")}
            className="text-xs font-semibold text-deep-forest hover:underline cursor-pointer"
          >
            Update My Mentoring Availability Slots →
          </button>
        </div>
      </div>

      {/* Post Referral Modal */}
      {isPostModalOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsPostModalOpen(false)}
          title="Post Corporate Employee Referral"
          subtitle="Share an internal job posting for current campus students"
          maxWidth="lg"
        >
          <form onSubmit={handlePostReferral} className="space-y-3.5 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-primary-ink mb-1">Company Name</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-primary-ink mb-1">Job Role Title</label>
                <input
                  type="text"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-primary-ink mb-1">Job Type</label>
                <select
                  value={jobType}
                  onChange={(e) => setJobType(e.target.value as "Full-Time" | "Internship")}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                >
                  <option value="Full-Time">Full-Time</option>
                  <option value="Internship">Internship</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-primary-ink mb-1">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-primary-ink mb-1">Open Slots</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={openings}
                  onChange={(e) => setOpenings(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-primary-ink mb-1">Required Skills (Comma separated)</label>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-primary-ink mb-1">Application Deadline</label>
                <input
                  type="datetime-local"
                  value={referralDeadline.slice(0, 16)}
                  onChange={(e) => setReferralDeadline(new Date(e.target.value).toISOString())}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary-ink mb-1">Referral Instructions / How to Apply</label>
              <textarea
                rows={3}
                value={referralInstructions}
                onChange={(e) => setReferralInstructions(e.target.value)}
                className="w-full p-2.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-border">
              <Button variant="outline" size="sm" onClick={() => setIsPostModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" icon={<Send className="w-3.5 h-3.5" />}>
                Publish Referral
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
