import { ROLE_LABELS } from "@/lib/roles";
import type { User } from "@/lib/types";
import { LogoutButton } from "./logout-button";

export function Topbar({ user }: { user: User }) {
    return (
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
            <p className="text-sm font-semibold text-teal-800 md:hidden">SUS Connect</p>
            <div className="ml-auto flex items-center gap-4">
                <div className="text-right">
                    <p className="text-sm font-medium text-slate-900">{user.full_name}</p>
                    <p className="text-xs text-slate-500">{ROLE_LABELS[user.role]}</p>
                </div>
                <LogoutButton />
            </div>
        </header>
    );
}