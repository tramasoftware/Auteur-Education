import { getLandingAccountSummary } from "@/lib/auth/landing-account";

import { LandingV27App } from "./LandingV27App";
import "./landing-v27.css";

export async function LandingPage() {
  const account = await getLandingAccountSummary();
  return <LandingV27App account={account} />;
}
