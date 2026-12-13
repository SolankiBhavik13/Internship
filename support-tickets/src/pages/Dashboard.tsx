
import { useEffect, useState } from "react";
import supabase from "../lib/supabaseClient";
import PageHeader from "../components/ui/PageHeader";
import TicketTable from "../components/tickets/TicketTable";
import type { Ticket } from "../types/database";

import { TICKET_STATUS } from "../data/constants";

// Priority values used for sorting tickets
const PRIORITY_ORDER: Record<string, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

function Dashboard() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch tickets from Supabase
  async function loadTickets() {
    setLoading(true);
    setError(null);

    const { data, error: dbError } = await supabase
      .from("tickets")
      .select("*")
      .order("created_at", { ascending: false });

    if (dbError) {
      setError(dbError.message);
    } else if (data) {
      setTickets(data as unknown as Ticket[]);
    }

    setLoading(false);
  }

  // Load tickets when Dashboard opens
  useEffect(() => {
    loadTickets();
  }, []);

  // Sort tickets by priority (highest first), then oldest first.
  // Always sort a copy to avoid mutating React state.
  const sorted = [...tickets].sort((a, b) => {
    const byPriority =
      PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];

    if (byPriority !== 0) return byPriority;

    return (
      new Date(a.created_at).getTime() -
      new Date(b.created_at).getTime()
    );
  });

  // Calculate open ticket count
  const openCount = tickets.filter(
    (ticket) => ticket.status === TICKET_STATUS.OPEN
  ).length;

  return (
    <div>
      <PageHeader
        title="Tickets"
        subtitle="Every customer problem, newest first - AI already triaged them"
      />

      {/* Ticket Count and Refresh Button */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-400">
          {tickets.length} {tickets.length === 1 ? "ticket" : "tickets"} -{" "}
          {openCount} still open
          <span className="ml-2 text-blue-400">
            · Sorted by priority
          </span>
        </p>

        <button
          onClick={loadTickets}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={loading ? "animate-spin" : ""}
          >
            <path d="M20 7v5h-5" />
            <path d="M4 17v-5h5" />
            <path d="M5.64 9A8 8 0 0 1 19 7l1 5" />
            <path d="M4 12l1 5a8 8 0 0 0 13.36-2" />
          </svg>

          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-600 border-t-blue-500"></div>
          <p className="mt-4 text-slate-400">Loading tickets...</p>
        </div>
      ) : error ? (
        /* Error State */
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-400">
          Failed to load tickets: {error}
        </div>
      ) : tickets.length === 0 ? (
        /* Empty State */
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-12 text-center">
          <div className="mb-4 text-5xl">🎫</div>
          <h2 className="text-xl font-semibold text-white">
            No tickets yet
          </h2>
          <p className="mt-2 text-slate-400">
            No tickets yet - submit one from the home page.
          </p>
        </div>
      ) : (
        /* Tickets Table - displays the sorted tickets */
        <TicketTable tickets={sorted} />
      )}
    </div>
  );
}

export default Dashboard;
