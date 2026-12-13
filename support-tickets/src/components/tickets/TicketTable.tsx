
import { Link } from "react-router";

import type { Ticket, TicketStatus } from "../../types/database";

import {
  CATEGORY_COLORS,
  PRIORITY_COLORS,
  STATUS_COLORS,
  TICKET_STATUS,
} from "../../data/constants";

type TicketTableProps = {
  tickets: Ticket[];
  onTicketStatusChange: (
    ticketId: string,
    status: TicketStatus
  ) => Promise<void>;
  updatingTicketId: string | null;
};

function TicketTable({
  tickets,
  onTicketStatusChange,
  updatingTicketId,
}: TicketTableProps) {
  function formatLabel(value: string) {
    return value.charAt(0).toUpperCase() +
      value.slice(1).replace(/_/g, " ");
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-700 bg-slate-900">
      <table className="w-full min-w-[850px] text-left text-sm">
        <thead className="border-b border-slate-700 bg-slate-800/70">
          <tr className="text-xs uppercase tracking-wider text-slate-400">
            <th className="px-5 py-4 font-semibold">Subject</th>
            <th className="px-5 py-4 font-semibold">Customer</th>
            <th className="px-5 py-4 font-semibold">Category</th>
            <th className="px-5 py-4 font-semibold">Priority</th>
            <th className="px-5 py-4 font-semibold">Status</th>
            <th className="px-5 py-4 font-semibold">Created</th>
            <th className="px-5 py-4 font-semibold">Actions</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-800">
          {tickets.map((ticket) => {
            const isUpdating = updatingTicketId === ticket.id;

            return (
              <tr
                key={ticket.id}
                className="transition hover:bg-slate-800/50"
              >
                {/* Subject */}
                <td className="px-5 py-4">
                  <Link
                    to={`/ticket/${ticket.id}`}
                    className="font-medium text-white transition hover:text-blue-400"
                  >
                    {ticket.subject}
                  </Link>
                </td>

                {/* Customer */}
                <td className="px-5 py-4">
                  <p className="font-medium text-slate-200">
                    {ticket.customer_name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {ticket.customer_email}
                  </p>
                </td>

                {/* Category */}
                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                      CATEGORY_COLORS[ticket.category]
                    }`}
                  >
                    {formatLabel(ticket.category)}
                  </span>
                </td>

                {/* Priority */}
                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                      PRIORITY_COLORS[ticket.priority]
                    }`}
                  >
                    {formatLabel(ticket.priority)}
                  </span>
                </td>

                {/* Status */}
                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                      STATUS_COLORS[ticket.status]
                    }`}
                  >
                    {formatLabel(ticket.status)}
                  </span>
                </td>

                {/* Created */}
                <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                  {formatDate(ticket.created_at)}
                </td>

                {/* Actions */}
                <td className="px-5 py-4">
                  {ticket.status === TICKET_STATUS.OPEN ? (
                    <button
                      type="button"
                      disabled={isUpdating || updatingTicketId !== null}
                      onClick={() =>
                        void onTicketStatusChange(
                          ticket.id,
                          TICKET_STATUS.IN_PROGRESS
                        )
                      }
                      className="cursor-pointer rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isUpdating ? "Starting..." : "Start"}
                    </button>
                  ) : ticket.status === TICKET_STATUS.IN_PROGRESS ? (
                    <span className="text-xs font-medium text-amber-400">
                      In progress
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-green-400">
                      Completed
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default TicketTable;
