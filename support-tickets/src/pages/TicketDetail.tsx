
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { Link, useParams } from "react-router";

import supabase from "../lib/supabaseClient";

import type {
  Ticket,
  TicketStatus,
  AiLog,
  TicketComment,
} from "../types/database";

import { useAuth } from "../context/AuthContext";

import {
  CATEGORY_COLORS,
  PRIORITY_COLORS,
  STATUS_COLORS,
  TICKET_STATUS,
} from "../data/constants";

import AiReasoningPanel from "../components/tickets/AiReasoningPanel";
import CommentThread from "../components/tickets/CommentThread";

type CommentWithAgent = TicketComment & {
  agents: { name: string } | null;
};

type TicketWithAgent = Ticket & {
  agents: { name: string } | null;
};

function TicketDetail() {
  const { id } = useParams();
  const { agent } = useAuth();

  const [ticket, setTicket] = useState<TicketWithAgent | null>(null);
  const [aiLogs, setAiLogs] = useState<AiLog[]>([]);
  const [comments, setComments] = useState<CommentWithAgent[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);

  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const [actionError, setActionError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const runningRef = useRef(false);
  const submittingCommentRef = useRef(false);

  // Fetch ticket and AI logs
  const loadTicketData = useCallback(
    async (ticketId: string, showLoading = true) => {
      if (showLoading) {
        setLoading(true);
      }

      setError(null);

      try {
        const { data, error: dbError } = await supabase
          .from("tickets")
          .select("*, agents(name)")
          .eq("id", ticketId)
          .maybeSingle();

        if (dbError) throw dbError;

        if (!data) {
          setTicket(null);
          setAiLogs([]);
          setNotFound(true);
          return;
        }

        setTicket(data as TicketWithAgent);
        setNotFound(false);

        const { data: logs, error: logsError } = await supabase
          .from("ai_logs")
          .select("*")
          .eq("ticket_id", ticketId)
          .order("created_at", { ascending: false });

        if (logsError) throw logsError;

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

  // Fetch comments oldest first
  const loadComments = useCallback(async () => {
    if (!id) return false;

    setCommentError(null);

    const { data, error: commentsError } = await supabase
      .from("ticket_comments")
      .select("*, agents(name)")
      .eq("ticket_id", id)
      .order("created_at", { ascending: true });

    if (commentsError) {
      setCommentError(commentsError.message);
      return false;
    }

    setComments((data ?? []) as CommentWithAgent[]);
    return true;
  }, [id]);

  // Load ticket and comments when the page opens
  useEffect(() => {
    if (!id) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    setTicket(null);
    setAiLogs([]);
    setComments([]);
    setError(null);
    setCommentError(null);
    setNotFound(false);
    setTriageError(null);
    setActionError(null);

    void loadTicketData(id);
    void loadComments();
  }, [id, loadTicketData, loadComments]);

  // Shared ticket update helper
  async function updateTicket(fields: Partial<Ticket>) {
    if (!id || isUpdating) return;

    setIsUpdating(true);
    setActionError(null);

    try {
      const { error: updateError } = await supabase
        .from("tickets")
        .update(fields)
        .eq("id", id);

      if (updateError) {
        setActionError("Could not save the change - try again");
        return;
      }

      await loadTicketData(id, false);
    } catch {
      setActionError("Could not save the change - try again");
    } finally {
      setIsUpdating(false);
    }
  }

  // Run AI Triage
  async function runTriage() {
    if (!id || runningRef.current) return;

    runningRef.current = true;
    setIsRunning(true);
    setTriageError(null);

    try {
      const { error: functionError } =
        await supabase.functions.invoke("triage-ticket", {
          body: { ticketId: id },
        });

      if (functionError) {
        throw new Error(
          functionError.message || "AI triage failed."
        );
      }

      await loadTicketData(id, false);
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

  // Add a comment as the signed-in agent
  async function addComment(comment: string): Promise<boolean> {
    if (!id || !agent || submittingCommentRef.current) {
      return false;
    }

    submittingCommentRef.current = true;
    setIsSubmittingComment(true);
    setCommentError(null);

    try {
      const { error: insertError } = await supabase
        .from("ticket_comments")
        .insert({
          ticket_id: id,
          agent_id: agent.id,
          comment: comment.trim(),
        });

      if (insertError) {
        throw insertError;
      }

      await loadComments();

      return true;
    } catch (err) {
      console.error("Comment submission error:", err);

      const message =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof err.message === "string"
          ? err.message
          : "Unable to add comment. Please try again.";

      setCommentError(message);

      return false;
    } finally {
      submittingCommentRef.current = false;
      setIsSubmittingComment(false);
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
    if (seconds < 60) return "Just now";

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

        <p className="mt-2 text-sm text-red-300">{error}</p>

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

  const isMine = agent?.id === ticket.assigned_to;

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
      <div
        className={`rounded-xl border p-6 ${
          ticket.status === TICKET_STATUS.RESOLVED
            ? "border-green-500/30 bg-green-500/5"
            : "border-slate-700 bg-slate-900"
        }`}
      >
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Ticket Details
        </p>

        <h1 className="break-words text-2xl font-bold leading-tight text-white">
          {ticket.subject}
        </h1>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${CATEGORY_COLORS[ticket.category]}`}>
            {formatLabel(ticket.category)}
          </span>

          <span className={`rounded-full px-3 py-1 text-xs font-medium ${PRIORITY_COLORS[ticket.priority]}`}>
            {formatLabel(ticket.priority)} Priority
          </span>

          <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_COLORS[ticket.status]}`}>
            {formatLabel(ticket.status)}
          </span>
        </div>

        <div className="mt-5 border-t border-slate-800 pt-4">
          <p className="text-sm text-slate-400">
            Created {formatDate(ticket.created_at)}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            {getRelativeTime(ticket.created_at)}
          </p>
        </div>
      </div>

      {/* Main Content and Control Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-2">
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
                  className="mt-1 inline-block break-all text-sm text-blue-400 transition hover:text-blue-300"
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

          {/* Comment Thread */}
          <CommentThread
            comments={comments}
            onAddComment={addComment}
            isSubmitting={isSubmittingComment}
            error={commentError}
          />
        </div>

        {/* Right Column: Ticket Controls */}
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-700 bg-slate-900 p-6">
            <h2 className="mb-5 text-lg font-semibold text-white">
              Ticket Controls
            </h2>

            {/* Status Select */}
            <div>
              <label
                htmlFor="ticket-status"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Ticket Status
              </label>

              <select
                id="ticket-status"
                value={ticket.status}
                disabled={isUpdating}
                onChange={(event) =>
                  updateTicket({
                    status: event.target.value as TicketStatus,
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {Object.values(TICKET_STATUS).map((status) => (
                  <option key={status} value={status}>
                    {formatLabel(status)}
                  </option>
                ))}
              </select>
            </div>

            {/* Current Assignee */}
            <div className="mt-6 border-t border-slate-800 pt-5">
              <p className="mb-2 text-sm font-medium text-slate-300">
                Assigned Agent
              </p>

              <p className="text-sm text-slate-400">
                {ticket.assigned_to
                  ? ticket.agents?.name
                    ? `Assigned to ${ticket.agents.name}`
                    : "Assigned agent"
                  : "Unassigned"}
              </p>
            </div>

            {/* Assign to Me */}
            {!isMine && agent && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() =>
                  updateTicket({
                    assigned_to: agent.id,
                  })
                }
                className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isUpdating ? "Updating..." : "Assign to me"}
              </button>
            )}

            {isMine && (
              <div className="mt-6 rounded-lg border border-green-500/20 bg-green-500/10 p-3 text-center text-sm font-medium text-green-400">
                Assigned to you
              </div>
            )}

            {actionError && (
              <p
                role="alert"
                className="mt-4 text-sm text-red-400"
              >
                {actionError}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default TicketDetail;
