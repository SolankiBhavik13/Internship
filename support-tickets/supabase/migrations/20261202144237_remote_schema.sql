CREATE TABLE "public"."agents" (
  "id"    uuid NOT NULL DEFAULT gen_random_uuid(),
  "name"  text NOT NULL,
  "email" text NOT NULL,
  "role"  text NOT NULL,
  CONSTRAINT "agents_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."agents"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."ai_logs" (
  "id"           uuid                        NOT NULL DEFAULT gen_random_uuid(),
  "ticket_id"    uuid                        NOT NULL,
  "ai_category"  text                        NOT NULL,
  "ai_priority"  text                        NOT NULL,
  "ai_reasoning" text                        NOT NULL,
  "created_at"   timestamp without time zone NOT NULL DEFAULT now(),
  CONSTRAINT "ai_logs_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."ai_logs"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."ticket_comments" (
  "id"         uuid                        NOT NULL DEFAULT gen_random_uuid(),
  "ticket_id"  uuid                        NOT NULL,
  "agent_id"   uuid,
  "comment"    text                        NOT NULL,
  "created_at" timestamp without time zone NOT NULL DEFAULT now(),
  CONSTRAINT "ticket_comments_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."ticket_comments"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."tickets" (
  "id"             uuid                        NOT NULL DEFAULT gen_random_uuid(),
  "customer_name"  text                        NOT NULL,
  "customer_email" text                        NOT NULL,
  "subject"        text                        NOT NULL,
  "description"    text                        NOT NULL,
  "category"       text                        NOT NULL,
  "priority"       text                        NOT NULL,
  "status"         text                        NOT NULL,
  "assigned_to"    uuid,
  "created_at"     timestamp without time zone NOT NULL DEFAULT now(),
  CONSTRAINT "tickets_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."tickets"
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."ticket_comments"
  ADD CONSTRAINT "ticket_comments_agent_id_fkey" FOREIGN KEY (agent_id) REFERENCES public.agents(id);

ALTER TABLE "public"."tickets"
  ADD CONSTRAINT "tickets_assigned_to_fkey" FOREIGN KEY (assigned_to) REFERENCES public.agents(id);

ALTER TABLE "public"."ai_logs"
  ADD CONSTRAINT "ai_logs_ticket_id_fkey" FOREIGN KEY (ticket_id) REFERENCES public.tickets(id);

ALTER TABLE "public"."ticket_comments"
  ADD CONSTRAINT "ticket_comments_ticket_id_fkey" FOREIGN KEY (ticket_id) REFERENCES public.tickets(id);

CREATE POLICY "Allow anyone to submit tickets" ON "public"."tickets"
  FOR INSERT
  TO "anon"
  WITH CHECK (true);

CREATE POLICY "Allow public read access for demo" ON "public"."tickets"
  FOR SELECT
  TO "anon"
  USING (true);

CREATE POLICY "allow public read access for demo" ON "public"."tickets"
  FOR SELECT
  TO "anon"
  USING (true);

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."agents" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."agents" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."agents" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."agents" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ai_logs" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."ai_logs" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ai_logs" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ai_logs" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ticket_comments" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."ticket_comments" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ticket_comments" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ticket_comments" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."tickets" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."tickets" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."tickets" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."tickets" TO "service_role";

