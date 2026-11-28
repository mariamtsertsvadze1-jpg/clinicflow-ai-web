"use client";

import React, { useMemo, useState } from "react";

type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

interface Appointment {
  id: string;
  timeSlot: string;
  patientName: string;
  specialty: string;
  feeGel: number;
  leadDays: number;
  smsReceived: boolean;
  previousNoShows: number;
  riskScore: number;
  riskLevel: RiskLevel;
  status: "SCHEDULED" | "CONFIRMED" | "CANCELLED";
  replacedBy?: string;
}

interface WaitlistCandidate {
  id: string;
  patientName: string;
  specialty: string;
  feeGel: number;
  matchPercent: number;
  urgency: RiskLevel;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  source?: string;
}

const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: "apt-1",
    timeSlot: "10:00",
    patientName: "ნინო ბერიძე",
    specialty: "კარდიოლოგია",
    feeGel: 95,
    leadDays: 22,
    smsReceived: false,
    previousNoShows: 2,
    riskScore: 90,
    riskLevel: "HIGH",
    status: "SCHEDULED",
  },
  {
    id: "apt-2",
    timeSlot: "11:00",
    patientName: "გიორგი კაპანაძე",
    specialty: "თერაპია",
    feeGel: 70,
    leadDays: 3,
    smsReceived: true,
    previousNoShows: 0,
    riskScore: 5,
    riskLevel: "LOW",
    status: "CONFIRMED",
  },
  {
    id: "apt-3",
    timeSlot: "12:30",
    patientName: "მარიამ ლომიძე",
    specialty: "ენდოკრინოლოგია",
    feeGel: 85,
    leadDays: 16,
    smsReceived: false,
    previousNoShows: 1,
    riskScore: 72,
    riskLevel: "HIGH",
    status: "SCHEDULED",
  },
  {
    id: "apt-4",
    timeSlot: "14:00",
    patientName: "დავით მელაძე",
    specialty: "ნევროლოგია",
    feeGel: 90,
    leadDays: 6,
    smsReceived: true,
    previousNoShows: 1,
    riskScore: 24,
    riskLevel: "LOW",
    status: "CONFIRMED",
  },
];

const INITIAL_WAITLIST: WaitlistCandidate[] = [
  {
    id: "wl-1",
    patientName: "თამარ გელაშვილი",
    specialty: "კარდიოლოგია",
    feeGel: 95,
    matchPercent: 98,
    urgency: "HIGH",
  },
  {
    id: "wl-2",
    patientName: "ლუკა სანიკიძე",
    specialty: "ენდოკრინოლოგია",
    feeGel: 85,
    matchPercent: 94,
    urgency: "MEDIUM",
  },
  {
    id: "wl-3",
    patientName: "ქეთევან წერეთელი",
    specialty: "თერაპია",
    feeGel: 70,
    matchPercent: 88,
    urgency: "HIGH",
  },
];

function computeRisk(
  leadDays: number,
  smsReceived: boolean,
  previousNoShows: number
): {
  riskScore: number;
  riskLevel: RiskLevel;
} {
  let score = 10;
  score += Math.min(35, Math.max(0, leadDays * 1.4));
  score += smsReceived ? -15 : 20;
  score += previousNoShows * 22;
  const clamped = Math.max(5, Math.min(95, Math.round(score)));
  const level: RiskLevel =
    clamped >= 65 ? "HIGH" : clamped >= 35 ? "MEDIUM" : "LOW";
  return { riskScore: clamped, riskLevel: level };
}

export default function HomePage() {
  const [appointments, setAppointments] =
    useState<Appointment[]>(INITIAL_APPOINTMENTS);
  const [waitlist, setWaitlist] =
    useState<WaitlistCandidate[]>(INITIAL_WAITLIST);
  const [protectedRevenueGel, setProtectedRevenueGel] = useState<number>(0);
  const [auditLogs, setAuditLogs] = useState<string[]>([]);
  const [showAuditLog, setShowAuditLog] = useState<boolean>(false);

  // ახალი პაციენტის დამატების გრაფის state-ები
  const [newTimeSlot, setNewTimeSlot] = useState<string>("15:30");
  const [newPatientName, setNewPatientName] = useState<string>("");
  const [newSpecialty, setNewSpecialty] = useState<string>("კარდიოლოგია");
  const [newFeeGel, setNewFeeGel] = useState<number>(85);
  const [newLeadDays, setNewLeadDays] = useState<number>(7);
  const [newSmsReceived, setNewSmsReceived] = useState<boolean>(false);
  const [newPreviousNoShows, setNewPreviousNoShows] = useState<number>(0);
  const [addedNotice, setAddedNotice] = useState<string>("");

  const [chatInput, setChatInput] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "გამარჯობა! მკითხეთ დღევანდელი ვიზიტების, No-Show რისკების ან Waitlist-ით ჩანაცვლების შესახებ, ან დააჭირეთ „AI SMS შეხსენება“-ს კონკრეტულ პაციენტზე.",
      source: "GEMINI_AI",
    },
  ]);
  const [isLoadingAgent, setIsLoadingAgent] = useState<boolean>(false);

  const highRiskCount = useMemo(
    () =>
      appointments.filter(
        (a) => a.status !== "CANCELLED" && a.riskLevel === "HIGH"
      ).length,
    [appointments]
  );

  const activeAppointmentsCount = useMemo(
    () => appointments.filter((a) => a.status !== "CANCELLED").length,
    [appointments]
  );

  function handleAddAppointment(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = newPatientName.trim();
    if (!cleanName) return;

    const { riskScore, riskLevel } = computeRisk(
      newLeadDays,
      newSmsReceived,
      newPreviousNoShows
    );

    const created: Appointment = {
      id: `apt-${Date.now()}`,
      timeSlot: newTimeSlot.trim() || "16:00",
      patientName: cleanName,
      specialty: newSpecialty.trim() || "თერაპია",
      feeGel: Number(newFeeGel) || 80,
      leadDays: Number(newLeadDays) || 0,
      smsReceived: newSmsReceived,
      previousNoShows: Number(newPreviousNoShows) || 0,
      riskScore,
      riskLevel,
      status: "SCHEDULED",
    };

    setAppointments((prev) => [...prev, created]);
    setAuditLogs((prev) => [
      `${created.timeSlot} — დაემატა ახალი ვიზიტი: ${created.patientName} (რისკი ${created.riskScore}%).`,
      ...prev,
    ]);
    setAddedNotice(`დაემატა: ${created.patientName} (${created.timeSlot}, რისკი ${created.riskScore}%)`);
    setNewPatientName("");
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
        `${target.timeSlot} — ${target.patientName}-ის ვიზიტი გაუქმდა (Waitlist-ში თავისუფალი კანდიდატი არ იყო).`,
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
          appointmentsCount: activeAppointmentsCount,
          waitlistCount: waitlist.length,
          highRiskCount,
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
          text: `გამარჯობა ${apt.patientName}, შეგახსენებთ ${apt.timeSlot} საათზე დაგეგმილ ვიზიტს (${apt.specialty}). გთხოვთ დაადასტუროთ დასწრება.`,
          source: "FALLBACK_AGENT",
        },
      ]);
    } finally {
      setIsLoadingAgent(false);
    }
  }

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = chatInput.trim();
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
          appointmentsCount: activeAppointmentsCount,
          waitlistCount: waitlist.length,
          highRiskCount,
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
          text: `სტატუსის შეჯამება: დაგეგმილია ${activeAppointmentsCount} ვიზიტი (მაღალი რისკის: ${highRiskCount}), Waitlist-შია ${waitlist.length} კანდიდატი, დაცული შემოსავალი: ${protectedRevenueGel} ₾.`,
          source: "FALLBACK_AGENT",
        },
      ]);
    } finally {
      setIsLoadingAgent(false);
    }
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
        const { riskScore, riskLevel } = computeRisk(
          leadDays,
          smsReceived,
          previousNoShows
        );

        parsed.push({
          id: `csv-${Date.now()}-${idx}`,
          timeSlot,
          patientName,
          specialty,
          feeGel,
          leadDays,
          smsReceived,
          previousNoShows,
          riskScore,
          riskLevel,
          status: "SCHEDULED",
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
      "timeSlot,patientName,specialty,feeGel,leadDays,smsReceived,previousNoShows,riskScore,riskLevel,status\n";
    const rows = appointments
      .map((a) =>
        [
          a.timeSlot,
          a.patientName,
          a.specialty,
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
    link.download = "clinicflow-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">ClinicFlow AI</h1>
            <p className="text-sm text-slate-600">
              No-Show პროგნოზი, Smart Waitlist სიმულაცია და AI კოორდინატორი
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700">
              დაცული შემოსავალი: {protectedRevenueGel} ₾
            </span>
            <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              CSV ატვირთვა
              <input
                type="file"
                accept=".csv"
                onChange={handleCsvUpload}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={handleExportCsv}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              რეპორტი (CSV)
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* მარცხენა სვეტი: დღის განრიგი + ახალი პაციენტის გრაფა */}
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                დღის განრიგი და No-Show რისკები
              </h2>
              <span className="text-xs text-slate-500">
                აქტიური: {activeAppointmentsCount}
              </span>
            </div>

            <div className="space-y-3">
              {appointments.map((apt) => (
                <div
                  key={apt.id}
                  className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-slate-900">
                      <span className="mr-2 font-mono text-sm text-slate-600">
                        {apt.timeSlot}
                      </span>
                      {apt.patientName}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        apt.riskLevel === "HIGH"
                          ? "bg-red-100 text-red-700"
                          : apt.riskLevel === "MEDIUM"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      რისკი {apt.riskScore}% ({apt.riskLevel})
                    </span>
                  </div>

                  <div className="text-xs text-slate-600">
                    {apt.specialty} • {apt.feeGel} ₾ • ჩაწერილია {apt.leadDays}{" "}
                    დღით ადრე • წინა გაცდენა: {apt.previousNoShows} • SMS:{" "}
                    {apt.smsReceived ? "კი" : "არა"}
                  </div>

                  {apt.status === "CANCELLED" ? (
                    <div className="text-xs font-medium text-rose-700">
                      გაუქმებული
                      {apt.replacedBy ? ` • ჩანაცვლდა: ${apt.replacedBy}` : ""}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleSimulateCancelAndWaitlist(apt.id)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        გაუქმების სიმულაცია + Waitlist
                      </button>
                      <button
                        type="button"
                        onClick={() => handleGenerateSms(apt)}
                        className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                      >
                        AI SMS შეხსენება
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* ყოველთვის ღია გრაფა ახალი პაციენტის/ვიზიტის დასამატებლად */}
            <form
              onSubmit={handleAddAppointment}
              className="space-y-3 rounded-lg border border-blue-200 bg-blue-50/40 p-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  ახალი პაციენტის დამატება
                </h3>
                {addedNotice && (
                  <span className="font-medium text-emerald-700">
                    {addedNotice}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-slate-600">დრო</label>
                  <input
                    type="text"
                    value={newTimeSlot}
                    onChange={(e) => setNewTimeSlot(e.target.value)}
                    placeholder="15:30"
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-600">ფასი (₾)</label>
                  <input
                    type="number"
                    value={newFeeGel}
                    onChange={(e) => setNewFeeGel(Number(e.target.value))}
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-slate-600">
                  პაციენტის სახელი და გვარი
                </label>
                <input
                  type="text"
                  required
                  value={newPatientName}
                  onChange={(e) => setNewPatientName(e.target.value)}
                  placeholder="მაგ: ანა კვარაცხელია"
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-slate-600">
                    მიმართულება
                  </label>
                  <input
                    type="text"
                    value={newSpecialty}
                    onChange={(e) => setNewSpecialty(e.target.value)}
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-600">
                    ჩაწერიდან დღეები
                  </label>
                  <input
                    type="number"
                    value={newLeadDays}
                    onChange={(e) => setNewLeadDays(Number(e.target.value))}
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 items-center gap-2.5">
                <div>
                  <label className="mb-1 block text-slate-600">
                    წინა გაცდენები
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newPreviousNoShows}
                    onChange={(e) =>
                      setNewPreviousNoShows(Number(e.target.value))
                    }
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
                  />
                </div>
                <label className="mt-4 flex items-center gap-2 text-slate-700">
                  <input
                    type="checkbox"
                    checked={newSmsReceived}
                    onChange={(e) => setNewSmsReceived(e.target.checked)}
                  />
                  SMS მიღებულია
                </label>
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                პაციენტის დამატება
              </button>
            </form>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowAuditLog((prev) => !prev)}
                className="text-xs font-medium text-slate-600 underline hover:text-slate-900"
              >
                {showAuditLog
                  ? "სიმულაციის ისტორიის დამალვა"
                  : `სიმულაციის ისტორია (${auditLogs.length})`}
              </button>
              {showAuditLog && (
                <ul className="mt-2 space-y-1 rounded-lg bg-slate-100 p-3 text-xs text-slate-700">
                  {auditLogs.length === 0 ? (
                    <li>ჯერ სიმულაცია არ შესრულებულა.</li>
                  ) : (
                    auditLogs.map((log, i) => <li key={i}>• {log}</li>)
                  )}
                </ul>
              )}
            </div>
          </section>

          {/* შუა სვეტი: Waitlist */}
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
            <h2 className="text-lg font-semibold">
              Waitlist ({waitlist.length})
            </h2>
            <p className="text-xs text-slate-500">
              პაციენტები, რომლებიც მზად არიან სწრაფად შეავსონ გათავისუფლებული
              დრო.
            </p>
            <div className="space-y-3">
              {waitlist.map((cand) => (
                <div
                  key={cand.id}
                  className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">
                      {cand.patientName}
                    </span>
                    <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                      Match {cand.matchPercent}%
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {cand.specialty} • {cand.feeGel} ₾
                  </div>
                  <div className="text-xs text-slate-500">
                    სასწრაფო: {cand.urgency}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* მარჯვენა სვეტი: AI კოორდინატორი */}
          <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">AI კოორდინატორი</h2>
              <div className="max-h-[420px] space-y-3 overflow-y-auto rounded-lg bg-slate-50 p-3">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-lg p-3 text-sm ${
                      msg.role === "user"
                        ? "ml-8 bg-blue-600 text-white"
                        : "mr-4 border border-slate-200 bg-white text-slate-800"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                    {msg.role === "assistant" && msg.source && (
                      <div className="mt-1.5 font-mono text-[11px] uppercase text-slate-400">
                        {msg.source}
                      </div>
                    )}
                  </div>
                ))}
                {isLoadingAgent && (
                  <div className="text-xs text-slate-500">
                    AI კოორდინატორი ამზადებს პასუხს...
                  </div>
                )}
              </div>
            </div>

            <form onSubmit={handleSendChat} className="mt-4 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="ჰკითხეთ AI აგენტს..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isLoadingAgent}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                გაგზავნა
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
