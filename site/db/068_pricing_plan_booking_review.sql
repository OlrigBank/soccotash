ALTER TABLE pricing_plans ADD COLUMN requires_review BOOLEAN NOT NULL DEFAULT FALSE;
COMMENT ON COLUMN pricing_plans.requires_review IS 'Published plan explicitly requires review before payment. Draft changes take effect on publication.';
