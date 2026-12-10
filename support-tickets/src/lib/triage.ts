
import supabase from "./supabaseClient";

export async function triageTicket(ticketId: string): Promise<void> {
  const { error } = await supabase.functions.invoke("triage-ticket", {
    body: { ticketId },
  });

  if (error) throw error;
}
