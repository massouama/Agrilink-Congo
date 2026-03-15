"use client";

import { formatDateTime } from "@/lib/utils";
import { StatusBadge } from "./status-badge";
import { CheckCircle2, Clock, ArrowRight } from "lucide-react";

interface StatusHistoryEntry {
  id: string;
  oldStatus: string | null;
  newStatus: string;
  note: string | null;
  createdAt: Date | string;
  changedBy?: {
    id: string;
    name: string;
    role: string;
  } | null;
}

interface StatusTimelineProps {
  history: StatusHistoryEntry[];
  type: "invoice" | "order" | "delivery" | "payment" | "account";
}

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrateur",
  BUYER: "Acheteur",
  PRODUCER: "Producteur",
  TRANSPORTER: "Transporteur",
};

export function StatusTimeline({ history, type }: StatusTimelineProps) {
  if (history.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400 text-sm">
        Aucun historique de statut disponible
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Vertical line */}
      <div className="absolute left-5 top-2 bottom-2 w-0.5 bg-gray-100" />

      <div className="space-y-4">
        {history.map((entry, idx) => {
          const isFirst = idx === 0;
          const isLast = idx === history.length - 1;

          return (
            <div key={entry.id} className="relative flex gap-4">
              {/* Icon */}
              <div className="relative z-10 flex-shrink-0">
                {isLast ? (
                  <div className="w-10 h-10 rounded-full bg-green-50 border-2 border-green-200 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gray-50 border-2 border-gray-200 flex items-center justify-center">
                    <Clock className="w-4 h-4 text-gray-400" />
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="flex-1 pb-4">
                <div className="bg-white border border-gray-100 rounded-lg p-3 shadow-sm">
                  {/* Status transition */}
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    {entry.oldStatus && (
                      <>
                        <StatusBadge status={entry.oldStatus} type={type} />
                        <ArrowRight className="w-3 h-3 text-gray-400" />
                      </>
                    )}
                    <StatusBadge status={entry.newStatus} type={type} />
                    {isLast && (
                      <span className="ml-1 text-xs bg-green-50 text-green-700 px-1.5 py-0.5 rounded font-medium">
                        Actuel
                      </span>
                    )}
                  </div>

                  {/* Note */}
                  {entry.note && (
                    <p className="text-sm text-gray-600 mb-1.5 italic">"{entry.note}"</p>
                  )}

                  {/* Meta */}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
                    <span>{formatDateTime(entry.createdAt)}</span>
                    {entry.changedBy && (
                      <span className="flex items-center gap-1">
                        <span>par</span>
                        <span className="font-medium text-gray-600">
                          {entry.changedBy.name}
                        </span>
                        <span className="text-gray-400">
                          ({ROLE_LABELS[entry.changedBy.role] ?? entry.changedBy.role})
                        </span>
                      </span>
                    )}
                    {!entry.changedBy && <span>Système automatique</span>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
