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
  "რომელი
