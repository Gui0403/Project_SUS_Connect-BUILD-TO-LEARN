import { navFor, ROLE_LABELS } from "@/lib/roles";
import type { User } from "@/lib/types";
import { LogoutButton } from "./logout-button";
import { MobileNav } from "./mobile-nav";

export function Topbar({ user }: { user: User }) {
    return (
        <header className="relative flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 md:px-6">
            <div className="flex items-center gap-3">
                <MobileNav items={navFor(user.role)} />
                <p className="text-sm font-semibold text-teal-800 md:hidden">SUS Connect</p>
            </div>
            <div className="flex items-center gap-4">
                <div className="text-right">
                    <p className="text-sm font-medium text-slate-900">{user.full_name}</p>
                    <p className="text-xs text-slate-500">{ROLE_LABELS[user.role]}</p>
                </div>
                <LogoutButton />
            </div>
        </header>
    );
}
