import type { APIRoute } from 'astro';
import { standardStays } from '../../lib/stay-presentation';
import { formatBaseNightlyPrice, getPublishedBaseNightlyPrices } from '../../lib/pricing/public-base-prices';

export const prerender = false;
export const GET: APIRoute = async () => {
  const prices = await getPublishedBaseNightlyPrices(standardStays.map(stay => stay.id)).catch(() => ({}));
  return new Response(JSON.stringify(Object.fromEntries(standardStays.map(stay => [stay.id, formatBaseNightlyPrice(prices[stay.id as keyof typeof prices])]))), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};
