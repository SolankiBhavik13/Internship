
import { useState, useRef } from "react";
import type { FormEvent } from "react";

import supabase from "../lib/supabaseClient";
import { triageTicket } from "../lib/triage";
import { TICKET_STATUS } from "../data/constants";

import type {
  TicketCategory,
  TicketPriority,
} from "../types/database";

type FormState = {
  name: string;
  email: string;
  subject: string;
  description: string;
};

type FormErrors = Partial<Record<keyof FormState, string>>;

type SubmittedTicket = {
  id: string;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  triageFailed: boolean;
};

const initialForm: FormState = {
  name: "",
  email: "",
  subject: "",
  description: "",
};

const SOFT_DESCRIPTION_LIMIT = 5000;

const PRIORITY_COLORS: Record<TicketPriority, string> = {
  low: "bg-green-500/10 text-green-400 border-green-500/30",
  medium: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  high: "bg-orange-500/10 text-orange-400 border-orange-500/30",
  urgent: "bg-red-500/10 text-red-400 border-red-500/30",
};

export default function Home() {
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] =
    useState<SubmittedTicket | null>(null);

  const submittingRef = useRef(false);

  function setField(field: keyof FormState, value: string) {
    setForm((f) => ({ ...f, [field]: value }));

    setErrors((prev) => ({
      ...prev,
      [field]: "",
    }));

    setSubmitError("");
  }

  function validateForm() {
    const newErrors: FormErrors = {};

    const name = form.name.trim();
    const email = form.email.trim();
    const subject = form.subject.trim();
    const description = form.description.trim();

    if (name.length < 2) {
      newErrors.name = "Name must be at least 2 characters.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (subject.length < 5) {
      newErrors.subject = "Subject must be at least 5 characters.";
    }

    if (description.length < 30) {
      newErrors.description =
        "Description must be at least 30 characters.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (submittingRef.current) return;

    if (!validateForm()) return;

    submittingRef.current = true;
    setIsSaving(true);
    setSubmitError("");

    try {
      const cleanName = form.name.trim();
      const cleanEmail = form.email.trim().toLowerCase();
      const cleanSubject = form.subject.trim();
      const cleanDescription = form.description.trim();

      // Step 1: Save the ticket with safe default values.
      const { data: ticket, error: ticketError } = await supabase
        .from("tickets")
        .insert({
          customer_name: cleanName,
          customer_email: cleanEmail,
          subject: cleanSubject,
          description: cleanDescription,
          category: "other",
          priority: "medium",
          status: TICKET_STATUS.OPEN,
        })
        .select("id, subject, category, priority")
        .single();

      if (ticketError || !ticket) {
        console.error("Ticket insertion failed:", ticketError);

        setSubmitError(
          "We couldn't submit your ticket right now. Please try again."
        );

        return;
      }

      // Step 2: Call the Edge Function.
      let triageFailed = false;

      try {
        await triageTicket(ticket.id);
      } catch (err) {
        console.error("AI triage failed, ticket saved:", err);
        triageFailed = true;
      }

      // Step 3: Fetch the latest ticket decision from Supabase.
      let finalCategory: TicketCategory = ticket.category;
      let finalPriority: TicketPriority = ticket.priority;

      try {
        const { data: updatedTicket, error: fetchError } =
          await supabase
            .from("tickets")
            .select("category, priority")
            .eq("id", ticket.id)
            .single();

        if (fetchError || !updatedTicket) {
          throw fetchError || new Error("Could not fetch updated ticket.");
        }

        finalCategory = updatedTicket.category;
        finalPriority = updatedTicket.priority;
      } catch (err) {
        console.error("Could not fetch updated ticket:", err);
        triageFailed = true;
      }

      // Step 4: Show the confirmation.
      setSubmitted({
        id: ticket.id,
        subject: ticket.subject,
        category: finalCategory,
        priority: finalPriority,
        triageFailed,
      });

      setForm({ ...initialForm });
      setErrors({});
    } catch (error) {
      console.error("Submission error:", error);

      setSubmitError(
        "Something went wrong. Please try again."
      );
    } finally {
      submittingRef.current = false;
      setIsSaving(false);
    }
  }

  function handleNewTicket() {
    setForm({ ...initialForm });
    setErrors({});
    setSubmitError("");
    setSubmitted(null);
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Hero Section */}
      <section className="text-center py-16 px-4">
        <h1 className="text-4xl font-bold mb-4">
          How can we help you?
        </h1>

        <p className="text-slate-400 text-lg">
          Submit a ticket and our support team will get back to you.
        </p>
      </section>

      <section className="max-w-xl mx-auto px-4 pb-16">
        {/* Confirmation Panel */}
        {submitted ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center shadow-lg">
            <div className="flex justify-center mb-5">
              <div className="bg-green-500/10 rounded-full p-4">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="40"
                  height="40"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-green-400"
                >
                  <path d="M20 6 9 17l-5-5" />
                  <circle cx="12" cy="12" r="10" />
                </svg>
              </div>
            </div>

            <h2 className="text-2xl font-bold text-green-400 mb-3">
              Ticket Submitted Successfully!
            </h2>

            <p className="text-white font-medium mb-4">
              {submitted.subject}
            </p>

            {submitted.triageFailed ? (
              <p className="text-slate-400 text-sm leading-6 mb-6">
                Your ticket is saved. Our AI will finish reviewing
                it shortly.
              </p>
            ) : (
              <div className="bg-slate-800 rounded-lg p-4 mb-6">
                <p className="text-slate-300 text-sm mb-3">
                  Our AI read your ticket:
                </p>

                <p className="text-white font-semibold capitalize mb-3">
                  {submitted.category} - {submitted.priority} priority
                </p>

                <span
                  className={`inline-block border rounded-full px-4 py-2 text-sm font-semibold capitalize ${
                    PRIORITY_COLORS[submitted.priority]
                  }`}
                >
                  {submitted.priority} priority
                </span>
              </div>
            )}

            <div className="bg-slate-800 rounded-lg p-4 mb-6">
              <p className="text-xs text-slate-400 mb-1">
                Ticket ID
              </p>

              <p className="text-sm text-slate-200 break-all">
                {submitted.id}
              </p>
            </div>

            <button
              type="button"
              onClick={handleNewTicket}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition"
            >
              Submit another ticket
            </button>
          </div>
        ) : (
          /* Submit Ticket Form */
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-lg">
            <h2 className="text-2xl font-semibold mb-6">
              Submit a Ticket
            </h2>

            {/* Submission Error */}
            {submitError && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg p-4 mb-5 text-sm">
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Name and Email */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="customer-name"
                    className="block text-sm text-slate-400 mb-2"
                  >
                    Customer Name
                  </label>

                  <input
                    id="customer-name"
                    type="text"
                    value={form.name}
                    onChange={(e) => setField("name", e.target.value)}
                    placeholder="Enter your name"
                    disabled={isSaving}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                  />

                  {errors.name && (
                    <p className="text-sm text-red-400 mt-1">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="customer-email"
                    className="block text-sm text-slate-400 mb-2"
                  >
                    Customer Email
                  </label>

                  <input
                    id="customer-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setField("email", e.target.value)}
                    placeholder="Enter your email"
                    disabled={isSaving}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                  />

                  {errors.email && (
                    <p className="text-sm text-red-400 mt-1">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              {/* Subject */}
              <div>
                <label
                  htmlFor="ticket-subject"
                  className="block text-sm text-slate-400 mb-2"
                >
                  Subject
                </label>

                <input
                  id="ticket-subject"
                  type="text"
                  value={form.subject}
                  onChange={(e) => setField("subject", e.target.value)}
                  placeholder="Enter ticket subject"
                  disabled={isSaving}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                />

                {errors.subject && (
                  <p className="text-sm text-red-400 mt-1">
                    {errors.subject}
                  </p>
                )}
              </div>

              {/* Description */}
              <div>
                <label
                  htmlFor="ticket-description"
                  className="block text-sm text-slate-400 mb-2"
                >
                  Description
                </label>

                <textarea
                  id="ticket-description"
                  rows={6}
                  value={form.description}
                  onChange={(e) =>
                    setField("description", e.target.value)
                  }
                  placeholder="Describe your issue in detail..."
                  disabled={isSaving}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 resize-y disabled:opacity-50"
                />

                {errors.description && (
                  <p className="text-sm text-red-400 mt-1">
                    {errors.description}
                  </p>
                )}

                <div className="flex flex-wrap justify-between items-center gap-2 mt-2">
                  <p className="text-xs text-slate-500">
                    The more detail you give, the better the AI can triage.
                  </p>

                  <span className="text-xs text-slate-400 whitespace-nowrap">
                    {form.description.length} characters
                  </span>
                </div>

                {form.description.length > SOFT_DESCRIPTION_LIMIT && (
                  <p className="text-sm text-amber-400 mt-2">
                    Very long description - consider summarizing.
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSaving}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition flex items-center justify-center gap-2"
              >
                {isSaving && (
                  <svg
                    className="h-5 w-5 animate-spin"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                    />
                  </svg>
                )}

                {isSaving ? "Submitting..." : "Submit Ticket"}
              </button>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
