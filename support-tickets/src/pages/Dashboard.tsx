
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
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

// Validate status filter values
function isStatusFilter(
  value: string | null
): value is TicketStatus {
  return (
    value !== null &&
    Object.values(TICKET_STATUS).includes(value as TicketStatus)
  );
}

// Validate category filter values
function isCategoryFilter(
  value: string | null
): value is TicketCategory {
  return (
    value !== null &&
    Object.values(TICKET_CATEGORY).includes(value as TicketCategory)
  );
}

function Dashboard() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [query, setQuery] = useState("");

  // URL-based filter state
  const [params, setParams] = useSearchParams();

  const statusValue = params.get("status");
  const categoryValue = params.get("category");

  const statusFilter: "all" | TicketStatus =
    statusValue === null || statusValue === "all"
      ? "all"
      : isStatusFilter(statusValue)
        ? statusValue
        : "all";

  const categoryFilter: "all" | TicketCategory =
    categoryValue === null || categoryValue === "all"
      ? "all"
      : isCategoryFilter(categoryValue)
        ? categoryValue
        : "all";

  const [updatingTicketId, setUpdatingTicketId] =
    useState<string | null>(null);

  // Update status filter in URL
  function setStatusParam(next: "all" | TicketStatus) {
    const nextParams = new URLSearchParams(params);

    if (next === "all") {
      nextParams.delete("status");
    } else {
      nextParams.set("status", next);
    }

    setParams(nextParams);
  }

  // Update category filter in URL
  function setCategoryParam(next: "all" | TicketCategory) {
    const nextParams = new URLSearchParams(params);

    if (next === "all") {
      nextParams.delete("category");
    } else {
      nextParams.set("category", next);
    }

    setParams(nextParams);
  }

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
    void loadTickets();
  }, []);

  // Update ticket status in Supabase
  async function changeTicketStatus(
    ticketId: string,
    status: TicketStatus
  ): Promise<void> {
    if (updatingTicketId) return;

    setActionError(null);
    setUpdatingTicketId(ticketId);

    try {
      const { data, error: updateError } = await supabase
        .from("tickets")
        .update({ status })
        .eq("id", ticketId)
        .select("id, status")
        .maybeSingle();

      if (updateError) {
        setActionError(
          `Failed to update ticket: ${updateError.message}`
        );
        return;
      }

      if (!data) {
        setActionError(
          "No ticket was updated. Supabase returned no updated row. Please check your UPDATE and SELECT RLS policies."
        );
        return;
      }

      if (data.status !== status) {
        setActionError(
          `Unexpected ticket status returned: ${data.status}`
        );
        return;
      }

      // Refresh dashboard after successful update
      await loadTickets();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while updating the ticket."
      );
    } finally {
      setUpdatingTicketId(null);
    }
  }

  // Search → Status → Category
  const q = query.trim().toLowerCase();

  const visible = tickets
    .filter((ticket) => {
      return (
        q === "" ||
        ticket.subject.toLowerCase().includes(q) ||
        ticket.customer_name.toLowerCase().includes(q) ||
        ticket.customer_email.toLowerCase().includes(q)
      );
    })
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

  // Sort by priority, then oldest first
  const sorted = [...visible].sort((a, b) => {
    const byPriority =
      PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];

    if (byPriority !== 0) return byPriority;

    return (
      new Date(a.created_at).getTime() -
      new Date(b.created_at).getTime()
    );
  });

  // Count open tickets
  const openCount = tickets.filter(
    (ticket) => ticket.status === TICKET_STATUS.OPEN
  ).length;

  // Format filter labels
  const formatLabel = (value: string) =>
    value.charAt(0).toUpperCase() +
    value.slice(1).replace(/_/g, " ");

  // Check whether any filter is active
  const hasActiveFilters =
    query.trim() !== "" ||
    statusFilter !== "all" ||
    categoryFilter !== "all";

  // Clear search and all URL filters
  function clearFilters() {
    setQuery("");
    setParams(new URLSearchParams());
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
          type="button"
          onClick={() => void loadTickets()}
          disabled={loading || updatingTicketId !== null}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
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

        {/* Search */}
        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </div>

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by subject, customer name or email..."
            className="w-full rounded-lg border border-slate-700 bg-slate-900 py-3 pl-11 pr-11 text-sm text-white placeholder-slate-500 outline-none transition focus:border-blue-500"
          />

          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-4 text-slate-400 transition hover:text-white"
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        {/* Status Filters */}
        <div>
          <p className="mb-2 text-sm font-medium text-slate-300">
            Status
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setStatusParam("all")}
              className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition ${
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
                  type="button"
                  key={status}
                  onClick={() => setStatusParam(status)}
                  className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition ${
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
              type="button"
              onClick={() => setCategoryParam("all")}
              className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition ${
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
                  type="button"
                  key={category}
                  onClick={() => setCategoryParam(category)}
                  className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition ${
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

        {/* Clear Filters */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="cursor-pointer text-sm font-medium text-blue-400 transition hover:text-blue-300"
          >
            Clear filters ×
          </button>
        )}
      </div>

      {/* Status Update Error */}
      {actionError && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          {actionError}
        </div>
      )}

      {/* Loading and Error States */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-600 border-t-blue-500"></div>

          <p className="mt-4 text-slate-400">
            Loading tickets...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-400">
          Failed to load tickets: {error}
        </div>
      ) : sorted.length === 0 ? (
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-12 text-center">
          <div className="mb-4 text-5xl">🎫</div>

          <h2 className="text-xl font-semibold text-white">
            {hasActiveFilters
              ? "No tickets match your filters"
              : "No tickets yet"}
          </h2>

          <p className="mt-2 text-slate-400">
            {hasActiveFilters
              ? "Try changing your search or filters."
              : "No tickets yet - submit one from the home page."}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <TicketTable
          tickets={sorted}
          onTicketStatusChange={changeTicketStatus}
          updatingTicketId={updatingTicketId}
        />
      )}
    </div>
  );
}

export default Dashboard;
