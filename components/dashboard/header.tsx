"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { Session } from "next-auth";
import { Leaf, LogOut, User, ChevronDown } from "lucide-react";
import { useState, useRef, useEffect } from "react";

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrateur",
  BUYER: "Acheteur",
  PRODUCER: "Producteur",
  TRANSPORTER: "Transporteur",
};

export function DashboardHeader({ session }: { session: Session }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <header className="h-16 bg-white border-b border-gray-100 flex items-center px-6 gap-4 sticky top-0 z-30">
      {/* Logo */}
      <Link href="/dashboard" className="flex items-center gap-2 font-bold text-gray-900">
        <div className="w-8 h-8 rounded-lg bg-green-600 flex items-center justify-center">
          <Leaf className="w-4 h-4 text-white" />
        </div>
        <span className="hidden sm:block text-green-700">Agrilink Congo</span>
      </Link>

      <div className="flex-1" />

      {/* User menu */}
      <div className="relative" ref={ref}>
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors text-sm"
        >
          <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center">
            <User className="w-4 h-4 text-green-700" />
          </div>
          <div className="hidden sm:block text-left">
            <div className="font-medium text-gray-900 leading-tight">{session.user.name}</div>
            <div className="text-xs text-gray-400 leading-tight">
              {ROLE_LABELS[session.user.role] ?? session.user.role}
            </div>
          </div>
          <ChevronDown className="w-4 h-4 text-gray-400" />
        </button>

        {open && (
          <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-gray-100 rounded-lg shadow-lg py-1 z-50">
            <div className="px-3 py-2 border-b border-gray-50">
              <p className="text-xs font-semibold text-gray-700">{session.user.name}</p>
              <p className="text-xs text-gray-400">{session.user.email}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/auth/login" })}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Se déconnecter
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
