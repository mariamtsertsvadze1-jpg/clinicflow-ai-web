@@ -1,33 +1,19 @@
interface ExternalAgentPayload {
"use client";

import React, { useState } from "react";

// ... აქ თქვენი interface-ები ...

// ექსპორტის (export) გარეშე — მხოლოდ ფაილის შიგნით გამოსაყენებლად
async function callClinicAgent(payload: {
  mode: "SMS" | "CHAT";
  prompt?: string;
  appointment?: {
    id?: string;
    patientName?: string;
    specialty?: string;
    timeSlot?: string;
    leadDays?: number;
    smsReceived?: boolean;
    previousNoShows?: number;
    riskScore?: number;
    riskLevel?: string;
    feeGel?: number;
  };
  appointment?: unknown;
  appointmentsCount: number;
  waitlistCount: number;
  highRiskCount: number;
  protectedRevenueGel: number;
}

interface AgentUiResponse {
  reply: string;
  source: string;
  model?: string;
}

export async function callClinicAgent(
  payload: ExternalAgentPayload
): Promise<AgentUiResponse> {
}) {
  const externalUrl = process.env.NEXT_PUBLIC_AGENT_URL?.trim();

  if (externalUrl) {
@@ -53,16 +39,14 @@ export async function callClinicAgent(
          return {
            reply: replyText,
            source: data?.source || "EXTERNAL_AGENT",
            model: data?.model,
          };
        }
      }
    } catch (err) {
      console.error("External agent call failed, falling back:", err);
      console.error("External agent call failed:", err);
    }
  }

  // სარეზერვო გამოძახება არსებულ /api/agent მარშრუტზე
  const fallbackRes = await fetch("/api/agent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
@@ -75,16 +59,17 @@ export async function callClinicAgent(
      return {
        reply: fallbackData.reply,
        source: fallbackData.source || "FALLBACK_AGENT",
        model: fallbackData.model,
      };
    }
  }

  return {
    reply:
      payload.mode === "SMS"
        ? `გამარჯობა ${payload.appointment?.patientName || "პაციენტო"}, გთხოვთ დაადასტუროთ ვიზიტი (${payload.appointment?.timeSlot || "დღეს"}).`
        : `დაგეგმილია ${payload.appointmentsCount} ვიზიტი, მაღალი რისკის: ${payload.highRiskCount}, Waitlist-ში: ${payload.waitlistCount}, დაცული შემოსავალი: ${payload.protectedRevenueGel} ₾.`,
    reply: `დაგეგმილია ${payload.appointmentsCount} ვიზიტი, მაღალი რისკის: ${payload.highRiskCount}, Waitlist-ში: ${payload.waitlistCount}, დაცული შემოსავალი: ${payload.protectedRevenueGel} ₾.`,
    source: "FALLBACK_AGENT",
  };
}

export default function Page() {
  // ... თქვენი კომპონენტის კოდი ...
  return <div>...</div>;
}
