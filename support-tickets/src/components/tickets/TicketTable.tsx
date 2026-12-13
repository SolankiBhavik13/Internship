
import { Link, useNavigate } from "react-router";
import type { Ticket, TicketStatus } from "../../types/database";

import {
  PRIORITY_COLORS,
  STATUS_COLORS,
  CATEGORY_COLORS,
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
  const navigate = useNavigate();

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-700 bg-slate-900">
      <table className="w-full min-w-[1000px] text-left">
        <thead className="border-b border-slate-700 bg-slate-800">
          <tr>
            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-300">
              Subject
            </th>

            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-300">
              Customer
            </th>

            <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-300">
              Category
            </th>

            <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-300">
              Priority
            </th>

            <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-300">
              Status
            </th>

            <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-300">
              Created
            </th>

            <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-300">
              Actions
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-800">
          {tickets.map((ticket) => {
            const isUpdating = updatingTicketId === ticket.id;

            return (
              <tr
                key={ticket.id}
                onClick={() => navigate(`/ticket/${ticket.id}`)}
                className="cursor-pointer transition-colors hover:bg-slate-800/50"
              >
                {/* Subject */}
                <td className="max-w-xs px-5 py-2.5">
                  <Link
                    to={`/ticket/${ticket.id}`}
                    onClick={(event) => event.stopPropagation()}
                    title={ticket.subject}
                    className="block truncate font-medium text-white hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    {ticket.subject}
                  </Link>
                </td>

                {/* Customer */}
                <td className="px-5 py-2.5">
                  <p className="text-sm font-medium text-slate-200">
                    {ticket.customer_name}
                  </p>

                  <p className="text-xs text-slate-400">
                    {ticket.customer_email}
                  </p>
                </td>

                {/* Category */}
                <td className="px-5 py-2.5 text-right">
                  <span
                    className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${CATEGORY_COLORS[ticket.category]}`}
                  >
                    {ticket.category}
                  </span>
                </td>

                {/* Priority */}
                <td className="px-5 py-2.5 text-right">
                  <span
                    className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${PRIORITY_COLORS[ticket.priority]}`}
                  >
                    {ticket.priority}
                  </span>
                </td>

                {/* Status */}
                <td className="px-5 py-2.5 text-right">
                  <span
                    className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[ticket.status]}`}
                  >
                    {ticket.status.replace("_", " ")}
                  </span>
                </td>

                {/* Created */}
                <td className="px-5 py-2.5 text-right text-sm text-slate-400">
                  {new Date(ticket.created_at).toLocaleDateString()}
                </td>

                {/* Actions */}
                <td className="px-5 py-2.5 text-right">
                  {ticket.status === TICKET_STATUS.OPEN && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={(event) => {
                        event.stopPropagation();

                        void onTicketStatusChange(
                          ticket.id,
                          TICKET_STATUS.IN_PROGRESS
                        );
                      }}
                      className="cursor-pointer rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isUpdating ? "Starting..." : "Start"}
                    </button>
                  )}

                  {ticket.status === TICKET_STATUS.IN_PROGRESS && (
                    <span className="text-xs font-medium text-blue-400">
                      In Progress
                    </span>
                  )}

                  {ticket.status === TICKET_STATUS.RESOLVED && (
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
