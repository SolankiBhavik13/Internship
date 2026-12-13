
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import type { TicketComment } from "../../types/database";

type CommentWithAgent = TicketComment & {
  agents: { name: string } | null;
};

type CommentThreadProps = {
  comments: CommentWithAgent[];
  onAddComment: (comment: string) => Promise<boolean>;
  isSubmitting: boolean;
  error: string | null;
};

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDate(date: string) {
  return new Date(date).toLocaleString();
}

export default function CommentThread({
  comments,
  onAddComment,
  isSubmitting,
  error,
}: CommentThreadProps) {
  const { agent } = useAuth();
  const [draft, setDraft] = useState("");
  const [validationError, setValidationError] = useState<string | null>(
    null
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmed = draft.trim();

    if (!trimmed) {
      setValidationError("Please enter a comment.");
      return;
    }

    if (!agent || isSubmitting) return;

    setValidationError(null);

    const success = await onAddComment(trimmed);

    if (success) {
      setDraft("");
    }
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-gray-900">
          Comments
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Conversation and updates for this ticket.
        </p>
      </div>

      {comments.length === 0 ? (
        <p className="rounded-lg bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
          No comments yet - be the first to respond.
        </p>
      ) : (
        <div className="space-y-5">
          {comments.map((comment) => {
            const authorName = comment.agents?.name ?? "Customer note";

            return (
              <div key={comment.id} className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                  {comment.agents
                    ? getInitials(authorName)
                    : "CN"}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-sm font-semibold text-gray-900">
                      {authorName}
                    </span>
                    <span className="text-xs text-gray-400">
                      {formatDate(comment.created_at)}
                    </span>
                  </div>

                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">
                    {comment.comment}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {agent && (
        <form onSubmit={handleSubmit} className="mt-6 border-t border-gray-100 pt-5">
          <label
            htmlFor="ticket-comment"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Add a comment
          </label>

          <textarea
            id="ticket-comment"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setValidationError(null);
            }}
            placeholder="Write a professional response..."
            rows={4}
            disabled={isSubmitting}
            className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
          />

          {(validationError || error) && (
            <p className="mt-2 text-sm text-red-600">
              {validationError || error}
            </p>
          )}

          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || !agent}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Adding comment..." : "Add comment"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
