-- Midnight means the start of the following day in the property's UK time zone.
CREATE OR REPLACE FUNCTION booking_initial_payment_deadline(requested_at TIMESTAMPTZ)
RETURNS TIMESTAMPTZ LANGUAGE SQL STABLE STRICT AS $$
  SELECT (date_trunc('day', requested_at AT TIME ZONE 'Europe/London') + INTERVAL '1 day') AT TIME ZONE 'Europe/London'
$$;
ALTER TABLE provisional_bookings ADD COLUMN initial_payment_confirmation_due_at TIMESTAMPTZ;
CREATE INDEX provisional_booking_confirmation_due_idx
  ON provisional_bookings(initial_payment_confirmation_due_at)
  WHERE status IN ('offered', 'offer_accepted', 'payment_pending');
-- Existing unpaid offers get the remainder of the migration day, rather than
-- being cancelled retrospectively. Reported/confirmed bookings are unaffected.
UPDATE provisional_bookings SET initial_payment_confirmation_due_at = booking_initial_payment_deadline(clock_timestamp())
WHERE status IN ('offered', 'offer_accepted', 'payment_pending');
COMMENT ON COLUMN provisional_bookings.initial_payment_confirmation_due_at IS
  'Exclusive UK midnight deadline for receipt of the first payment confirmation. Fixed on offer publication; never extended by page views.';
