"use client";

import React, { useState } from "react";

// ... აქ თქვენი interface-ები ...

// ექსპორტის (export) გარეშე — მხოლოდ ფაილის შიგნით გამოსაყენებლად
async function callClinicAgent(payload: {
  mode: "SMS" | "CHAT";
  prompt?: string;
  appointment?: unknown;
  appointmentsCount: number;
  waitlistCount: number;
  highRiskCount: number;
  protectedRevenueGel: number;
}) {
  const externalUrl = process.env.NEXT_PUBLIC_AGENT_URL?.trim();

  if (externalUrl) {
    try {
      const res = await fetch(externalUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        const replyText =
          typeof data?.reply === "string"
            ? data.reply.trim()
            : typeof data?.response === "string"
              ? data.response.trim()
              : typeof data?.text === "string"
                ? data.text.trim()
                : "";

        if (replyText) {
          return {
            reply: replyText,
            source: data?.source || "EXTERNAL_AGENT",
          };
        }
      }
    } catch (err) {
      console.error("External agent call failed:", err);
    }
  }

  const fallbackRes = await fetch("/api/agent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (fallbackRes.ok) {
    const fallbackData = await fallbackRes.json();
    if (fallbackData?.reply) {
      return {
        reply: fallbackData.reply,
        source: fallbackData.source || "FALLBACK_AGENT",
      };
    }
  }

  return {
    reply: `დაგეგმილია ${payload.appointmentsCount} ვიზიტი, მაღალი რისკის: ${payload.highRiskCount}, Waitlist-ში: ${payload.waitlistCount}, დაცული შემოსავალი: ${payload.protectedRevenueGel} ₾.`,
    source: "FALLBACK_AGENT",
  };
}

export default function Page() {
  // ... თქვენი კომპონენტის კოდი ...
  return <div>...</div>;
}
