
# AI Triage Runbook – Week 8

## 1. Pipeline Overview

The customer submits a support ticket through the application.
The React client saves the ticket in Supabase.
The client invokes the triage-ticket Edge Function.
The function sends the ticket description to Gemini, validates the response, updates the ticket, and records the result in ai_logs.

Pipeline:

Submit Ticket -> Supabase -> Edge Function -> Gemini -> Update Ticket + AI Log

## 2. Failure Modes and Expected Behaviour

### A. Invalid Ticket ID

- Test: Send a fake ticket ID to the Edge Function.
- HTTP response: 404 Not Found.
- User sees: Ticket submission is not affected.
- Developer sees: A clean JSON error response.
- Saved state: No ticket is created for the invalid ID.

### B. Large Ticket Description

- Test: Submit a ticket with a 22,000-word description.
- Result: Ticket submission and AI processing succeeded.
- User sees: Normal confirmation with AI category and priority.
- Developer sees: Successful AI processing.
- Saved state: Ticket and AI log are saved.

### C. Invalid Gemini API Key

- Test: Temporarily replace GEMINI_API_KEY with an invalid key.
- Expected function response: HTTP 502.
- User sees: AI triage pending message.
- Developer sees: Gemini API failure in function logs.
- Saved state: Ticket remains saved; AI processing does not complete.

### D. Double Submission

- Test: Submit twice quickly.
- Expected result: One submission is processed.
- User sees: Normal submission confirmation.
- Developer sees: One corresponding AI log entry.
- Saved state: One ticket and one AI log entry.

## 3. Manual AI Retry

If AI triage fails, an agent can manually invoke the Edge Function again using the existing ticket ID.

Open PowerShell and run:

$body = @{
    ticketId = "YOUR_TICKET_UUID"
} | ConvertTo-Json

Invoke-RestMethod `
    -Uri "https://pomhmstkoaqcrsssrwrw.supabase.co/functions/v1/triage-ticket" `
    -Method Post `
    -Headers @{
        "Content-Type" = "application/json"
        "apikey" = "YOUR_SUPABASE_PUBLISHABLE_KEY"
        "Authorization" = "Bearer YOUR_SUPABASE_PUBLISHABLE_KEY"
    } `
    -Body $body

Replace YOUR_TICKET_UUID with the actual ticket UUID.
Replace YOUR_SUPABASE_PUBLISHABLE_KEY with your actual publishable key.

## 4. Contract-Word Fallback Rules

The AI response must use an allowed category:

- billing
- technical
- account
- other

The AI response must use an allowed priority:

- low
- medium
- high
- urgent

If the AI response contains an invalid category or priority, the application uses safe fallback values:

- Category: other
- Priority: medium

If AI processing fails, the ticket remains saved and its reasoning indicates that AI triage is pending.

These fallback rules prevent invalid AI output from breaking the ticket submission workflow.

## 5. Final Verification

- Broken ticket ID test completed.
- Large ticket test completed.
- Invalid API key test performed.
- Double submission test performed.
- Manual retry command documented.
- Production build and final clean submission to be verified.
