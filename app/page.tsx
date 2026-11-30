"use client";

import React, { useEffect, useMemo, useState } from "react";

type RiskLevel = "LOW" | "MEDIUM" | "HIGH";
type FilterType = "ALL" | "HIGH_RISK" | "CONFIRMED";

interface Appointment {
  id: string;
  timeSlot: string;
  patientName: string;
  phone: string;
  specialty: string;
  doctorName: string;
  feeGel: number;
  leadDays: number;
  smsReceived: boolean;
  previousNoShows: number;
  riskScore: number;
  riskLevel: RiskLevel;
  riskFactors: string[];
  status: "SCHEDULED" | "CONFIRMED" | "CANCELLED";
  replacedBy?: string;
}

interface WaitlistCandidate {
  id: string;
  patientName: string;
  phone: string;
  specialty: string;
  feeGel: number;
  matchPercent: number;
  urgency: RiskLevel;
  note: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  source?: string;
}

function analyzeRisk(
  leadDays: number,
  smsReceived: boolean,
  previousNoShows: number
): {
  riskScore: number;
  riskLevel: RiskLevel;
  riskFactors: string[];
} {
  let score = 10;
  const factors: string[] = [];

  if (leadDays >= 14) {
    score += Math.min(35, Math.round(leadDays * 1.4));
    factors.push(`ადრეული ჯავშანი (${leadDays} დღე)`);
  } else if (leadDays >= 7) {
    score += 12;
    factors.push(`საშუალო ვადა (${leadDays} დღე)`);
  }

  if (!smsReceived) {
    score += 22;
    factors.push("SMS დაუდასტურებელია");
  } else {
    score -= 14;
  }

  if (previousNoShows > 0) {
    score += previousNoShows * 22;
    factors.push(`წინა გაცდენა: ${previousNoShows}`);
  }

  if (factors.length === 0) {
    factors.push("სტაბილური ისტორია • SMS დადასტურებულია");
  }

  const clamped = Math.max(5, Math.min(96, Math.round(score)));
  const level: RiskLevel =
    clamped >= 65 ? "HIGH" : clamped >= 35 ? "MEDIUM" : "LOW";

  return { riskScore: clamped, riskLevel: level, riskFactors: factors };
}

const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: "apt-1",
    timeSlot: "10:00",
    patientName: "ნინო ბერიძე",
    phone: "+995 599 14 28 90",
    specialty: "კარდიოლოგია",
    doctorName: "დრ. ლევან მაისურაძე",
    feeGel: 95,
    leadDays: 22,
    smsReceived: false,
    previousNoShows: 2,
    ...analyzeRisk(22, false, 2),
    status: "SCHEDULED",
  },
  {
    id: "apt-2",
    timeSlot: "11:00",
    patientName: "გიორგი კაპანაძე",
    phone: "+995 577 41 09 32",
    specialty: "თერაპია",
    doctorName: "დრ. ეკა ხუციშვილი",
    feeGel: 70,
    leadDays: 3,
    smsReceived: true,
    previousNoShows: 0,
    ...analyzeRisk(3, true, 0),
    status: "CONFIRMED",
  },
  {
    id: "apt-3",
    timeSlot: "12:30",
    patientName: "მარიამ ლომიძე",
    phone: "+995 555 83 11 47",
    specialty: "ენდოკრინოლოგია",
    doctorName: "დრ. ნათია ჯავახიშვილი",
    feeGel: 85,
    leadDays: 16,
    smsReceived: false,
    previousNoShows: 1,
    ...analyzeRisk(16, false, 1),
    status: "SCHEDULED",
  },
  {
    id: "apt-4",
    timeSlot: "14:00",
    patientName: "დავით მელაძე",
    phone: "+995 591 62 74 05",
    specialty: "ნევროლოგია",
    doctorName: "დრ. გიორგი გოგიჩაიშვილი",
    feeGel: 90,
    leadDays: 6,
    smsReceived: true,
    previousNoShows: 1,
    ...analyzeRisk(6, true, 1),
    status: "CONFIRMED",
  },
];

const INITIAL_WAITLIST: WaitlistCandidate[] = [
  {
    id: "wl-1",
    patientName: "თამარ გელაშვილი",
    phone: "+995 595 30 12 88",
    specialty: "კარდიოლოგია",
    feeGel: 95,
    matchPercent: 98,
    urgency: "HIGH",
    note: "მზადაა 20 წუთში მოსასვლელად",
  },
  {
    id: "wl-2",
    patientName: "ლუკა სანიკიძე",
    phone: "+995 551 77 49 10",
    specialty: "ენდოკრინოლოგია",
    feeGel: 85,
    matchPercent: 94,
    urgency: "MEDIUM",
    note: "ითხოვს დღევანდელ პირველ თავისუფალ დროს",
  },
  {
    id: "wl-3",
    patientName: "ქეთევან წერეთელი",
    phone: "+995 568 92 04 61",
    specialty: "თერაპია",
    feeGel: 70,
    matchPercent: 89,
    urgency: "HIGH",
    note: "განმეორებითი კონსულტაცია",
  },
];

const QUICK_PROMPTS = [
  "შეაჯამე მაღალი რისკის ვიზიტები",
  "რომელი სლოტია ყველაზე სარისკო?",
  "როგორ გავზარდოთ დაცული შემოსავალი?",
];

export default function HomePage() {
  // ავტორიზაციის მდგომარეობა
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState<string>("");
  const [passwordInput, setPasswordInput] = useState<string>("");
  const [authError, setAuthError] = useState<string>("");
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  // კლინიკის ოპერაციული მონაცემები
  const [appointments, setAppointments] =
    useState<Appointment[]>(INITIAL_APPOINTMENTS);
  const [waitlist, setWaitlist] =
    useState<WaitlistCandidate[]>(INITIAL_WAITLIST);
  const [protectedRevenueGel, setProtectedRevenueGel] = useState<number>(0);
  const [filter, setFilter] = useState<FilterType>("ALL");
  const [auditLogs, setAuditLogs] = useState<string[]>([]);
  const [showAuditLog, setShowAuditLog] = useState<boolean>(false);

  // ახალი პაციენტის დამატების ფორმის ველები
  const [newTimeSlot, setNewTimeSlot] = useState<string>("15:30");
  const [newPatientName, setNewPatientName] = useState<string>("");
  const [newPhone, setNewPhone] = useState<string>("+995 599 00 00 00");
  const [newSpecialty, setNewSpecialty] = useState<string>("კარდიოლოგია");
  const [newDoctorName, setNewDoctorName] = useState<string>(
    "დრ. ლევან მაისურაძე"
  );
  const [newFeeGel, setNewFeeGel] = useState<number>(95);
  const [newLeadDays, setNewLeadDays] = useState<number>(12);
  const [newSmsReceived, setNewSmsReceived] = useState<boolean>(false);
  const [newPreviousNoShows, setNewPreviousNoShows] = useState<number>(0);
  const [addedNotice, setAddedNotice] = useState<string>("");

  // AI კოორდინატორი
  const [chatInput, setChatInput] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "გამარჯობა! მზად ვარ დღევანდელი განრიგის ანალიზისთვის. შეგიძლიათ მკითხოთ No-Show რისკებზე ან დააჭიროთ „AI SMS შეხსენება“-ს კონკრეტულ პაციენტთან.",
      source: "GEMINI_AI",
    },
  ]);
  const [isLoadingAgent, setIsLoadingAgent] = useState<boolean>(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("clinicflow_user_email");
    if (saved) {
      setUserEmail(saved);
    }
    setIsHydrated(true);
  }, []);

  function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = emailInput.trim().toLowerCase();
    if (!trimmed || !trimmed.includes("@") || !trimmed.includes(".")) {
      setAuthError("გთხოვთ შეიყვანოთ სწორი ელფოსტის მისამართი.");
      return;
    }
    if (passwordInput.trim().length < 4) {
      setAuthError("პაროლი უნდა შედგებოდეს მინიმუმ 4 სიმბოლოსგან.");
      return;
    }
    setAuthError("");
    window.localStorage.setItem("clinicflow_user_email", trimmed);
    setUserEmail(trimmed);
  }

  function handleDemoLogin() {
    const demoMail = "coordinator@clinicflow.ge";
    window.localStorage.setItem("clinicflow_user_email", demoMail);
    setUserEmail(demoMail);
  }

  function handleLogout() {
    window.localStorage.removeItem("clinicflow_user_email");
    setUserEmail(null);
    setEmailInput("");
    setPasswordInput("");
  }

  const activeAppointments = useMemo(
    () => appointments.filter((a) => a.status !== "CANCELLED"),
    [appointments]
  );

  const highRiskAppointments = useMemo(
    () => activeAppointments.filter((a) => a.riskLevel === "HIGH"),
    [activeAppointments]
  );

  const totalScheduledRevenueGel = useMemo(
    () => activeAppointments.reduce((sum, a) => sum + a.feeGel, 0),
    [activeAppointments]
  );

  const atRiskRevenueGel = useMemo(
    () => highRiskAppointments.reduce((sum, a) => sum + a.feeGel, 0),
    [highRiskAppointments]
  );

  const filteredAppointments = useMemo(() => {
    if (filter === "HIGH_RISK") {
      return appointments.filter((a) => a.riskLevel === "HIGH");
    }
    if (filter === "CONFIRMED") {
      return appointments.filter((a) => a.status === "CONFIRMED");
    }
    return appointments;
  }, [appointments, filter]);

  function handleAddAppointment(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = newPatientName.trim();
    if (!cleanName) return;

    const riskData = analyzeRisk(
      newLeadDays,
      newSmsReceived,
      newPreviousNoShows
    );

    const created: Appointment = {
      id: `apt-${Date.now()}`,
      timeSlot: newTimeSlot.trim() || "16:00",
      patientName: cleanName,
      phone: newPhone.trim() || "+995 599 00 00 00",
      specialty: newSpecialty.trim() || "თერაპია",
      doctorName: newDoctorName.trim() || "მორიგე ექიმი",
      feeGel: Number(newFeeGel) || 80,
      leadDays: Number(newLeadDays) || 0,
      smsReceived: newSmsReceived,
      previousNoShows: Number(newPreviousNoShows) || 0,
      ...riskData,
      status: newSmsReceived ? "CONFIRMED" : "SCHEDULED",
    };

    setAppointments((prev) => [...prev, created]);
    setAuditLogs((prev) => [
      `${created.timeSlot} — დაემატა პაციენტი: ${created.patientName} (${created.specialty}, რისკი ${created.riskScore}%).`,
      ...prev,
    ]);
    setAddedNotice(
      `დაემატა: ${created.patientName} • რისკი ${created.riskScore}%`
    );
    setNewPatientName("");
  }

  function handleConfirmAppointment(aptId: string) {
    setAppointments((prev) =>
      prev.map((a) => {
        if (a.id !== aptId) return a;
        const updatedRisk = analyzeRisk(a.leadDays, true, a.previousNoShows);
        return {
          ...a,
          smsReceived: true,
          status: "CONFIRMED",
          ...updatedRisk,
        };
      })
    );
  }

  function handleSimulateCancelAndWaitlist(aptId: string) {
    const target = appointments.find((a) => a.id === aptId);
    if (!target || target.status === "CANCELLED") return;

    const candidate =
      waitlist.find((w) => w.specialty === target.specialty) || waitlist[0];

    setAppointments((prev) =>
      prev.map((a) =>
        a.id === aptId
          ? {
              ...a,
              status: "CANCELLED",
              replacedBy: candidate ? candidate.patientName : undefined,
            }
          : a
      )
    );

    if (candidate) {
      setWaitlist((prev) => prev.filter((w) => w.id !== candidate.id));
      setProtectedRevenueGel((prev) => prev + candidate.feeGel);
      setAuditLogs((prev) => [
        `${target.timeSlot} — ${target.patientName}-ის გაუქმებული სლოტი შეივსო Waitlist-იდან (${candidate.patientName}, +${candidate.feeGel} ₾).`,
        ...prev,
      ]);
    } else {
      setAuditLogs((prev) => [
        `${target.timeSlot} — ${target.patientName}-ის ვიზიტი გაუქმდა (Waitlist-ში შესაბამისი კანდიდატი არ იყო).`,
        ...prev,
      ]);
    }
  }

  async function handleGenerateSms(apt: Appointment) {
    setIsLoadingAgent(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "SMS",
          appointment: apt,
          appointmentsCount: activeAppointments.length,
          waitlistCount: waitlist.length,
          highRiskCount: highRiskAppointments.length,
          protectedRevenueGel,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `sms-${Date.now()}`,
          role: "assistant",
          text: data.reply || "SMS შეხსენება მზადაა.",
          source: data.source || "FALLBACK_AGENT",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `sms-err-${Date.now()}`,
          role: "assistant",
          text: `გამარჯობა ${apt.patientName}, შეგახსენებთ ${apt.timeSlot} საათზე დაგეგმილ ვიზიტს (${apt.specialty}, ${apt.doctorName}). გთხოვთ დაადასტუროთ დასწრება.`,
          source: "FALLBACK_AGENT",
        },
      ]);
    } finally {
      setIsLoadingAgent(false);
    }
  }

  async function sendPromptToAgent(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || isLoadingAgent) return;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: trimmed },
    ]);
    setChatInput("");
    setIsLoadingAgent(true);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "CHAT",
          prompt: trimmed,
          appointmentsCount: activeAppointments.length,
          waitlistCount: waitlist.length,
          highRiskCount: highRiskAppointments.length,
          protectedRevenueGel,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.reply || "პასუხი ვერ მოიძებნა.",
          source: data.source || "FALLBACK_AGENT",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-err-${Date.now()}`,
          role: "assistant",
          text: `დღევანდელი სტატუსი: აქტიურია ${activeAppointments.length} ვიზიტი (${totalScheduledRevenueGel} ₾), მაღალი რისკის: ${highRiskAppointments.length} (${atRiskRevenueGel} ₾), Waitlist-ში: ${waitlist.length} კანდიდატი, დაცული შემოსავალი: ${protectedRevenueGel} ₾.`,
          source: "FALLBACK_AGENT",
        },
      ]);
    } finally {
      setIsLoadingAgent(false);
    }
  }

  function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    void sendPromptToAgent(chatInput);
  }

  function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length <= 1) return;

      const parsed: Appointment[] = [];
      lines.slice(1).forEach((line, idx) => {
        const cols = line.split(",").map((c) => c.trim());
        const timeSlot = cols[0] || `${15 + idx}:00`;
        const patientName = cols[1] || `პაციენტი ${idx + 1}`;
        const specialty = cols[2] || "თერაპია";
        const feeGel = Number(cols[3]) || 80;
        const leadDays = Number(cols[4]) || 5;
        const smsReceived =
          cols[5]?.toLowerCase() === "true" || cols[5] === "1";
        const previousNoShows = Number(cols[6]) || 0;
        const riskData = analyzeRisk(leadDays, smsReceived, previousNoShows);

        parsed.push({
          id: `csv-${Date.now()}-${idx}`,
          timeSlot,
          patientName,
          phone: "+995 599 10 20 30",
          specialty,
          doctorName: "მორიგე ექიმი",
          feeGel,
          leadDays,
          smsReceived,
          previousNoShows,
          ...riskData,
          status: smsReceived ? "CONFIRMED" : "SCHEDULED",
        });
      });

      if (parsed.length > 0) {
        setAppointments(parsed);
        setAuditLogs((prev) => [
          `CSV ფაილიდან ჩაიტვირთა ${parsed.length} ვიზიტი.`,
          ...prev,
        ]);
      }
    };
    reader.readAsText(file);
  }

  function handleExportCsv() {
    const header =
      "timeSlot,patientName,phone,specialty,doctorName,feeGel,leadDays,smsReceived,previousNoShows,riskScore,riskLevel,status\n";
    const rows = appointments
      .map((a) =>
        [
          a.timeSlot,
          a.patientName,
          a.phone,
          a.specialty,
          a.doctorName,
          a.feeGel,
          a.leadDays,
          a.smsReceived,
          a.previousNoShows,
          a.riskScore,
          a.riskLevel,
          a.status,
        ].join(",")
      )
      .join("\n");
    const blob = new Blob([header + rows], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "clinicflow-detailed-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  if (!isHydrated) {
    return <div className="min-h-screen bg-[#F6F5F1]" />;
  }

  // 1. ავტორიზაციის გვერდი (სანამ მომხმარებელი მეილით შევა)
  if (!userEmail) {
    return (
      <main className="min-h-screen bg-[#F6F5F1] text-[#142321] flex items-center justify-center p-6">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-3xl border border-[#DCE3E0] bg-white shadow-xl">
          {/* მარცხენა ბრენდ პანელი */}
          <div className="lg:col-span-6 bg-gradient-to-br from-[#0D3B36] via-[#134E48] to-[#1D6A61] p-10 text-white flex flex-col justify-between">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-medium tracking-wide text-emerald-100 backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-300" />
                CLINICAL OPERATIONS INTELLIGENCE
              </div>
              <h1 className="text-3xl font-bold tracking-tight">
                ClinicFlow AI
              </h1>
              <p className="text-sm leading-relaxed text-emerald-100/90">
                სამედიცინო კლინიკების ოპერაციული პლატფორმა: No-Show რისკების
                ზუსტი პროგნოზირება, Smart Waitlist ავტომატიზაცია და AI
                კოორდინატორი.
              </p>
            </div>

            <div className="mt-10 space-y-3 border-t border-white/15 pt-6 text-xs text-emerald-100/90">
              <div className="flex items-center justify-between">
                <span>რისკის ალგორითმი</span>
                <span className="font-semibold text-white">
                  Lead Time + SMS + ისტორია
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>AI ასისტენტი</span>
                <span className="font-semibold text-white">
                  Gemini API კოორდინატორი
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>შემოსავლის დაცვა</span>
                <span className="font-semibold text-emerald-300">
                  რეალურ დროში (₾)
                </span>
              </div>
            </div>
          </div>

          {/* მარჯვენა ავტორიზაციის ფორმა */}
          <div className="lg:col-span-6 p-10 flex flex-col justify-center">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-[#142321]">
                სისტემაში შესვლა
              </h2>
              <p className="mt-1 text-sm text-[#5A6D6A]">
                გაიარეთ ავტორიზაცია სამუშაო ელფოსტით კლინიკის პანელზე
                გადასასვლელად.
              </p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#425754]">
                  სამუშაო ელფოსტა
                </label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="name@clinic.ge"
                  className="w-full rounded-xl border border-[#CBD5D1] bg-[#FAF9F6] px-4 py-3 text-sm text-[#142321] placeholder:text-[#8FA09D] focus:border-[#0F4C45] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#425754]">
                  პაროლი
                </label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(
