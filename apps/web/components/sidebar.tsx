import { navFor } from "@/lib/roles";
import type { Role } from "@/lib/types";
import { NavLink } from "./nav-link";

export function Sidebar({ role }: { role: Role }) {
    return (
        <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white md:block">
            <div className="px-5 py-5">
                <p className="text-lg font-bold text-teal-800">SUS Connect</p>
                <p className="text-xs text-slate-500">Projeto educacional</p>
            </div>
            <nav className="space-y-1 px-3" aria-label="Principal">
                {navFor(role).map((item) => (
                    <NavLink key={item.href} href={item.href} label={item.label} />
                ))}
            </nav>
        </aside>
    );
}