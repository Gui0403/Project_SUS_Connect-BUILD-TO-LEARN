"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/lib/roles";
import { NavLink } from "./nav-link";

// No celular a sidebar some; este menu abre pelo topo. Fecha sozinho ao trocar de tela.
export function MobileNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  // Guarda em qual tela o menu foi aberto: ao trocar de tela ele deixa de valer e o menu fecha.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt === pathname;

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="menu-celular"
        onClick={() => setOpenedAt(open ? null : pathname)}
        className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
      >
        Menu
      </button>
      {open ? (
        <nav
          id="menu-celular"
          aria-label="Principal (celular)"
          className="absolute inset-x-0 top-full z-20 space-y-1 border-b border-slate-200 bg-white p-3 shadow-md"
        >
          {items.map((item) => (
            <NavLink key={item.href} href={item.href} label={item.label} />
          ))}
        </nav>
      ) : null}
    </div>
  );
}
