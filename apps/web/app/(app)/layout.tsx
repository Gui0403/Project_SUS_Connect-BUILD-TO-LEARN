import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { getCurrentUser } from "@/lib/auth";

export default async function AppLayout({ children }: { children: ReactNode }) {
    const user = await getCurrentUser();
    if (user.must_change_password) redirect("/change-password");

    return (
        <div className="flex min-h-screen">
            <Sidebar role={user.role} />
            <div className="flex min-w-0 flex-1 flex-col">
                <Topbar user={user} />
                <main className="flex-1 p-6">{children}</main>
            </div>
        </div>
    );
}