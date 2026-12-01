-- TABLE interviews
CREATE TABLE interviews (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 application_id UUID NOT NULL,
 interview_type VARCHAR(20) NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'scheduled',
 scheduled_start TIMESTAMPTZ NOT NULL,
 scheduled_end TIMESTAMPTZ NOT NULL,
 timezone VARCHAR(80) NOT NULL,
 location_details TEXT,
 meeting_url TEXT,
 description TEXT,
 created_by_membership_id UUID NOT NULL,
 rescheduled_from_interview_id UUID,
 completed_at TIMESTAMPTZ,
 cancelled_at TIMESTAMPTZ,
 cancellation_reason TEXT,
 version INTEGER NOT NULL DEFAULT 1,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_interviews_application FOREIGN KEY(organization_id,application_id) REFERENCES applications(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_interviews_creator FOREIGN KEY(organization_id,created_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_interviews_rescheduled_from FOREIGN KEY(organization_id,rescheduled_from_interview_id) REFERENCES interviews(organization_id,id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_interviews_org_id UNIQUE(organization_id,id),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_interviews_type CHECK(interview_type IN ('onsite','online','phone')),
 CONSTRAINT ck_interviews_status CHECK(status IN ('scheduled','completed','cancelled')),
 CONSTRAINT ck_interviews_time CHECK(scheduled_end>scheduled_start),
 CONSTRAINT ck_interviews_online_url CHECK(interview_type<>'online' OR (meeting_url IS NOT NULL AND btrim(meeting_url)<>'')),
 CONSTRAINT ck_interviews_not_self CHECK(rescheduled_from_interview_id IS NULL OR rescheduled_from_interview_id<>id),
 CONSTRAINT ck_interviews_version CHECK(version>0),
 CONSTRAINT ck_interviews_lifecycle CHECK(
  (status='scheduled' AND completed_at IS NULL AND cancelled_at IS NULL) OR
  (status='completed' AND completed_at IS NOT NULL AND cancelled_at IS NULL) OR
  (status='cancelled' AND cancelled_at IS NOT NULL AND completed_at IS NULL)
 )
);
CREATE INDEX idx_interviews_application_start ON interviews(organization_id,application_id,scheduled_start);
CREATE INDEX idx_interviews_status_start ON interviews(organization_id,status,scheduled_start);
COMMENT ON TABLE interviews IS 'Interview event. Reschedule updates same row; replacement after cancellation creates a new row.';

-- TABLE interview_participants
CREATE TABLE interview_participants (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 interview_id UUID NOT NULL,
 membership_id UUID NOT NULL,
 participant_role VARCHAR(20) NOT NULL,
 assigned_by_membership_id UUID NOT NULL,
 assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 revoked_at TIMESTAMPTZ,
-- FOREIGN KEYS
 CONSTRAINT fk_interview_participants_interview FOREIGN KEY(organization_id,interview_id) REFERENCES interviews(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_interview_participants_member FOREIGN KEY(organization_id,membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_interview_participants_assigner FOREIGN KEY(organization_id,assigned_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_interview_participants_org_id UNIQUE(organization_id,id),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_interview_participants_role CHECK(participant_role IN ('interviewer','observer','coordinator')),
 CONSTRAINT ck_interview_participants_revoked CHECK(revoked_at IS NULL OR revoked_at>=assigned_at)
);
CREATE UNIQUE INDEX uq_interview_participants_active_member ON interview_participants(organization_id,interview_id,membership_id) WHERE revoked_at IS NULL;
CREATE UNIQUE INDEX uq_interview_one_active_coordinator ON interview_participants(organization_id,interview_id) WHERE participant_role='coordinator' AND revoked_at IS NULL;
CREATE INDEX idx_interview_participants_member_active ON interview_participants(organization_id,membership_id,interview_id) WHERE revoked_at IS NULL;
COMMENT ON TABLE interview_participants IS 'Typed participant assignment; at most one active Coordinator per Interview.';

-- TABLE interview_feedback
CREATE TABLE interview_feedback (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 interview_participant_id UUID NOT NULL,
 recommendation VARCHAR(20),
 strengths TEXT,
 concerns TEXT,
 notes TEXT,
 status VARCHAR(20) NOT NULL DEFAULT 'draft',
 submitted_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_interview_feedback_participant FOREIGN KEY(organization_id,interview_participant_id) REFERENCES interview_participants(organization_id,id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_interview_feedback_participant UNIQUE(interview_participant_id),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_interview_feedback_recommendation CHECK(recommendation IS NULL OR recommendation IN ('strong_yes','yes','no','strong_no')),
 CONSTRAINT ck_interview_feedback_status CHECK(status IN ('draft','submitted')),
 CONSTRAINT ck_interview_feedback_submission CHECK((status='draft' AND submitted_at IS NULL) OR (status='submitted' AND submitted_at IS NOT NULL))
);
CREATE INDEX idx_interview_feedback_org_status ON interview_feedback(organization_id,status,created_at DESC);
COMMENT ON TABLE interview_feedback IS 'One Feedback per participant; submitted Feedback is immutable.';

-- Submitted feedback immutability. Draft rows remain editable; submitted rows cannot be updated or deleted.
CREATE OR REPLACE FUNCTION prevent_submitted_feedback_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.status='submitted' THEN
  RAISE EXCEPTION 'Submitted interview feedback is immutable' USING ERRCODE='55000';
 END IF;
 IF TG_OP='DELETE' THEN
  RAISE EXCEPTION 'Interview feedback cannot be deleted' USING ERRCODE='55000';
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER trg_interview_feedback_immutable
BEFORE UPDATE OR DELETE ON interview_feedback
FOR EACH ROW EXECUTE FUNCTION prevent_submitted_feedback_mutation();
