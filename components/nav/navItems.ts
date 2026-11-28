import { Home, HelpCircle, Users, Settings, Info, BarChart3, Bookmark, type LucideIcon } from "lucide-react";

import type { Tone } from "@/lib/avatar";
export type { Tone } from "@/lib/avatar";
export interface NavItem {
  name: string;
  tone: Tone;
  path: string;
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { name: "Home", tone: "lime", path: "/feed", icon: Home },
  { name: "Questions", tone: "lavender", path: "/questions", icon: HelpCircle },
  { name: "Polls", tone: "peach", path: "/polls", icon: BarChart3 },
  { name: "Communities", tone: "sky", path: "/community", icon: Users },
  { name: "Saved", tone: "sun", path: "/saved", icon: Bookmark },
];

// Reached from the account card on desktop; listed in the mobile menu.
export const utilityNavItems: NavItem[] = [
  { name: "Settings", tone: "neutral", path: "/settings", icon: Settings },
  { name: "About", tone: "neutral", path: "/about", icon: Info },
];
