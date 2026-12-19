// Broad, deliberately simple availability for presentation-only regression tests.
// Real policies, shared resources and prices are tested in tests/any-stay.
export function anyStayResponseFixture(input: { from: string; to: string; arrival?: string; departure?: string }) {
  const arrival = input.arrival || '';
  const departure = input.departure || '';
  const dates: string[] = [];
  for (const day = new Date(`${input.from}T00:00:00Z`); day.toISOString().slice(0, 10) < input.to; day.setUTCDate(day.getUTCDate() + 1)) dates.push(day.toISOString().slice(0, 10));
  const nights = arrival && departure ? Math.round((Date.parse(departure) - Date.parse(arrival)) / 86400000) : 0;
  const stays = [
    ['main-house', 'Olrig Bank', 'olrig-bank', 2], ['whole-property', 'Olrig Bank Max', 'event', 2], ['cottage', 'Cottage at Olrig Bank', 'cottage', 3],
  ].map(([propertyId, name, listingSlug, minimum]) => ({
    propertyId: String(propertyId), name: String(name), listingSlug: String(listingSlug),
    status: !departure ? 'available' : nights >= Number(minimum) ? 'matching' : 'unavailable', reason: '',
    minimumNightsByArrival: Object.fromEntries([...new Set([...dates, ...(arrival ? [arrival] : [])])].map(date => [date, Number(minimum)])),
    arrivalDates: dates,
    departureDates: dates.filter(date => arrival && (Date.parse(date) - Date.parse(arrival)) / 86400000 >= Number(minimum)),
    ...(nights >= Number(minimum) ? { quote: { pricingAvailable: true, bookingOutcome: 'payment', eligible: true, guestTotalPence: 173000, currency: 'GBP', nights } } : {}),
  }));
  return { from: input.from, to: input.to, arrival, departure, stays, arrivalDates: dates,
    departureDates: [...new Set(stays.flatMap(stay => stay.departureDates))],
    tooShortDepartureDates: dates.filter(date => arrival && date > arrival && (Date.parse(date) - Date.parse(arrival)) / 86400000 < 2),
  };
}
