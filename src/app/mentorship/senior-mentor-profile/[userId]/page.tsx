"use client";
// src/app/mentorship/senior-mentor-profile/[userId]/page.tsx

import { useParams } from "next/navigation";
import SeniorMentorLayout from "@/features/mentorship/components/senior-mentor/SeniorMentorLayout";

export default function SeniorMentorLanding() {
  const params = useParams();
  const userId = typeof params?.userId === "string" ? params.userId : "";

  return <SeniorMentorLayout userId={userId} activeTab="profile" />;
}
