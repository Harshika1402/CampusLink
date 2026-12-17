"use client";

import React, { useState } from "react";
import { Award, Plus, CheckCircle2 } from "lucide-react";
import { usePlacementStore } from "@/lib/store";
import { MockDrive } from "@/types";
import { DataTable, Column } from "@/components/ui/DataTable";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { formatDate } from "@/lib/utils";

export default function AdminMockDrivesPage() {
  const { mockDrives, createMockDrive } = usePlacementStore();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState("Product Engineering Mock Assessment 2026");
  const [description, setDescription] = useState("Tier-1 simulation focusing on advanced Data Structures, System Design, and quantitative reasoning.");
  const [rounds, setRounds] = useState("Aptitude & Verbal, Algorithmic Coding, Technical Interview");
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [totalMarks, setTotalMarks] = useState(100);
  const [scheduledAt, setScheduledAt] = useState("2026-11-25T10:00:00Z");
  const [status, setStatus] = useState<"Active" | "Upcoming" | "Completed">("Upcoming");
  const [successToast, setSuccessToast] = useState(false);

  const handleCreateMockDrive = (e: React.FormEvent) => {
    e.preventDefault();
    createMockDrive({
      title,
      description,
      rounds: rounds.split(",").map((r) => r.trim()),
      durationMinutes: Number(durationMinutes),
      totalMarks: Number(totalMarks),
      scheduledAt,
      status,
    });

    setIsModalOpen(false);
    setSuccessToast(true);
    setTimeout(() => setSuccessToast(false), 3500);
  };

  const columns: Column<MockDrive>[] = [
    {
      key: "title",
      header: "Simulation Drive Title",
      sortable: true,
      render: (item) => (
        <div>
          <span className="font-semibold text-primary-ink block">{item.title}</span>
          <span className="text-[11px] text-muted-sage line-clamp-1">{item.description}</span>
        </div>
      ),
    },
    {
      key: "durationMinutes",
      header: "Test Duration",
      render: (item) => (
        <span className="text-xs text-ink-muted">{item.durationMinutes} Minutes ({item.totalMarks} Marks)</span>
      ),
    },
    {
      key: "registeredCount",
      header: "Participation",
      sortable: true,
      render: (item) => (
        <span className="font-semibold text-deep-forest">
          {item.completedCount} / {item.registeredCount} Completed
        </span>
      ),
    },
    {
      key: "scheduledAt",
      header: "Scheduled For",
      sortable: true,
      render: (item) => formatDate(item.scheduledAt),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (item) => (
        <span className="px-2 py-0.5 rounded-[4px] bg-forest-subtle text-deep-forest border border-forest-border text-[11px] font-semibold">
          {item.status}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary-ink font-sans">
            Mock Placement Drive Administration
          </h1>
          <p className="text-xs text-muted-sage mt-0.5">
            Institutional recruitment simulations, proctored aptitude exams, and diagnostic performance indices
          </p>
        </div>

        <Button
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => setIsModalOpen(true)}
        >
          Schedule Simulation Drive
        </Button>
      </div>

      {successToast && (
        <div className="p-3 bg-success-subtle border border-success-border rounded-[6px] text-xs text-brand-success flex items-center gap-2 shadow-2xs">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>New mock simulation drive scheduled and published to student dashboards.</span>
        </div>
      )}

      <DataTable
        title="Mock Recruitment Simulation Drives"
        subtitle="Schedule university-wide mock tests, aptitude batteries, and technical simulations"
        data={mockDrives}
        columns={columns}
        keyField="id"
        exportFilename="Mock_Drives_Master"
      />

      {/* Schedule Simulation Modal */}
      {isModalOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsModalOpen(false)}
          title="Schedule Campus Mock Placement Drive"
          subtitle="Configure simulation assessment duration, rounds, and marks"
          maxWidth="lg"
        >
          <form onSubmit={handleCreateMockDrive} className="space-y-3.5 pt-1">
            <div>
              <label className="block text-xs font-semibold text-primary-ink mb-1">
                Simulation Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary-ink mb-1">
                Description / Coverage
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-2.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-primary-ink mb-1">
                  Duration (Minutes)
                </label>
                <input
                  type="number"
                  min={15}
                  max={240}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary-ink mb-1">
                  Total Marks
                </label>
                <input
                  type="number"
                  min={20}
                  max={500}
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary-ink mb-1">
                  Simulation Status
                </label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as "Active" | "Upcoming" | "Completed")
                  }
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                >
                  <option value="Upcoming">Upcoming</option>
                  <option value="Active">Active (Open for Test)</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-primary-ink mb-1">
                  Rounds (Comma separated)
                </label>
                <input
                  type="text"
                  value={rounds}
                  onChange={(e) => setRounds(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary-ink mb-1">
                  Scheduled Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={scheduledAt.slice(0, 16)}
                  onChange={(e) => setScheduledAt(new Date(e.target.value).toISOString())}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-stone-border rounded-[6px] text-primary-ink"
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-border">
              <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" icon={<Award className="w-3.5 h-3.5" />}>
                Create Simulation Drive
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
