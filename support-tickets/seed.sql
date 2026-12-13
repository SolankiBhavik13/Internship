
-- ==========================================
-- TicketDesk Demo Database Seed
-- Creates 2 agents, 6 tickets, 3 comments
-- and 6 AI log records.
-- Safe to run again using fixed IDs.
-- ==========================================

-- 1. INSERT AGENTS

INSERT INTO agents (id, name, email, role)
VALUES
(
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'Priya Sharma',
  'priya@example.com',
  'agent'
),
(
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'Arjun Mehta',
  'arjun@example.com',
  'admin'
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  email = EXCLUDED.email,
  role = EXCLUDED.role;


-- 2. INSERT TICKETS

INSERT INTO tickets (
  id,
  customer_name,
  customer_email,
  subject,
  description,
  category,
  priority,
  status,
  assigned_to
)
VALUES

(
  '11111111-1111-4111-8111-111111111111',
  'Ravi Kumar',
  'ravi@example.com',
  'Payment charged twice',
  'I was charged twice for my recent purchase. Please check my payment history and help me get the duplicate payment resolved.',
  'billing',
  'urgent',
  'open',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
),

(
  '22222222-2222-4222-8222-222222222222',
  'Sneha Patel',
  'sneha@example.com',
  'Cannot upload profile photo',
  'I am unable to upload my profile photo. The application keeps showing an error when I try to update my account picture.',
  'technical',
  'high',
  'open',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
),

(
  '33333333-3333-4333-8333-333333333333',
  'Imran Ali',
  'imran@example.com',
  'Change account email',
  'I want to change the email address associated with my account. Please explain the steps required to update it.',
  'account',
  'low',
  'in_progress',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
),

(
  '44444444-4444-4444-8444-444444444444',
  'Neha Shah',
  'neha@example.com',
  'Refund not received',
  'My refund was approved several days ago, but the amount has not appeared in my bank account. Please investigate.',
  'billing',
  'high',
  'resolved',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
),

(
  '55555555-5555-4555-8555-555555555555',
  'Karan Desai',
  'karan@example.com',
  'Application login problem',
  'I cannot log into my account even after entering the correct password. Please help me identify the problem.',
  'technical',
  'medium',
  'in_progress',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
),

(
  '66666666-6666-4666-8666-666666666666',
  'Aisha Khan',
  'aisha@example.com',
  'Account details update',
  'I need help updating my personal account details. I would like to know how to make these changes.',
  'other',
  'low',
  'open',
  NULL
)

ON CONFLICT (id) DO UPDATE SET
  customer_name = EXCLUDED.customer_name,
  customer_email = EXCLUDED.customer_email,
  subject = EXCLUDED.subject,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  priority = EXCLUDED.priority,
  status = EXCLUDED.status,
  assigned_to = EXCLUDED.assigned_to;


-- 3. INSERT TICKET COMMENTS

INSERT INTO ticket_comments (
  id,
  ticket_id,
  agent_id,
  comment
)
VALUES

(
  'c1111111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111111',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'We are reviewing the duplicate payment and checking the transaction details.'
),

(
  'c2222222-2222-4222-8222-222222222222',
  '33333333-3333-4333-8333-333333333333',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'Please verify your current email address before making the account update.'
),

(
  'c3333333-3333-4333-8333-333333333333',
  '44444444-4444-4444-8444-444444444444',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'The refund issue has been reviewed and the ticket has been resolved.'
)

ON CONFLICT (id) DO UPDATE SET
  comment = EXCLUDED.comment;


-- 4. INSERT AI LOGS

INSERT INTO ai_logs (
  id,
  ticket_id,
  ai_category,
  ai_priority,
  ai_reasoning
)
VALUES

(
  'd1111111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111111',
  'billing',
  'urgent',
  'Duplicate payment reports require urgent billing investigation.'
),

(
  'd2222222-2222-4222-8222-222222222222',
  '22222222-2222-4222-8222-222222222222',
  'technical',
  'high',
  'The profile photo upload failure indicates a technical issue affecting account functionality.'
),

(
  'd3333333-3333-4333-8333-333333333333',
  '33333333-3333-4333-8333-333333333333',
  'account',
  'low',
  'The customer needs assistance with a routine account email update.'
),

(
  'd4444444-4444-4444-8444-444444444444',
  '44444444-4444-4444-8444-444444444444',
  'billing',
  'high',
  'A delayed refund requires investigation by the billing team.'
),

(
  'd5555555-5555-4555-8555-555555555555',
  '55555555-5555-4555-8555-555555555555',
  'technical',
  'medium',
  'The login problem requires technical troubleshooting.'
),

(
  'd6666666-6666-4666-8666-666666666666',
  '66666666-6666-4666-8666-666666666666',
  'other',
  'low',
  'The customer is requesting general assistance with account details.'
)

ON CONFLICT (id) DO UPDATE SET
  ai_category = EXCLUDED.ai_category,
  ai_priority = EXCLUDED.ai_priority,
  ai_reasoning = EXCLUDED.ai_reasoning;


-- ==========================================
-- SEED COMPLETE
-- ==========================================
