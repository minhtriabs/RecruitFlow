-- Reference seed for each new Organization.
-- Execute in the same transaction as Organization + initial Owner Membership creation.
-- Before execution in psql, set: \\set organization_id '00000000-0000-0000-0000-000000000000'
INSERT INTO pipeline_stages(organization_id,stage_key,name,position,stage_type,is_default,is_active)
VALUES
(:'organization_id'::uuid,'new','New',10,'active',TRUE,TRUE),
(:'organization_id'::uuid,'screening','Screening',20,'active',FALSE,TRUE),
(:'organization_id'::uuid,'interview','Interview',30,'active',FALSE,TRUE),
(:'organization_id'::uuid,'offer','Offer',40,'active',FALSE,TRUE),
(:'organization_id'::uuid,'hired','Hired',50,'hired',FALSE,TRUE),
(:'organization_id'::uuid,'rejected','Rejected',60,'rejected',FALSE,TRUE),
(:'organization_id'::uuid,'withdrawn','Withdrawn',70,'withdrawn',FALSE,TRUE);
