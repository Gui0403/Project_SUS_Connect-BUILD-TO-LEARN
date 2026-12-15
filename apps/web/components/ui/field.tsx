import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
    label: string;
    error?: string | null;
    hint?: string;
};

export function Field({ label, error, hint, id, className = "", ...props }: Props) {
    const inputId = id ?? props.name;
    return (
        <div className="space-y-1">
            <label htmlFor={inputId} className="block text-sm font-medium text-slate-700">
                {label}
            </label>
            <input
                id={inputId}
                aria-invalid={error ? true : undefined}
                className={`block w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-600 ${error ? "border-red-400" : "border-slate-300"
                    } ${className}`}
                {...props}
            />
            {hint && !error ? <p className="text-xs text-slate-500">{hint}</p> : null}
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>
    );
}