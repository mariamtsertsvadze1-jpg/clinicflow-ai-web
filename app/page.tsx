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

  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newTimeSlot, setNewTimeSlot] = useState<string>("15:30");
  const [newPatientName, setNewPatientName] = useState<string>("");
  const [newSpecialty, setNewSpecialty] = useState<string>("კარდიოლოგია");
  const [newFeeGel, setNewFeeGel] = useState<number>(85);
  const [newLeadDays, setNewLeadDays] = useState<number>(7);
  const [newSmsReceived, setNewSmsReceived] = useState<boolean>(false);
  const [newPreviousNoShows, setNewPreviousNoShows] = useState<number>(0);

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
    setNewPatientName("");
    setShowAddForm(false);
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
