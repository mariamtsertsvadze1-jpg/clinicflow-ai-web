"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bot,
  CalendarCheck,
  CheckCircle2,
  Download,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Upload,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import {
  AppointmentItem,
  INITIAL_APPOINTMENTS,
  INITIAL_WAITLIST,
  SimulationLog,
  WaitlistCandidate,
  calculateNoShowRisk,
  computeWaitlistMatch,
  parseKaggleCsvToAppointments,
} from "@/lib/clinicEngine";

interface ChatMessage {
  id: string;
  sender: "USER" | "AGENT";
  text: string;
  source?: string;
}

export default function ClinicFlowPage() {
  const [appointments, setAppointments] = useState<AppointmentItem[]>(INITIAL_APPOINTMENTS);
  const [waitlist, setWaitlist] = useState<WaitlistCandidate[]>(INITIAL_WAITLIST);
  const [logs, setLogs] = useState<SimulationLog[]>([
    {
      id: "LOG-1",
      timestamp: "ახლა",
      type: "RISK_ALERT",
      message:
        "Kaggle სკორინგის მოდელმა გამოავლინა 2 მაღალი/საშუალო რისკის ვიზიტი (ნინო ბერიძე, მარიამ ლომიძე).",
    },
  ]);

  // AI SMS / შეტყობინების პანელი
  const [smsDraft, setSmsDraft] = useState<string>(
    "აირჩიეთ ვიზიტი ან Waitlist კანდიდატი და დააჭირეთ AI SMS ღილაკს პერსონალიზებული ტექსტის დასაგენერირებლად."
  );
  const [smsMeta, setSmsMeta] = useState<string>("");
  const [isGeneratingSms, setIsGeneratingSms] = useState<boolean>(false);

  // AI ჩატი
  const [chatInput, setChatInput] = useState<string>("");
  const [isSendingChat, setIsSendingChat] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "MSG-0",
      sender: "AGENT",
      text: "გამარჯობა! მე ვარ ClinicFlow AI კოორდინატორი. დამისვით კითხვა მიმდინარე No-Show რისკებზე, Waitlist სიმულაციაზე ან კლინიკის დატვირთვის ოპტიმიზაციაზე.",
      source: "AI AGENT",
    },
  ]);

  // ახალი ვიზიტის დამატების ფორმა
  const [newAptName, setNewAptName] = useState("");
  const [newAptSpecialty, setNewAptSpecialty] = useState("კარდიოლოგია");
  const [newAptSlot, setNewAptSlot] = useState("16:00");
  const [newAptLeadDays, setNewAptLeadDays] = useState(14);
  const [newAptPrevNoShows, setNewAptPrevNoShows] = useState(1);
  const [newAptAge, setNewAptAge] = useState(32);
  const [newAptSms, setNewAptSms] = useState(false);
  const [newAptFee, setNewAptFee] = useState(90);

  // ახალი Waitlist კანდიდატის დამატების ფორმა
  const [newWlName, setNewWlName] = useState("");
  const [newWlSpecialty, setNewWlSpecialty] = useState("კარდიოლოგია");
  const [newWlFlex, setNewWlFlex] = useState<"HIGH" | "MEDIUM">("HIGH");
  const [newWlUrgency, setNewWlUrgency] = useState<"HIGH" | "MEDIUM" | "LOW">("HIGH");
  const [newWlFee, setNewWlFee] = useState(90);

  const addLog = (type: SimulationLog["type"], message: string) => {
    const now = new Date().toLocaleTimeString("ka-GE", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    setLogs((prev) => [
      { id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, timestamp: now, type, message },
      ...prev.slice(0, 19),
    ]);
  };

  // KPI მეტრიკები
  const metrics = useMemo(() => {
    const total = appointments.length;
    const highRiskCount = appointments.filter(
      (a) => a.riskLevel === "HIGH" && a.status !== "CANCELLED" && a.status !== "FILLED_FROM_WAITLIST"
    ).length;
    const filledCount = appointments.filter((a) => a.status === "FILLED_FROM_WAITLIST").length;
    const cancelledOpenCount = appointments.filter((a) => a.status === "CANCELLED").length;
    const protectedRevenue = appointments
      .filter((a) => a.status === "FILLED_FROM_WAITLIST" || a.status === "CONFIRMED")
      .reduce((acc, item) => acc + item.feeGel, 0);
    const activeSlots = total - cancelledOpenCount;
    const utilization = total > 0 ? Math.round((activeSlots / total) * 100) : 0;

    return {
      total,
      highRiskCount,
      filledCount,
      cancelledOpenCount,
      protectedRevenue,
      utilization,
    };
  }, [appointments]);

  // ვიზიტის გაუქმების + ავტომატური Waitlist სიმულაცია
  const simulateCancellationAndFill = (appointmentId: string) => {
    const target = appointments.find((a) => a.id === appointmentId);
    if (!target) return;

    if (waitlist.length === 0) {
      setAppointments((prev) =>
        prev.map((a) => (a.id === appointmentId ? { ...a, status: "CANCELLED" } : a))
      );
      addLog(
        "CANCELLATION",
        `${target.patientName} (${target.timeSlot}, ${target.specialty}) გააუქმა ვიზიტი. Waitlist-ში თავისუფალი კანდიდატი დროებით არ არის.`
      );
      return;
    }

    // საუკეთესო კანდიდატის შერჩევა Match Score-ით
    const ranked = [...waitlist]
      .map((cand) => ({
        candidate: cand,
        dynamicMatch: computeWaitlistMatch(cand, target.specialty),
      }))
      .sort((a, b) => b.dynamicMatch - a.dynamicMatch);

    const best = ranked[0].candidate;
    const bestScore = ranked[0].dynamicMatch;

    setAppointments((prev) =>
      prev.map((a) =>
        a.id === appointmentId
          ? {
              ...a,
              patientName: best.patientName,
              phone: best.phone,
              feeGel: best.feeGel,
              riskScore: 12,
              riskLevel: "LOW",
              status: "FILLED_FROM_WAITLIST",
              replacedBy: `${target.patientName} (${target.timeSlot})`,
            }
          : a
      )
    );

    setWaitlist((prev) => prev.filter((w) => w.id !== best.id));

    addLog(
      "WAITLIST_FILL",
      `გაუქმდა ${target.patientName}-ის სლოტი (${target.timeSlot}). Waitlist-დან ავტომატურად ჩაეწერა ${best.patientName} (Match ${bestScore}%, +${best.feeGel}₾).`
    );
  };

  // AI SMS გენერაცია
  const handleGenerateSms = async (params: {
    patientName: string;
    specialty: string;
    timeSlot: string;
    purpose: "RISK_REMINDER" | "WAITLIST_INVITE";
    riskScore?: number;
  }) => {
    setIsGeneratingSms(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "GENERATE_SMS",
          payload: params,
        }),
      });
      const data = await res.json();
      setSmsDraft(data.reply);
      setSmsMeta(`${params.patientName} • ${params.timeSlot} • ${data.source || "AI"}`);
      addLog("AI_MESSAGE", `დაგენერირდა AI შეტყობინება პაციენტისთვის: ${params.patientName}.`);
    } catch {
      setSmsDraft("შეცდომა SMS-ის გენერაციისას.");
    } finally {
      setIsGeneratingSms(false);
    }
  };

  // ახალი ვიზიტის დამატება
  const handleAddAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAptName.trim()) return;

    const risk = calculateNoShowRisk({
      leadDays: Number(newAptLeadDays),
      smsReceived: newAptSms,
      previousNoShows: Number(newAptPrevNoShows),
      age: Number(newAptAge),
      chronicCondition: false,
    });

    const created: AppointmentItem = {
      id: `APT-${Math.floor(100 + Math.random() * 900)}`,
      patientName: newAptName.trim(),
      phone: "+995 599 00 00 00",
      specialty: newAptSpecialty,
      timeSlot: newAptSlot,
      leadDays: Number(newAptLeadDays),
      smsReceived: newAptSms,
      previousNoShows: Number(newAptPrevNoShows),
      age: Number(newAptAge),
      chronicCondition: false,
      feeGel: Number(newAptFee),
      status: risk.riskLevel === "HIGH" ? "AT_RISK" : "CONFIRMED",
      ...risk,
    };

    setAppointments((prev) => [...prev, created]);
    addLog(
      "RISK_ALERT",
      `დაემატა ვიზიტი: ${created.patientName} (${created.timeSlot}) — No-Show რისკი ${created.riskScore}% (${created.riskLevel}).`
    );
    setNewAptName("");
  };

  // ახალი Waitlist კანდიდატის დამატება
  const handleAddWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWlName.trim()) return;

    const raw = {
      id: `WL-${Math.floor(200 + Math.random() * 800)}`,
      patientName: newWlName.trim(),
      phone: "+995 577 00 00 00",
      preferredSpecialty: newWlSpecialty,
      flexibility: newWlFlex,
      urgency: newWlUrgency,
      age: 36,
      feeGel: Number(newWlFee),
    };

    const matchScore = computeWaitlistMatch(raw, newWlSpecialty);
    setWaitlist((prev) => [{ ...raw, matchScore }, ...prev]);
    addLog("WAITLIST_FILL", `Waitlist-ში დაემატა ${raw.patientName} (${raw.preferredSpecialty}, Match ${matchScore}%).`);
    setNewWlName("");
  };

  // Kaggle CSV ფაილის ატვირთვა
  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const imported = parseKaggleCsvToAppointments(text);
    if (imported.length > 0) {
      setAppointments(imported);
      addLog(
        "CSV_IMPORT",
        `CSV ფაილიდან (${file.name}) ჩაიტვირთა და გაანალიზდა ${imported.length} ჩანაწერი.`
      );
    }
    e.target.value = "";
  };

  // განრიგის CSV ექსპორტი
  const handleExportCsv = () => {
    const headers = [
      "ID",
      "Patient",
      "Specialty",
      "TimeSlot",
      "LeadDays",
      "SMS_Received",
      "PrevNoShows",
      "RiskScore",
      "RiskLevel",
      "Status",
      "Fee_GEL",
    ];
    const rows = appointments.map((a) => [
      a.id,
      `"${a.patientName}"`,
      `"${a.specialty}"`,
      a.timeSlot,
      a.leadDays,
      a.smsReceived ? 1 : 0,
      a.previousNoShows,
      a.riskScore,
      a.riskLevel,
      a.status,
      a.feeGel,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "clinicflow-simulation-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  // AI ჩატის გაგზავნა
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isSendingChat) return;

    const question = chatInput.trim();
    setChatInput("");
    setChatMessages((prev) => [
      ...prev,
      { id: `U-${Date.now()}`, sender: "USER", text: question },
    ]);
    setIsSendingChat(true);

    const contextSummary = `სულ ვიზიტი: ${metrics.total}, მაღალი რისკის: ${metrics.highRiskCount}, Waitlist-ით შევსებული: ${metrics.filledCount}, Waitlist-ში მომლოდინე: ${waitlist.length}, დაცული შემოსავალი: ${metrics.protectedRevenue}₾, დატვირთვა: ${metrics.utilization}%.`;

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CHAT_ANALYSIS",
          payload: { message: question, contextSummary },
        }),
      });
      const data = await res.json();
      setChatMessages((prev) => [
        ...prev,
        {
          id: `A-${Date.now()}`,
          sender: "AGENT",
          text: data.reply,
          source: data.source,
        },
      ]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `A-${Date.now()}`,
          sender: "AGENT",
          text: "კავშირის დროებითი შეფერხება. სცადეთ თავიდან.",
        },
      ]);
    } finally {
      setIsSendingChat(false);
    }
  };

  const riskBadgeStyle = (level: AppointmentItem["riskLevel"]) => {
    if (level === "HIGH") return "bg-red-100 text-red-700 border-red-200";
    if (level === "MEDIUM") return "bg-amber-100 text-amber-700 border-amber-200";
    return "bg-emerald-100 text-emerald-700 border-emerald-200";
  };

  const statusLabel = (status: AppointmentItem["status"]) => {
    switch (status) {
      case "FILLED_FROM_WAITLIST":
        return "შევსებულია Waitlist-ით";
      case "CANCELLED":
        return "გაუქმებული";
      case "AT_RISK":
        return "რისკის ქვეშ";
      default:
        return "დადასტურებული";
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                ClinicFlow AI
              </h1>
              <p className="text-xs text-slate-500">
                Kaggle No-Show პროგნოზი, Smart Waitlist სიმულატორი და AI კოორდინატორი
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition">
              <Upload className="h-4 w-4 text-blue-600" />
              <span>Kaggle CSV ატვირთვა</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvUpload}
                className="hidden"
              />
            </label>

            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition"
            >
              <Download className="h-4 w-4" />
              <span>რეპორტი (CSV)</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-xs font-medium text-slate-500">სულ ვიზიტი დღეს</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{metrics.total}</p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-xs font-medium text-slate-500">მაღალი No-Show რისკი</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{metrics.highRiskCount}</p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-xs font-medium text-slate-500">შევსებული Waitlist-ით</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{metrics.filledCount}</p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-xs font-medium text-slate-500">დაცული შემოსავალი</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{metrics.protectedRevenue}₾</p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 col-span-2 lg:col-span-1">
            <p className="text-xs font-medium text-slate-500">განრიგის დატვირთვა</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{metrics.utilization}%</p>
          </div>
        </section>

        {/* Main 3-Column Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Appointments & Simulation (6 cols) */}
          <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarCheck className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  დღის განრიგი და No-Show რისკები
                </h2>
              </div>
              <span className="text-xs text-slate-500">
                Kaggle მოდელი: LeadTime + SMS + ისტორია
              </span>
            </div>

            <div className="space-y-3">
              {appointments.map((apt) => (
                <div
                  key={apt.id}
                  className="rounded-xl border border-slate-200 p-3.5 hover:border-slate-300 transition bg-slate-50/50"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                          {apt.timeSlot}
                        </span>
                        <span className="font-semibold text-slate-900">{apt.patientName}</span>
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-full border ${riskBadgeStyle(
                            apt.riskLevel
                          )}`}
                        >
                          რისკი {apt.riskScore}% ({apt.riskLevel})
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        {apt.specialty} • {apt.feeGel}₾ • ჩაწერილია {apt.leadDays} დღით ადრე • წინა გაცდენა: {apt.previousNoShows} • SMS:{" "}
                        {apt.smsReceived ? "კი" : "არა"}
                      </p>
                      {apt.replacedBy && (
                        <p className="text-xs text-emerald-700 font-medium mt-1">
                          ✓ ჩაანაცვლა: {apt.replacedBy}
                        </p>
                      )}
                    </div>

                    <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700">
                      {statusLabel(apt.status)}
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center gap-2">
                    {apt.status !== "CANCELLED" && (
                      <button
                        onClick={() => simulateCancellationAndFill(apt.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-medium transition"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>გაუქმების სიმულაცია + Waitlist</span>
                      </button>
                    )}

                    <button
                      onClick={() =>
                        handleGenerateSms({
                          patientName: apt.patientName,
                          specialty: apt.specialty,
                          timeSlot: apt.timeSlot,
                          purpose: "RISK_REMINDER",
                          riskScore: apt.riskScore,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-medium transition"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>AI SMS შეხსენება</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Middle: Smart Waitlist Queue (3 cols) */}
          <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-emerald-600" />
                <h2 className="text-base font-semibold text-slate-900">Waitlist ({waitlist.length})</h2>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              პაციენტები, რომლებიც მზად არიან სწრაფად შეავსონ გამოთავისუფლებული დრო.
            </p>

            <div className="space-y-3">
              {waitlist.map((cand) => (
                <div
                  key={cand.id}
                  className="rounded-xl border border-slate-200 p-3 bg-emerald-50/30 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900">{cand.patientName}</span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Match {cand.matchScore}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {cand.preferredSpecialty} • {cand.feeGel}₾
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>მოქნილობა: {cand.flexibility === "HIGH" ? "მაღალი" : "საშუალო"}</span>
                    <span>გადაუდებლობა: {cand.urgency}</span>
                  </div>
                  <button
                    onClick={() =>
                      handleGenerateSms({
                        patientName: cand.patientName,
                        specialty: cand.preferredSpecialty,
                        timeSlot: "უახლოეს სლოტზე",
                        purpose: "WAITLIST_INVITE",
                      })
                    }
                    className="w-full mt-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition"
                  >
                    <Send className="h-3 w-3" />
                    <span>AI მოსაწვევი SMS</span>
                  </button>
                </div>
              ))}

              {waitlist.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
                  მომლოდინეთა სია ამჟამად ცარიელია — დაამატეთ ახალი კანდიდატი ქვემოთ.
                </div>
              )}
            </div>
          </div>

          {/* Right: AI Agent & SMS Generator (3 cols) */}
          <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-indigo-600" />
                <h2 className="text-base font-semibold text-slate-900">AI კოორდინატორი</h2>
              </div>

              {/* SMS Generator Box */}
              <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-indigo-900">
                    AI შეტყობინების გენერატორი
                  </span>
                  {isGeneratingSms && (
                    <span className="text-[11px] text-indigo-600 animate-pulse">მუშავდება...</span>
                  )}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                  {smsDraft}
                </p>
                {smsMeta && <p className="text-[11px] text-indigo-700 font-medium">{smsMeta}</p>}
              </div>

              {/* AI Chat Messages */}
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl p-2.5 text-xs leading-relaxed ${
                      msg.sender === "AGENT"
                        ? "bg-slate-100 text-slate-800"
                        : "bg-blue-600 text-white ml-4"
                    }`}
                  >
                    <p>{msg.text}</p>
                    {msg.source && msg.sender === "AGENT" && (
                      <p className="text-[10px] text-slate-500 mt-1">{msg.source}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleSendChat} className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="ჰკითხეთ AI აგენტს..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={isSendingChat}
                className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition disabled:opacity-50"
                title="გაგზავნა"
              >
                <MessageSquare className="h-4 w-4" />
              </button>
            </form>
          </div>
        </section>

        {/* Bottom Section: Add Appointment, Add Waitlist, Activity Log */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Add Appointment Form (5 cols) */}
          <form
            onSubmit={handleAddAppointment}
            className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-blue-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                ახალი ვიზიტის დამატება (რისკის ავტო-გამოთვლით)
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                type="text"
                required
                placeholder="პაციენტის სახელი და გვარი"
                value={newAptName}
                onChange={(e) => setNewAptName(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2"
              />
              <select
                value={newAptSpecialty}
                onChange={(e) => setNewAptSpecialty(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="კარდიოლოგია">კარდიოლოგია</option>
                <option value="თერაპია">თერაპია</option>
                <option value="ენდოკრინოლოგია">ენდოკრინოლოგია</option>
                <option value="ნევროლოგია">ნევროლოგია</option>
              </select>

              <label className="space-y-1">
                <span className="text-slate-600">დროის სლოტი</span>
                <input
                  type="text"
                  value={newAptSlot}
                  onChange={(e) => setNewAptSlot(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5"
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-600">ჩაწერიდან დღეები (LeadTime)</span>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={newAptLeadDays}
                  onChange={(e) => setNewAptLeadDays(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5"
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-600">წინა გაცდენები</span>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={newAptPrevNoShows}
                  onChange={(e) => setNewAptPrevNoShows(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5"
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-600">ასაკი / საფასური (₾)</span>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    max={110}
                    value={newAptAge}
                    onChange={(e) => setNewAptAge(Number(e.target.value))}
                    className="w-1/2 rounded-lg border border-slate-300 px-2.5 py-1.5"
                  />
                  <input
                    type="number"
                    min={20}
                    max={500}
                    value={newAptFee}
                    onChange={(e) => setNewAptFee(Number(e.target.value))}
                    className="w-1/2 rounded-lg border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
              </label>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newAptSms}
                  onChange={(e) => setNewAptSms(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span>SMS გაიგზავნა (SMS_received)</span>
              </label>

              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
              >
                ვიზიტის დამატება
              </button>
            </div>
          </form>

          {/* Add Waitlist Candidate Form (3 cols) */}
          <form
            onSubmit={handleAddWaitlist}
            className="lg:col-span-3 bg-white rounded-xl border border-slate-200 p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-semibold text-slate-900">ახალი კანდიდატი Waitlist-ში</h3>
            </div>

            <div className="space-y-2.5 text-xs">
              <input
                type="text"
                required
                placeholder="კანდიდატის სახელი და გვარი"
                value={newWlName}
                onChange={(e) => setNewWlName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <select
                value={newWlSpecialty}
                onChange={(e) => setNewWlSpecialty(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="კარდიოლოგია">კარდიოლოგია</option>
                <option value="თერაპია">თერაპია</option>
                <option value="ენდოკრინოლოგია">ენდოკრინოლოგია</option>
                <option value="ნევროლოგია">ნევროლოგია</option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newWlFlex}
                  onChange={(e) => setNewWlFlex(e.target.value as "HIGH" | "MEDIUM")}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
                >
                  <option value="HIGH">მოქნილობა: მაღალი</option>
                  <option value="MEDIUM">მოქნილობა: საშუალო</option>
                </select>
                <select
                  value={newWlUrgency}
                  onChange={(e) => setNewWlUrgency(e.target.value as "HIGH" | "MEDIUM" | "LOW")}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
                >
                  <option value="HIGH">სასწრაფო: HIGH</option>
                  <option value="MEDIUM">სასწრაფო: MEDIUM</option>
                  <option value="LOW">სასწრაფო: LOW</option>
                </select>
              </div>
              <input
                type="number"
                min={20}
                max={500}
                value={newWlFee}
                onChange={(e) => setNewWlFee(Number(e.target.value))}
                placeholder="ვიზიტის საფასური (₾)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
            >
              Waitlist-ში დამატება
            </button>
          </form>

          {/* Activity Log (4 cols) */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-slate-700" />
              <h3 className="text-sm font-semibold text-slate-900">სიმულაციის ისტორია (Audit Log)</h3>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {logs.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-0.5">
                    <span className="font-semibold text-slate-700">{item.type}</span>
                    <span>{item.timestamp}</span>
                  </div>
                  <p className="text-slate-700 leading-snug">{item.message}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}