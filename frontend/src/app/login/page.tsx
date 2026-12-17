"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  ShieldCheck,
  Briefcase,
  Users,
  Compass,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Database,
  Lock,
  Mail,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { usePlacementStore, PlacementStoreProvider } from "@/lib/store";
import { StudentProfile, User, UserRole } from "@/types";
import { signInWithSupabase, signUpWithSupabase } from "@/lib/supabase/service";
import { isSupabaseConfigured } from "@/lib/supabase/client";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "/api/backend";

function LoginPageContent() {
  const router = useRouter();
  const { switchRole, setSessionUser, isLiveSupabaseConnected, users } = usePlacementStore();

  const [activeTab, setActiveTab] = useState<"signin" | "register" | "demo">("signin");
  const [email, setEmail] = useState("aarav.sharma@university.edu.in");
  const [password, setPassword] = useState("campuslink@2026");
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>("STUDENT");

  // Register Form State
  const [regFullName, setRegFullName] = useState("");
  const [regUniversityId, setRegUniversityId] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regBranch, setRegBranch] = useState("Computer Science & Engineering");
  const [regPassword, setRegPassword] = useState("");
  const [regRole, setRegRole] = useState<UserRole>("STUDENT");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const routeToDashboard = (role: UserRole) => {
    if (role === "STUDENT") router.push("/dashboard/student");
    else if (role === "PLACEMENT_ADMIN" || role === "PLACEMENT_OFFICER") router.push("/dashboard/admin");
    else if (role === "RECRUITER") router.push("/dashboard/recruiter");
    else if (role === "ALUMNI") router.push("/dashboard/alumni");
    else if (role === "INTERNSHIP_COORDINATOR") router.push("/dashboard/coordinator");
    else router.push("/dashboard/student");
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      if (isSupabaseConfigured) {
        const { error } = await signInWithSupabase(email, password);
        if (error) {
          setErrorMessage(`Supabase Auth: ${error.message}. (You can also use 1-Click Demo)`);
          setIsLoading(false);
          return;
        }
      }

      let roleToRoute: UserRole = selectedRole;
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role: selectedRole }),
      }).catch(() => null);

      if (res && res.ok) {
        const data = await res.json();
        if (data?.user) {
          const user = data.user as User;
          setSessionUser(user);
          roleToRoute = user.role;
        }
      } else {
        const matchedUser = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
        roleToRoute = matchedUser ? matchedUser.role : selectedRole;
        switchRole(roleToRoute);
      }

      setSuccessMessage("Authentication successful! Redirecting to institutional console...");
      setTimeout(() => {
        routeToDashboard(roleToRoute);
      }, 600);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Sign in failed. Please check your credentials.";
      setErrorMessage(message);
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    try {
      if (isSupabaseConfigured) {
        const { error } = await signUpWithSupabase(regEmail, regPassword, regFullName, regRole);
        if (error) {
          setErrorMessage(`Registration error: ${error.message}`);
          setIsLoading(false);
          return;
        }
      }

      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: regFullName,
          universityId: regUniversityId,
          email: regEmail,
          password: regPassword,
          branch: regBranch,
          role: regRole,
        }),
      }).catch(() => null);

      if (res && res.ok) {
        const data = await res.json();
        if (data?.user) {
          setSessionUser(data.user as User, (data.studentProfile as StudentProfile | null) ?? null);
        }
      } else if (res && res.status === 409) {
        const data = await res.json();
        setErrorMessage(data?.message || "An account with this email already exists.");
        setIsLoading(false);
        return;
      } else {
        switchRole(regRole);
      }

      setSuccessMessage("Account created successfully! Redirecting...");
      setTimeout(() => {
        routeToDashboard(regRole);
      }, 700);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Registration failed.";
      setErrorMessage(message);
      setIsLoading(false);
    }
  };

  const handleQuickDemoAccess = (role: UserRole) => {
    switchRole(role);
    routeToDashboard(role);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#171A1F] flex flex-col font-sans selection:bg-[#173C35]/15 selection:text-[#173C35]">
      {/* Top Navbar */}
      <header className="w-full bg-[#FAF7F2] border-b border-[#E8E3DA] py-4 px-6 sm:px-10">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Logo href="/" size="md" />
          <Link
            href="/"
            className="text-xs font-semibold text-deep-forest hover:underline flex items-center gap-1"
          >
            ← Back to Home
          </Link>
        </div>
      </header>

      {/* Main Authentication Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-6">
        <div className="w-full max-w-lg bg-white border border-stone-border rounded-[10px] shadow-sm p-6 sm:p-8 space-y-6">
          {/* Header */}
          <div className="text-center space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary-ink font-sans">
              CampusLink Portal Sign-In
            </h1>
            <p className="text-xs text-muted-sage">
              Institutional placement management system for students, faculty & recruiters
            </p>

            {/* Supabase connection indicator */}
            <div className="pt-2 flex items-center justify-center">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                  isLiveSupabaseConnected
                    ? "bg-success-subtle text-brand-success border-success-border"
                    : "bg-forest-subtle text-deep-forest border-forest-border"
                }`}
              >
                <Database className="w-3 h-3" />
                <span>
                  {isLiveSupabaseConnected
                    ? "Supabase Live Database Connected"
                    : "Supabase Demo Mode (Mock Ready)"}
                </span>
              </span>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex border-b border-stone-border text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setActiveTab("signin");
                setErrorMessage(null);
              }}
              className={`flex-1 py-2.5 text-center border-b-2 cursor-pointer transition-colors ${
                activeTab === "signin"
                  ? "border-deep-forest text-deep-forest font-bold"
                  : "border-transparent text-muted-sage hover:text-primary-ink"
              }`}
            >
              Single Sign-On
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("register");
                setErrorMessage(null);
              }}
              className={`flex-1 py-2.5 text-center border-b-2 cursor-pointer transition-colors ${
                activeTab === "register"
                  ? "border-deep-forest text-deep-forest font-bold"
                  : "border-transparent text-muted-sage hover:text-primary-ink"
              }`}
            >
              New Registration
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("demo");
                setErrorMessage(null);
              }}
              className={`flex-1 py-2.5 text-center border-b-2 cursor-pointer transition-colors ${
                activeTab === "demo"
                  ? "border-antique-brass text-antique-brass font-bold"
                  : "border-transparent text-muted-sage hover:text-primary-ink"
              }`}
            >
              1-Click Demo
            </button>
          </div>

          {/* Feedback Messages */}
          {errorMessage && (
            <div className="p-3 bg-error-subtle border border-error-border rounded-[6px] text-xs text-brand-error flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 bg-success-subtle border border-success-border rounded-[6px] text-xs text-brand-success flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* TAB 1: SIGN IN */}
          {activeTab === "signin" && (
            <form onSubmit={handleSignIn} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-primary-ink mb-1">
                  Institutional Email Address
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-sage" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@university.edu.in"
                    className="w-full pl-8.5 pr-3 py-2 bg-white border border-stone-border rounded-[6px] text-primary-ink focus:border-deep-forest"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-primary-ink mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-sage" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-8.5 pr-9 py-2 bg-white border border-stone-border rounded-[6px] text-primary-ink focus:border-deep-forest"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-sage hover:text-primary-ink cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-primary-ink mb-1">
                  Operational Persona / Role Access
                </label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 bg-white border border-stone-border rounded-[6px] text-primary-ink focus:border-deep-forest cursor-pointer"
                >
                  <option value="STUDENT">Student (Placement Candidate)</option>
                  <option value="PLACEMENT_ADMIN">Placement Admin (Full Institutional Control)</option>
                  <option value="PLACEMENT_OFFICER">Placement Officer (Faculty Coordinator)</option>
                  <option value="RECRUITER">Corporate Recruiter (Company HR Panel)</option>
                  <option value="ALUMNI">Alumni Network (Career Mentorship)</option>
                  <option value="INTERNSHIP_COORDINATOR">Internship Cell (NOC Coordinator)</option>
                </select>
              </div>

              <Button
                type="submit"
                className="w-full py-2.5 mt-2 justify-center"
                disabled={isLoading}
              >
                {isLoading ? "Authenticating..." : "Sign In to Institutional Dashboard"}
              </Button>
            </form>
          )}

          {/* TAB 2: REGISTER */}
          {activeTab === "register" && (
            <form onSubmit={handleRegister} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-primary-ink mb-1">Full Name</label>
                  <input
                    type="text"
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full px-3 py-1.5 bg-white border border-stone-border rounded-[6px] text-primary-ink"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-primary-ink mb-1">University Roll No.</label>
                  <input
                    type="text"
                    value={regUniversityId}
                    onChange={(e) => setRegUniversityId(e.target.value)}
                    placeholder="2022CSB1042"
                    className="w-full px-3 py-1.5 bg-white border border-stone-border rounded-[6px] text-primary-ink"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-primary-ink mb-1">Official University Email</label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="name@university.edu.in"
                  className="w-full px-3 py-1.5 bg-white border border-stone-border rounded-[6px] text-primary-ink"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-primary-ink mb-1">Discipline / Branch</label>
                  <select
                    value={regBranch}
                    onChange={(e) => setRegBranch(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-stone-border rounded-[6px] text-primary-ink"
                  >
                    <option value="Computer Science & Engineering">Computer Science & Engineering</option>
                    <option value="Information Technology">Information Technology</option>
                    <option value="Electronics & Communication">Electronics & Communication</option>
                    <option value="Electrical & Electronics">Electrical & Electronics</option>
                    <option value="Mechanical Engineering">Mechanical Engineering</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-primary-ink mb-1">Register As</label>
                  <select
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as UserRole)}
                    className="w-full px-2.5 py-1.5 bg-white border border-stone-border rounded-[6px] text-primary-ink"
                  >
                    <option value="STUDENT">Student Candidate</option>
                    <option value="RECRUITER">Corporate Recruiter</option>
                    <option value="ALUMNI">Alumni Contributor</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-primary-ink mb-1">Set Account Password</label>
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3 py-1.5 bg-white border border-stone-border rounded-[6px] text-primary-ink"
                  minLength={6}
                  required
                />
              </div>

              <Button
                type="submit"
                className="w-full py-2.5 mt-2 justify-center"
                disabled={isLoading}
              >
                {isLoading ? "Creating Profile..." : "Complete University Registration"}
              </Button>
            </form>
          )}

          {/* TAB 3: 1-CLICK DEMO PERSONAS */}
          {activeTab === "demo" && (
            <div className="space-y-3">
              <p className="text-xs text-muted-sage leading-relaxed">
                Experience CampusLink instantly from any institutional perspective without typing credentials:
              </p>

              <div className="space-y-2">
                {[
                  {
                    role: "STUDENT" as UserRole,
                    name: "Aarav Sharma",
                    desc: "Student Candidate • CSE, 8.65 CGPA • Track drives, mock assessments, offers",
                    icon: <GraduationCap className="w-4 h-4 text-deep-forest" />,
                  },
                  {
                    role: "PLACEMENT_ADMIN" as UserRole,
                    name: "Dr. Rajesh K. Varma",
                    desc: "Head of Placements • Drive creation, audit logs, NAAC/NIRF reporting",
                    icon: <ShieldCheck className="w-4 h-4 text-deep-forest" />,
                  },
                  {
                    role: "RECRUITER" as UserRole,
                    name: "Vikram Malhotra",
                    desc: "Corporate Recruiter (Goldman Sachs) • Review candidate pipeline, rate technical rounds",
                    icon: <Briefcase className="w-4 h-4 text-deep-forest" />,
                  },
                  {
                    role: "ALUMNI" as UserRole,
                    name: "Pooja Hegde",
                    desc: "Alumni Network (Microsoft) • Post internal employee referrals & mentor juniors",
                    icon: <Users className="w-4 h-4 text-deep-forest" />,
                  },
                  {
                    role: "INTERNSHIP_COORDINATOR" as UserRole,
                    name: "Prof. Arvind Raman",
                    desc: "Internship Cell • Verify semester NOC clearances & track stipends",
                    icon: <Compass className="w-4 h-4 text-deep-forest" />,
                  },
                ].map((item) => (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => handleQuickDemoAccess(item.role)}
                    className="w-full text-left p-3 rounded-[6px] border border-stone-border bg-stone-light/20 hover:bg-forest-subtle hover:border-forest-border transition-all flex items-center justify-between group cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-[4px] bg-white border border-stone-border group-hover:border-forest-border">
                        {item.icon}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-primary-ink group-hover:text-deep-forest">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-muted-sage line-clamp-1">{item.desc}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-sage group-hover:text-deep-forest group-hover:translate-x-0.5 transition-transform" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <PlacementStoreProvider>
      <LoginPageContent />
    </PlacementStoreProvider>
  );
}
