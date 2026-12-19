import type { APIRoute } from 'astro';
import { isSameOrigin } from '../../lib/admin/auth';
import { sessionAccount } from '../../lib/booker/accounts';
import { getEditableRequestJourney } from '../../lib/booking/request-journey';
import { isIsoDate, nightsBetween } from '../../lib/booking/dates';
import { validatePartyComposition } from '../../lib/booking/party-composition';
import { getStayOptions } from '../../lib/booking/stay-options';

export const prerender = false;
export const POST: APIRoute = async ({ request, cookies }) => {
  if (!isSameOrigin(request)) return Response.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  if (!request.headers.get('content-type')?.includes('application/json')) return Response.json({ error: 'JSON request required.' }, { status: 415 });
  try {
    const raw = await request.json();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return Response.json({ error: 'Please provide dates and party numbers.' }, { status: 400 });
    const { from, to } = raw;
    const arrival = String(raw.arrival || '');
    const departure = String(raw.departure || '');
    const bookingDate = new Date().toISOString().slice(0, 10);
    const party = validatePartyComposition({ adults: Number(raw.adults), children: Number(raw.children), infants: Number(raw.infants) });
    const pets = Number(raw.pets);
    if (![party.adults, party.children, party.infants, pets].every(count => Number.isSafeInteger(count) && count >= 0 && count <= 99)
      || !isIsoDate(from) || !isIsoDate(to) || nightsBetween(from, to) < 1 || nightsBetween(from, to) > 62
      || nightsBetween(bookingDate, from) < -31 || nightsBetween(bookingDate, to) > 792
      || (arrival && (!isIsoDate(arrival) || arrival < bookingDate || nightsBetween(bookingDate, arrival) > 730))
      || (departure && (!arrival || !isIsoDate(departure) || nightsBetween(arrival, departure) < 1 || nightsBetween(arrival, departure) > 365))) {
      return Response.json({ error: 'Please check the dates and party numbers.' }, { status: 400 });
    }
    const journey = raw.bookingReference ? await getEditableRequestJourney(String(raw.bookingReference), await sessionAccount(cookies)) : null;
    if (raw.bookingReference && !journey) return Response.json({ error: 'This booking can no longer be edited here. Return to your booking.' }, { status: 409 });
    return Response.json(await getStayOptions({ ...party, pets, from, to, arrival, departure, bookingDate }, journey?.id), {
      headers: { 'cache-control': 'private, no-store' },
    });
  } catch (error) {
    if (error instanceof SyntaxError || (error instanceof Error && error.message.includes('Party composition'))) {
      return Response.json({ error: 'Please enter at least one adult and non-negative whole-number party counts.' }, { status: 400 });
    }
    console.error(error);
    return Response.json({ error: 'Stay options could not be checked. Please retry.' }, { status: 503 });
  }
};
