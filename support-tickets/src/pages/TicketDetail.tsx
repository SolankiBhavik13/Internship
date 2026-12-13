
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";

import supabase from "../lib/supabaseClient";

import type { Ticket, AiLog } from "../types/database";

import {
  CATEGORY_COLORS,
  PRIORITY_COLORS,
  STATUS_COLORS,
} from "../data/constants";

import AiReasoningPanel from "../components/tickets/AiReasoningPanel";

function TicketDetail() {
  const { id } = useParams();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [aiLogs, setAiLogs] = useState<AiLog[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);

  // Prevent multiple simultaneous AI requests
  const runningRef = useRef(false);

  // Fetch ticket and AI logs
  const loadTicketData = useCallback(
    async (ticketId: string, showLoading = true) => {
      if (showLoading) {
        setLoading(true);
      }

      setError(null);

      try {
        // Fetch ticket
        const { data, error: dbError } = await supabase
          .from("tickets")
          .select("*")
          .eq("id", ticketId)
          .maybeSingle();

        if (dbError) {
          throw dbError;
        }

        if (!data) {
          setTicket(null);
          setAiLogs([]);
          setNotFound(true);
          return;
        }

        setTicket(data as Ticket);
        setNotFound(false);

        // Fetch AI logs (latest first)
        const { data: logs, error: logsError } = await supabase
          .from("ai_logs")
          .select("*")
          .eq("ticket_id", ticketId)
          .order("created_at", { ascending: false });

        if (logsError) {
          throw logsError;
        }

        setAiLogs((logs ?? []) as AiLog[]);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred."
        );
      } finally {
        if (showLoading) {
          setLoading(false);
        }
      }
    },
    []
  );

  // Load ticket whenever ID changes
  useEffect(() => {
    if (!id) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    setTicket(null);
    setAiLogs([]);
    setError(null);
    setNotFound(false);
    setTriageError(null);

    void loadTicketData(id);
  }, [id, loadTicketData]);

  // Run AI Triage
  async function runTriage() {
    if (!id || runningRef.current) return;

    runningRef.current = true;
    setIsRunning(true);
    setTriageError(null);

    try {
      const { error: functionError } =
        await supabase.functions.invoke("triage-ticket", {
          body: {
            ticketId: id,
          },
        });

      if (functionError) {
        throw new Error(
          functionError.message || "AI triage failed."
        );
      }

      // Refresh ticket and AI logs after successful triage
      await loadTicketData(id, false);

      if (error) {
        throw new Error(error);
      }
    } catch (err) {
      setTriageError(
        err instanceof Error
          ? err.message
          : "Unable to run AI triage. Please try again."
      );
    } finally {
      runningRef.current = false;
      setIsRunning(false);
    }
  }

  // Format labels
  function formatLabel(value: string) {
    return (
      value.charAt(0).toUpperCase() +
      value.slice(1).replace(/_/g, " ")
    );
  }

  // Format date
  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // Calculate relative time
  function getRelativeTime(date: string) {
    const seconds = Math.floor(
      (Date.now() - new Date(date).getTime()) / 1000
    );

    if (!Number.isFinite(seconds)) return "Date unavailable";
    if (seconds < 0 || seconds < 60) return "Just now";

    if (seconds < 3600) {
      return `${Math.floor(seconds / 60)} minutes ago`;
    }

    if (seconds < 86400) {
      return `${Math.floor(seconds / 3600)} hours ago`;
    }

    if (seconds < 604800) {
      return `${Math.floor(seconds / 86400)} days ago`;
    }

    return `${Math.floor(seconds / 604800)} weeks ago`;
  }

  // Loading State
  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-600 border-t-blue-500" />

        <p className="mt-4 text-slate-400">
          Loading ticket details...
        </p>
      </div>
    );
  }

  // Error State
  if (error) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6">
        <h2 className="text-lg font-semibold text-red-400">
          Failed to load ticket
        </h2>

        <p className="mt-2 text-sm text-red-300">
          {error}
        </p>

        <Link
          to="/dashboard"
          className="mt-5 inline-block text-sm font-medium text-blue-400 hover:text-blue-300"
        >
          ← Back to Dashboard
        </Link>
      </div>
    );
  }

  // Not Found State
  if (notFound || !ticket) {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-900 p-12 text-center">
        <div className="mb-4 text-5xl">🎫</div>

        <h2 className="text-xl font-semibold text-white">
          Ticket not found
        </h2>

        <p className="mt-2 text-slate-400">
          It may have been removed or the ID is incorrect.
        </p>

        <Link
          to="/dashboard"
          className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          ← Back to Dashboard
        </Link>
      </div>
    );
  }

  // Ticket Details
  return (
    <div className="space-y-6">

      {/* Back Link */}
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 transition hover:text-blue-400"
      >
        ← Back to Dashboard
      </Link>

      {/* Ticket Header */}
      <div className="rounded-xl border border-slate-700 bg-slate-900 p-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Ticket Details
        </p>

        <h1 className="text-2xl font-bold leading-tight text-white">
          {ticket.subject}
        </h1>

        {/* Category, Priority and Status */}
        <div className="mt-4 flex flex-wrap gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              CATEGORY_COLORS[ticket.category]
            }`}
          >
            {formatLabel(ticket.category)}
          </span>

          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              PRIORITY_COLORS[ticket.priority]
            }`}
          >
            {formatLabel(ticket.priority)} Priority
          </span>

          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              STATUS_COLORS[ticket.status]
            }`}
          >
            {formatLabel(ticket.status)}
          </span>
        </div>

        {/* Created Date */}
        <div className="mt-5 border-t border-slate-800 pt-4">
          <p className="text-sm text-slate-400">
            Created {formatDate(ticket.created_at)}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            {getRelativeTime(ticket.created_at)}
          </p>
        </div>
      </div>

      {/* AI Reasoning Panel */}
      <AiReasoningPanel
        logs={aiLogs}
        onRerun={runTriage}
        isRunning={isRunning}
        error={triageError}
      />

      {/* Customer Information */}
      <div className="rounded-xl border border-slate-700 bg-slate-900 p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Customer Information
        </h2>

        <div className="space-y-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Customer Name
            </p>

            <p className="mt-1 text-sm text-slate-200">
              {ticket.customer_name}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Email Address
            </p>

            <a
              href={`mailto:${ticket.customer_email}`}
              className="mt-1 inline-block text-sm text-blue-400 transition hover:text-blue-300"
            >
              {ticket.customer_email}
            </a>
          </div>
        </div>

        <p className="mt-5 border-t border-slate-800 pt-4 text-xs text-slate-500">
          Customer replies and support conversations are handled
          through the ticket comment thread, not direct email.
        </p>
      </div>

      {/* Ticket Description */}
      <div className="rounded-xl border border-slate-700 bg-slate-900 p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Ticket Description
        </h2>

        <div className="max-h-96 max-w-4xl overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-slate-800 bg-slate-950 p-5 text-sm leading-relaxed text-slate-300">
          {ticket.description}
        </div>
      </div>

    </div>
  );
}

export default TicketDetail;
