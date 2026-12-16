"use client";

import { useId, useRef } from "react";
import { Button } from "./button";

type Props = {
  label: string;
  title: string;
  description: string;
  confirmLabel: string;
  variant?: "primary" | "danger";
};

// Botão que pede confirmação num diálogo nativo (<dialog>). O diálogo fica DENTRO do <form>,
// então o botão "confirmar" (type="submit") envia o formulário da Server Action sem JavaScript extra.
// O <dialog> nativo já cuida do foco, da tecla Esc e do fundo bloqueado.
export function ConfirmButton({ label, title, description, confirmLabel, variant = "danger" }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  return (
    <>
      <Button type="button" variant={variant === "danger" ? "danger" : "primary"} onClick={() => dialogRef.current?.showModal()}>
        {label}
      </Button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-0 shadow-xl backdrop:bg-slate-900/40"
      >
        <div className="space-y-4 p-6">
          <h2 id={titleId} className="text-lg font-semibold text-slate-900">
            {title}
          </h2>
          <p id={descriptionId} className="text-sm text-slate-600">
            {description}
          </p>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => dialogRef.current?.close()}>
              Voltar
            </Button>
            <Button type="submit" variant={variant === "danger" ? "danger" : "primary"}>
              {confirmLabel}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
