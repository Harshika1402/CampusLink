"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Compass,
  FileCheck2,
  CheckCircle2,
  Plus,
  Download,
  Search,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { usePlacementStore } from "@/lib/store";
import { NOCRequest } from "@/types";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { formatDate, exportToCSV } from "@/lib/utils";

export default function CoordinatorConsolePage() {
  const { internships, nocRequests, updateNocRequestStatus } = usePlacementStore();

  const [activeNocAction, setActiveNocAction] = useState<NOCRequest | null>(null);
  const [nocRemarks, setNocRemarks] = useState(
    "Academic criteria fulfilled. Course credits mapped to 8th-semester industry internship."
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const handleApproveNOC = (id: string) => {
    updateNocRequestStatus(id, "Approved", nocRemarks);
    setActiveNocAction(null);
    setStatusToast("No Objection Certificate (NOC) granted and dispatched to student portal.");
    setTimeout(() => setStatusToast(null), 3500);
  };

  const handleRejectNOC = (id: string) => {
    updateNocRequestStatus(
      id,
      "Rejected",
      "Backlog clearing or minimum attendance criteria pending."
    );
    setActiveNocAction(null);
    setStatusToast("NOC request flagged with clearance notes.");
    setTimeout(() => setStatusToast(null), 3500);
  };

  const filteredNocs = nocRequests.filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.studentName.toLowerCase().includes(q) ||
      r.universityId.toLowerCase().includes(q) ||
      r.companyName.toLowerCase().includes(q)
    );
  });

  const pendingCount = nocRequests.filter((r) => r.status === "Pending Verification").length;
  const approvedCount = nocRequests.filter((r) => r.status === "Approved").length;

  const handleExportNocSummary = () => {
    const rows = nocRequests.map((n) => ({
      Candidate_Name: n.studentName,
      Roll_Number: n.universityId,
      Discipline: n.branch,
      Company: n.companyName,
      Duration: n.duration,
      Stipend: n.stipend,
      Status: n.status,
      Officer_Remarks: n.remarks || "N/A",
    }));
    exportToCSV(rows, "Semester_Internship_NOC_Registry");
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded-[4px] bg-forest-subtle text-deep-forest border border-forest-border text-[11px] font-bold uppercase tracking-wider">
              Internship Cell & Industry Relations
            </span>
            <span className="text-muted-sage text-xs">• Mandatory 8th-Sem & Summer Training</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary-ink font-sans">
            Internship Coordinator Console
          </h1>
          <p className="text-xs text-muted-sage mt-0.5">
            Process student No Objection Certificates (NOC), audit corporate stipends, and monitor industry training
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={handleExportNocSummary}
          >
            Export NOC Registry CSV
          </Button>
          <Link href="/dashboard/admin/internships">
            <Button size="sm" icon={<Plus className="w-3.5 h-3.5" />}>
              Add Campus Internship
            </Button>
          </Link>
        </div>
      </div>

      {statusToast && (
        <div className="p-3 bg-success-subtle border border-success-border rounded-[6px] text-xs text-brand-success flex items-center gap-2 shadow-2xs">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusToast}</span>
        </div>
      )}

      {/* 2. Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Pending NOC Clearances"
          value={pendingCount}
          subtext="Awaiting academic review"
          icon={<Clock className="w-4 h-4" />}
        />
        <StatCard
          label="Approved Semester NOCs"
          value={approvedCount}
          subtext="Cleared for corporate joining"
          icon={<CheckCircle2 className="w-4 h-4" />}
        />
        <StatCard
          label="Campus Internship Listings"
          value={internships.length}
          subtext="Active corporate openings"
          icon={<Compass className="w-4 h-4" />}
        />
        <StatCard
          label="Highest Monthly Stipend"
          value="₹1,25,000"
          subtext="Microsoft R&D (6-Month)"
          icon={<ShieldCheck className="w-4 h-4" />}
        />
      </div>

      {/* 3. Student NOC Clearance Queue */}
      <div className="bg-white border border-stone-border rounded-[8px] p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-border">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-deep-forest" />
            <h2 className="text-sm font-bold text-primary-ink font-sans uppercase tracking-wider">
              Student Semester Internship NOC Verification Queue
            </h2>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-sage" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidate or company..."
              className="w-full pl-8.5 pr-3 py-1.5 text-xs bg-stone-light/40 border border-stone-border rounded-[6px] focus:outline-hidden focus:border-deep-forest text-primary-ink"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-border text-muted-sage font-medium uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3">Student Name</th>
                <th className="py-2.5 px-3">Discipline</th>
                <th className="py-2.5 px-3">Company & Duration</th>
                <th className="py-2.5 px-3">Stipend</th>
                <th className="py-2.5 px-3">NOC Status</th>
                <th className="py-2.5 px-3 text-right">Verification Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/60">
              {filteredNocs.map((item) => (
                <tr key={item.id} className="hover:bg-stone-light/30 transition-colors">
                  <td className="py-3 px-3">
                    <div className="font-semibold text-primary-ink">{item.studentName}</div>
                    <div className="text-[11px] text-muted-sage font-mono">{item.universityId}</div>
                  </td>
                  <td className="py-3 px-3 text-ink-muted">{item.branch}</td>
                  <td className="py-3 px-3">
                    <div className="font-medium text-primary-ink">{item.companyName}</div>
                    <div className="text-[11px] text-muted-sage">{item.duration}</div>
                  </td>
                  <td className="py-3 px-3 font-semibold text-deep-forest">{item.stipend}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-[4px] text-[10px] font-semibold border ${
                        item.status === "Approved"
                          ? "bg-success-subtle text-brand-success border-success-border"
                          : item.status === "Rejected"
                          ? "bg-error-subtle text-brand-error border-error-border"
                          : "bg-forest-subtle text-deep-forest border-forest-border"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    {item.status === "Pending Verification" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setActiveNocAction(item)}
                      >
                        Review Clearance
                      </Button>
                    ) : (
                      <span className="text-[11px] text-muted-sage italic">
                        {item.remarks || "Processed"}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Active Campus Internship Opportunities */}
      <div className="bg-white border border-stone-border rounded-[8px] p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-stone-border">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-deep-forest" />
            <h2 className="text-sm font-bold text-primary-ink font-sans uppercase tracking-wider">
              Active Institutional Internship Drives
            </h2>
          </div>
          <Link
            href="/dashboard/student/internships"
            className="text-xs text-deep-forest hover:underline font-semibold"
          >
            Student Internship Board →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {internships.map((internship) => (
            <div
              key={internship.id}
              className="p-3.5 rounded-[6px] border border-stone-border bg-stone-light/20 flex flex-col justify-between space-y-2"
            >
              <div>
                <span className="text-[10px] font-bold text-deep-forest uppercase tracking-wider">
                  {internship.companyName}
                </span>
                <h4 className="text-sm font-bold text-primary-ink mt-0.5">
                  {internship.roleTitle}
                </h4>
                <div className="text-xs text-ink-muted mt-1">
                  <span>{internship.duration}</span> •{" "}
                  <span className="font-semibold text-deep-forest">
                    ₹{internship.stipendMonthly.toLocaleString("en-IN")}/mo
                  </span>
                </div>
              </div>
              <div className="pt-2 border-t border-stone-border/60 flex items-center justify-between text-xs text-muted-sage">
                <span>{internship.openings} Openings</span>
                <span className="font-semibold text-primary-ink">
                  {internship.appliedCount} Applied
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Review NOC Clearance Modal */}
      {activeNocAction && (
        <Modal
          isOpen={true}
          onClose={() => setActiveNocAction(null)}
          title={`Verify NOC: ${activeNocAction.studentName}`}
          subtitle={`${activeNocAction.universityId} • ${activeNocAction.companyName} (${activeNocAction.duration})`}
          maxWidth="md"
        >
          <div className="space-y-4 pt-1">
            <div className="p-3 bg-stone-light/40 border border-stone-border rounded-[6px] text-xs space-y-1.5">
              <div><strong className="text-primary-ink">Discipline:</strong> {activeNocAction.branch}</div>
              <div><strong className="text-primary-ink">Offered Stipend:</strong> {activeNocAction.stipend}</div>
              <div><strong className="text-primary-ink">Proposed Joining:</strong> {formatDate(activeNocAction.startDate)}</div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary-ink mb-1">
                Institutional Academic Remarks / Compliance Notes
              </label>
              <textarea
                rows={3}
                value={nocRemarks}
                onChange={(e) => setNocRemarks(e.target.value)}
                className="w-full p-2.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink focus:border-deep-forest"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-border">
              <Button
                variant="outline"
                size="sm"
                className="text-brand-error border-error-border hover:bg-error-subtle/50"
                onClick={() => handleRejectNOC(activeNocAction.id)}
              >
                Reject Request
              </Button>
              <Button
                size="sm"
                icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                onClick={() => handleApproveNOC(activeNocAction.id)}
              >
                Approve & Issue NOC
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
