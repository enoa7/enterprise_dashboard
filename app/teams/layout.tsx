import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "ASE Team Delivery & Health",
  description: "A team support view for delivery pressure and outcome confidence.",
};

export default function TeamsLayout({ children }: { children: ReactNode }) {
  return children;
}
