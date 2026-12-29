"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FileText,
  ShoppingCart,
  Truck,
  CreditCard,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Package,
  Wallet,
  UserCircle,
} from "lucide-react";
import { useState } from "react";
import { useSession } from "next-auth/react";

interface NavItem {
  label: string;
  href?: string;
  icon: React.ReactNode;
  children?: NavItem[];
  badge?: number;
  roles?: string[];
  /** Show an orange dot when account status is PENDING_VERIFICATION */
  pendingBadge?: boolean;
}

const navItems: NavItem[] = [
  {
    label: "Tableau de bord",
    href: "/dashboard",
    icon: <LayoutDashboard className="w-4 h-4" />,
  },
  {
    label: "Factures",
    icon: <FileText className="w-4 h-4" />,
    roles: ["BUYER", "PRODUCER", "ADMIN"],
    children: [
      { label: "Toutes les factures", href: "/dashboard/invoices", icon: <FileText className="w-4 h-4" /> },
      { label: "Payées", href: "/dashboard/invoices/paid", icon: <CheckCircle2 className="w-4 h-4" /> },
      { label: "En attente", href: "/dashboard/invoices/pending", icon: <Clock className="w-4 h-4" /> },
      { label: "En retard", href: "/dashboard/invoices/overdue", icon: <AlertTriangle className="w-4 h-4" /> },
    ],
  },
  {
    label: "Produits",
    href: "/dashboard/products",
    icon: <Package className="w-4 h-4" />,
    roles: ["BUYER", "ADMIN"],
  },
  {
    label: "Mes produits",
    href: "/dashboard/my-products",
    icon: <Package className="w-4 h-4" />,
    roles: ["PRODUCER"],
  },
  {
    label: "Commandes",
    href: "/dashboard/orders",
    icon: <ShoppingCart className="w-4 h-4" />,
    roles: ["BUYER", "PRODUCER", "ADMIN"],
  },
  {
    label: "Livraisons",
    href: "/dashboard/deliveries",
    icon: <Truck className="w-4 h-4" />,
  },
  {
    label: "Paiements",
    href: "/dashboard/payments",
    icon: <CreditCard className="w-4 h-4" />,
    roles: ["BUYER", "PRODUCER", "ADMIN"],
  },
  {
    label: "Mes gains",
    href: "/dashboard/earnings",
    icon: <Wallet className="w-4 h-4" />,
    roles: ["TRANSPORTER", "ADMIN"],
  },
  {
    label: "Utilisateurs",
    href: "/dashboard/users",
    icon: <Users className="w-4 h-4" />,
    roles: ["ADMIN"],
  },
  {
    label: "Mon profil",
    href: "/dashboard/profile",
    icon: <UserCircle className="w-4 h-4" />,
    roles: ["BUYER", "PRODUCER", "TRANSPORTER"],
    pendingBadge: true,
  },
];

interface NavItemComponentProps {
  item: NavItem;
  userRole?: string;
  userStatus?: string;
}

function NavItemComponent({ item, userRole, userStatus }: NavItemComponentProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(
    item.children?.some((child) => child.href && pathname.startsWith(child.href)) ?? false
  );

  if (item.roles && !item.roles.includes(userRole ?? "")) return null;

  const isPending = item.pendingBadge && userStatus === "PENDING_VERIFICATION";

  if (item.children) {
    const isActive = item.children.some((child) => child.href && pathname.startsWith(child.href));

    return (
      <div>
        <button
          onClick={() => setOpen(!open)}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
            isActive
              ? "text-sun"
              : "text-green-100 hover:bg-green-700 hover:text-white"
          )}
        >
          {item.icon}
          <span className="flex-1 text-left">{item.label}</span>
          {open ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
        </button>
        {open && (
          <div className="mt-1 ml-4 pl-4 border-l border-green-700 space-y-1">
            {item.children.map((child) => (
              <NavItemComponent key={child.href} item={child} userRole={userRole} userStatus={userStatus} />
            ))}
          </div>
        )}
      </div>
    );
  }

  const isActive = item.href
    ? pathname === item.href ||
      (item.href !== "/dashboard" && pathname.startsWith(item.href))
    : false;

  return (
    <Link
      href={item.href ?? "#"}
      className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
        isActive
          ? "bg-sun text-ink font-semibold"
          : "text-green-100 hover:bg-green-700 hover:text-white"
      )}
    >
      <span className="relative flex-shrink-0">
        {item.icon}
        {isPending && (
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-amber-400 rounded-full border border-white" />
        )}
      </span>
      <span className="flex-1">{item.label}</span>
      {item.badge !== undefined && item.badge > 0 && (
        <span className="ml-auto bg-red-100 text-red-700 text-xs font-bold px-1.5 py-0.5 rounded-full">
          {item.badge}
        </span>
      )}
      {isPending && (
        <span className="text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-semibold">
          !
        </span>
      )}
    </Link>
  );
}

export function DashboardNav() {
  const { data: session } = useSession();

  return (
    <nav
      className="space-y-1"
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) {
          e.currentTarget.closest("details")?.removeAttribute("open");
        }
      }}
    >
      {navItems.map((item) => (
        <NavItemComponent
          key={item.label}
          item={item}
          userRole={session?.user?.role}
          userStatus={session?.user?.status}
        />
      ))}
    </nav>
  );
}
