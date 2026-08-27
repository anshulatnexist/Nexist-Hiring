"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Briefcase,
  Users,
  BadgeCheck,
  MessageCircle,
  UserPlus,
  BarChart3,
  Settings as SettingsIcon,
  ChevronDown,
  LogOut,
} from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { signOutAction } from "@/actions/auth";

type NavChild = { label: string; href: string };
type NavItem = {
  label: string;
  href: string;
  icon: React.ElementType;
  children?: NavChild[];
};

const NAV: NavItem[] = [
  { label: "Jobs", href: "/jobs", icon: Briefcase },
  { label: "Candidates", href: "/candidates", icon: Users },
  {
    label: "Assessments",
    href: "/assessments",
    icon: BadgeCheck,
    children: [
      { label: "My Assessments", href: "/assessments" },
      { label: "Test Library", href: "/assessments/library" },
      { label: "My Tests", href: "/assessments/my-tests" },
      { label: "My Questions", href: "/assessments/my-questions" },
    ],
  },
  { label: "Messenger", href: "/messenger", icon: MessageCircle },
  {
    label: "Onboarding",
    href: "/onboarding/flows",
    icon: UserPlus,
    children: [
      { label: "Flows", href: "/onboarding/flows" },
      { label: "Active Onboarding", href: "/onboarding/active" },
      { label: "Forms", href: "/onboarding/forms" },
      { label: "Document Center", href: "/onboarding/documents" },
    ],
  },
  {
    label: "Insights",
    href: "/dashboard",
    icon: BarChart3,
    children: [
      { label: "Dashboard", href: "/dashboard" },
      { label: "Assessments", href: "/insights/assessments" },
      { label: "Voice interview", href: "/insights/voice" },
      { label: "Video interview", href: "/insights/video" },
    ],
  },
  {
    label: "Settings",
    href: "/settings/api-keys",
    icon: SettingsIcon,
    children: [
      { label: "API Keys", href: "/settings/api-keys" },
      { label: "Users", href: "/settings/users" },
      { label: "Company Profile", href: "/settings/company" },
      { label: "Usage and Plan", href: "/settings/usage" },
    ],
  },
];

export function Sidebar({
  user,
}: {
  user: { name: string; email: string; role: string; avatarColor: string; companyName: string };
}) {
  const pathname = usePathname();
  const [openLabel, setOpenLabel] = useState<string | null>(
    NAV.find((n) => n.children?.some((c) => pathname.startsWith(c.href)))
      ?.label ?? null,
  );

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col bg-[var(--sidebar-bg)] text-[var(--sidebar-fg)]">
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-accent-violet text-sm font-bold text-white">
          N
        </div>
        <span className="text-base font-bold tracking-tight text-white">
          Nexist Hire
        </span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {NAV.map((item) => {
          const isActive =
            pathname === item.href ||
            item.children?.some((c) => pathname.startsWith(c.href));
          const isOpen = openLabel === item.label;
          return (
            <div key={item.label}>
              <button
                type="button"
                onClick={() => {
                  if (item.children) {
                    setOpenLabel(isOpen ? null : item.label);
                  }
                }}
                className={cn(
                  "group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
                  isActive
                    ? "bg-[var(--sidebar-active)] text-white"
                    : "text-[var(--sidebar-fg)] hover:bg-white/5 hover:text-white",
                )}
              >
                {item.children ? (
                  <span className="flex flex-1 items-center gap-3">
                    <item.icon size={17} />
                    {item.label}
                  </span>
                ) : (
                  <Link href={item.href} className="flex flex-1 items-center gap-3">
                    <item.icon size={17} />
                    {item.label}
                  </Link>
                )}
                {item.children && (
                  <ChevronDown
                    size={15}
                    className={cn("transition-transform", isOpen && "rotate-180")}
                  />
                )}
              </button>
              {item.children && isOpen && (
                <div className="ml-8 mt-1 space-y-0.5 border-l border-white/10 pl-3">
                  {item.children.map((c) => (
                    <Link
                      key={c.href}
                      href={c.href}
                      className={cn(
                        "block rounded-md px-2 py-1.5 text-sm transition",
                        pathname === c.href
                          ? "text-white font-medium"
                          : "text-[var(--sidebar-fg)] hover:text-white",
                      )}
                    >
                      {c.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2 rounded-lg px-2 py-2">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
            style={{ backgroundColor: user.avatarColor }}
          >
            {initials(user.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="truncate text-xs text-[var(--sidebar-fg)]">{user.role}</p>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              title="Sign out"
              className="rounded-md p-1.5 text-[var(--sidebar-fg)] transition hover:bg-white/10 hover:text-white"
            >
              <LogOut size={15} />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
