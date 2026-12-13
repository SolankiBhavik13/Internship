
import { useEffect, useState } from "react";
import supabase from "../lib/supabaseClient";
import PageHeader from "../components/ui/PageHeader";
import TicketTable from "../components/tickets/TicketTable";
import type {
  Ticket,
  TicketStatus,
  TicketCategory,
} from "../types/database";

import {
  TICKET_STATUS,
  TICKET_CATEGORY,
  PRIORITY_ORDER,
} from "../data/constants";

function Dashboard() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filter states
  const [statusFilter, setStatusFilter] =
    useState<"all" | TicketStatus>("all");

  const [categoryFilter, setCategoryFilter] =
    useState<"all" | TicketCategory>("all");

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

  // Filter tickets by status and category
  const visible = tickets
    .filter((ticket) =>
      statusFilter === "all"
        ? true
        : ticket.status === statusFilter
    )
    .filter((ticket) =>
      categoryFilter === "all"
        ? true
        : ticket.category === categoryFilter
    );

  // Sort filtered tickets by priority, then oldest first
  // Always sort a copy to avoid mutating React state.
  const sorted = [...visible].sort((a, b) => {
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

  // Format filter labels
  const formatLabel = (value: string) =>
    value.charAt(0).toUpperCase() +
    value.slice(1).replace(/_/g, " ");

  // Check whether any filter is active
  const hasActiveFilters =
    statusFilter !== "all" || categoryFilter !== "all";

  // Clear both filters
  function clearFilters() {
    setStatusFilter("all");
    setCategoryFilter("all");
  }

  return (
    <div>
      <PageHeader
        title="Tickets"
        subtitle="Every customer problem, newest first - AI already triaged them"
      />

      {/* Ticket Count and Refresh Button */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="text-sm text-slate-400">
          <p>
            {tickets.length}{" "}
            {tickets.length === 1 ? "ticket" : "tickets"} -{" "}
            {sorted.length} shown
          </p>

          <p className="mt-1 text-xs">
            {openCount} still open · Sorted by priority
          </p>
        </div>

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

      {/* Filters */}
      <div className="mb-6 space-y-4">

        {/* Status Filters */}
        <div>
          <p className="mb-2 text-sm font-medium text-slate-300">
            Status
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setStatusFilter("all")}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                statusFilter === "all"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800 text-slate-400 hover:bg-slate-700"
              }`}
            >
              All ({tickets.length})
            </button>

            {Object.values(TICKET_STATUS).map((status) => {
              const count = tickets.filter(
                (ticket) => ticket.status === status
              ).length;

              return (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    statusFilter === status
                      ? "bg-blue-600 text-white"
                      : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                  }`}
                >
                  {formatLabel(status)} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Filters */}
        <div>
          <p className="mb-2 text-sm font-medium text-slate-300">
            Category
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setCategoryFilter("all")}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                categoryFilter === "all"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800 text-slate-400 hover:bg-slate-700"
              }`}
            >
              All ({tickets.length})
            </button>

            {Object.values(TICKET_CATEGORY).map((category) => {
              const count = tickets.filter(
                (ticket) => ticket.category === category
              ).length;

              return (
                <button
                  key={category}
                  onClick={() => setCategoryFilter(category)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    categoryFilter === category
                      ? "bg-blue-600 text-white"
                      : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                  }`}
                >
                  {formatLabel(category)} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Clear Filters Button */}
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="text-sm font-medium text-blue-400 transition hover:text-blue-300"
          >
            Clear filters ×
          </button>
        )}
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-600 border-t-blue-500"></div>
          <p className="mt-4 text-slate-400">
            Loading tickets...
          </p>
        </div>
      ) : error ? (
        /* Error State */
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-400">
          Failed to load tickets: {error}
        </div>
      ) : sorted.length === 0 ? (
        /* Empty States */
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-12 text-center">
          <div className="mb-4 text-5xl">🎫</div>

          <h2 className="text-xl font-semibold text-white">
            {hasActiveFilters
              ? "No tickets match your filters"
              : "No tickets yet"}
          </h2>

          <p className="mt-2 text-slate-400">
            {hasActiveFilters
              ? "Try changing your filters or clear them to see all tickets."
              : "No tickets yet - submit one from the home page."}
          </p>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        /* Tickets Table - displays filtered and sorted tickets */
        <TicketTable tickets={sorted} />
      )}
    </div>
  );
}

export default Dashboard;
