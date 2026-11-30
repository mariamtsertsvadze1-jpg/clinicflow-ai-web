"use client";

import React, { useMemo, useState } from "react";

type RiskLevel = "LOW" | "MEDIUM" | "HIGH";
type AppointmentStatus = "SCHEDULED" | "CONFIRMED" | "CANCELLED";
type ScheduleFilter = "ALL" | "HIGH" | "CONFIRMED";

interface Appointment {
  id: string;
  timeSlot: string;
  patientName: string;
  phone: string;
  specialty: string;
  doctorName: string;
  feeGel: number;
  leadDays: number;
  smsConfirmed: boolean;
  previousNoShows: number;
  riskScore: number;
  riskLevel: RiskLevel;
  riskReasons: string[];
  status: AppointmentStatus;
  replacedBy?: string;
}

interface WaitlistItem {
  id: string;
  patientName: string;
  phone: string;
  specialty: string;
  feeGel: number;
  matchPercent: number;
  priorityNote: string;
}

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  content: string;
  source?: string;
}

function calculateNoShowRisk(
  leadDays: number,
  smsConfirmed: boolean,
  previousNoShows: number
): {
  riskScore: number;
  riskLevel: RiskLevel;
  riskReasons: string[];
} {
  let score = 12;
  const reasons: string[] = [];

  if (leadDays >= 14) {
    score += 30;
    reasons.push(`ადრეული ჯავშანი (${leadDays} დღე)`);
  } else if (leadDays >= 7) {
    score += 12;
    reasons.push(`საშუალო ვადა (${leadDays} დღე)`);
  }

  if (!smsConfirmed) {
    score += 20;
    reasons.push("SMS დაუდასტურებელია");
  } else {
    score -= 12;
  }

  if (previousNoShows > 0) {
    score += previousNoShows * 22;
    reasons.push(`წინა გაცდენა: ${previousNoShows}`);
  }

  if (reasons.length === 0) {
    reasons.push("სტაბილური ისტორია • SMS დადასტურებულია");
  }

  const riskScore = Math.max(5, Math.min(96, Math.round(score)));
  const riskLevel: RiskLevel =
    riskScore >= 65 ? "HIGH" : riskScore >= 35 ? "MEDIUM" : "LOW";

  return { riskScore, riskLevel, riskReasons: reasons };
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
    smsConfirmed: false,
    previousNoShows: 2,
    ...calculateNoShowRisk(22, false, 2),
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
    smsConfirmed: true,
    previousNoShows: 0,
    ...calculateNoShowRisk(3, true, 0),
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
    smsConfirmed: false,
    previousNoShows: 1,
    ...calculateNoShowRisk(16, false, 1),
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
    smsConfirmed: true,
    previousNoShows: 1,
    ...calculateNoShowRisk(6, true, 1),
    status: "CONFIRMED",
  },
];

const INITIAL_WAITLIST: WaitlistItem[] = [
  {
    id: "wl-1",
    patientName: "თამარ გელაშვილი",
    phone: "+995 595 30 12 88",
    specialty: "კარდიოლოგია",
    feeGel: 95,
    matchPercent: 98,
    priorityNote: "მზადაა 20 წუთში მოსასვლელად",
  },
  {
    id: "wl-2",
    patientName: "ლუკა სანიკიძე",
    phone: "+995 551 77 49 10",
    specialty: "ენდოკრინოლოგია",
    feeGel: 85,
    matchPercent: 94,
    priorityNote: "სურს დღევანდელი პირველი თავისუფალი დრო",
  },
  {
    id: "wl-3",
    patientName: "ქეთევან წერეთელი",
    phone: "+995 568 92 04 61",
    specialty: "თერაპია",
    feeGel: 70,
    matchPercent: 89,
    priorityNote: "განმეორებითი კონსულტაცია",
  },
];

const SUGGESTED_QUESTIONS = [
  "შეაჯამე დღევანდელი მაღალი რისკის ვიზიტები",
  "რომელი სლოტი მოითხოვს სასწრაფო რეაგირებას?",
  "როგორ გავზარდოთ დაცული შემოსავალი Waitlist-ით?",
];

export default function ClinicFlowPage() {
  // ავტორიზაციის სტეიტი
  const [signedInEmail, setSignedInEmail] = useState<string>("");
  const [emailField, setEmailField] = useState<string>("");
  const [passwordField, setPasswordField] = useState<string>("");
  const [loginError, setLoginError] = useState<string>("");

  // კლინიკის ოპერაციული სტეიტი
  const [appointments, setAppointments] =
    useState<Appointment[]>(INITIAL_APPOINTMENTS);
  const [waitlist, setWaitlist] = useState<WaitlistItem[]>(INITIAL_WAITLIST);
  const [protectedGel, setProtectedGel] = useState<number>(0);
  const [activeFilter, setActiveFilter] = useState<ScheduleFilter>("ALL");
  const [activityLog, setActivityLog] = useState<string[]>([]);
  const [showLog, setShowLog] = useState<boolean>(false);

  // ახალი პაციენტის დამატების ფორმის სტეიტი
  const [patientName, setPatientName] = useState<string>("");
  const [phone, setPhone] = useState<string>("+995 599 00 00 00");
  const [timeSlot, setTimeSlot] = useState<string>("15:30");
  const [specialty, setSpecialty] = useState<string>("კარდიოლოგია");
  const [doctorName, setDoctorName] = useState<string>("დრ. ლევან მაისურაძე");
  const [feeGel, setFeeGel] = useState<number>(95);
  const [leadDays, setLeadDays] = useState<number>(14);
  const [previousNoShows, setPreviousNoShows] = useState<number>(0);
  const [smsConfirmed, setSmsConfirmed] = useState<boolean>(false);
  const [formMessage, setFormMessage] = useState<string>("");

  // AI ჩატის სტეიტი
  const [promptText, setPromptText] = useState<string>("");
  const [chatHistory, setChatHistory] = useState<ChatEntry[]>([
    {
      id: "init-msg",
      role: "assistant",
      content:
        "მოგესალმებით ClinicFlow AI კოორდინატორში. აირჩიეთ სწრაფი კითხვა, ჩაწერეთ შეკითხვა ან დააჭირეთ „AI SMS შეხსენება“-ს კონკრეტულ ვიზიტზე.",
      source: "GEMINI_AI",
    },
  ]);
  const [agentBusy, setAgentBusy] = useState<boolean>(false);

  const activeAppointments = useMemo(
    () => appointments.filter((item) => item.status !== "CANCELLED"),
    [appointments]
  );

  const highRiskAppointments = useMemo(
    () => activeAppointments.filter((item) => item.riskLevel === "HIGH"),
    [activeAppointments]
  );

  const scheduledRevenueGel = useMemo(
    () => activeAppointments.reduce((sum, item) => sum + item.feeGel, 0),
    [activeAppointments]
  );

  const highRiskRevenueGel = useMemo(
    () => highRiskAppointments.reduce((sum, item) => sum + item.feeGel, 0),
    [highRiskAppointments]
  );

  const visibleAppointments = useMemo(() => {
    if (activeFilter === "HIGH") {
      return appointments.filter((item) => item.riskLevel === "HIGH");
    }
    if (activeFilter === "CONFIRMED") {
      return appointments.filter((item) => item.status === "CONFIRMED");
    }
    return appointments;
  }, [appointments, activeFilter]);

  function handleEmailSignIn(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = emailField.trim().toLowerCase();
    if (!cleaned.includes("@") || !cleaned.includes(".")) {
      setLoginError("შეიყვანეთ ვალიდური ელფოსტის მისამართი.");
      return;
    }
    if (passwordField.trim().length < 4) {
      setLoginError("პაროლი უნდა იყოს მინიმუმ 4 სიმბოლო.");
      return;
    }
    setLoginError("");
    setSignedInEmail(cleaned);
  }

  function handleQuickDemoSignIn() {
    setLoginError("");
    setSignedInEmail("coordinator@clinicflow.ge");
  }

  function handleSignOut() {
    setSignedInEmail("");
    setEmailField("");
    setPasswordField("");
    setLoginError("");
  }

  function handleCreateAppointment(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = patientName.trim();
    if (!trimmedName) return;

    const risk = calculateNoShowRisk(leadDays, smsConfirmed, previousNo
