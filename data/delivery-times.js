'use strict';

// data/delivery-times.js — what each store says about how long a disc takes
// to reach you. The third of the three answers a visitor comes for (which
// disc, where cheapest, WHEN can I have it — see "The compass" in CLAUDE.md).
//
// Same doctrine as data/shipping-rates.js: only what the store itself
// publishes, quoted, with the page it came from and the date it was read.
// Nothing estimated by us, nothing averaged across stores. A store that
// gives no number has no entry, and the site says nothing rather than guess.
//
// Read 2026-11-28 from a GitHub runner by scripts/probes/probe-delivery.js
// (the stores are not reachable from the dev sandbox); every row below was
// checked by hand against the probe's quote.
//
// Fields:
//   days     [min, max] working days from order to the parcel being with you,
//            as the store states or as the sum of its own dispatch + transit
//            figures. null when the store states only one of the two.
//   cutoff   'HH:MM' — order before this on a weekday and it leaves that day.
//   ships    what the store says about dispatch, in its own words, shortened.
//   source   the page the figures come from.
//   quote    the store's wording, so a later reader can re-check the sum.

const DELIVERY_TIMES = {
  arcticdisc: {
    days: [1, 6],
    cutoff: '14:00',
    ships: 'pakkes samme eller neste virkedag',
    source: 'https://arcticdisc.no/policies/shipping-policy',
    quote: '"1–6 virkedager samlet, fra bestilling til pakken er hos deg." Bestillingsfrist kl. 14:00 mandag til fredag.',
    verifiedAt: '2026-11-28',
  },
  kvamdgs: {
    days: [1, 5],
    cutoff: null,
    ships: 'sendes samme eller neste virkedag',
    source: 'https://kvamdgs.no/policies/shipping-policy',
    quote: '"Bestillingar sendast normalt same eller neste kvardag." "Leveringstid er normalt 1–4 kvardagar etter avsending" (Vestlandet 1–2, resten av Noreg 2–4).',
    verifiedAt: '2026-11-28',
  },
  discexpress: {
    days: [1, 5],
    cutoff: '14:00',
    ships: 'før kl. 14 på hverdager sendes samme dag',
    source: 'https://www.discexpress.se/pages/frakt',
    quote: '"14:00 på vardagar skickas samma dag, så långt det är möjligt." "Leveranstiden är normalt 1–5 arbetsdagar inom Sverige, Norge, Danmark och Finland."',
    verifiedAt: '2026-11-28',
  },
  golfdiscer: {
    days: [4, 6],
    cutoff: null,
    ships: 'sendes innen 1–2 virkedager',
    source: 'https://golfdiscer.no/pages/frakt',
    quote: '"Normalt blir varene dine sendt fra lageret vårt innen 1-2 virkedager. Deretter tar det normalt sett 3-4 virkedager." Nord-Norge kan ta lenger.',
    verifiedAt: '2026-11-28',
  },
  hyzershop: {
    days: [3, 7],
    cutoff: null,
    ships: 'behandles innen 1–2 virkedager',
    source: 'https://hyzershop.no/policies/shipping-policy',
    quote: '"Ordrer behandles normalt innen 1–2 virkedager." "Leveringstid er normalt 2–5 virkedager etter at bestillingen er bekreftet og sendt."',
    verifiedAt: '2026-11-28',
  },
  discgolfdynasty: {
    days: [3, 7],
    cutoff: null,
    ships: null,
    source: 'https://www.discgolfdynasty.no/policies/terms-of-service',
    quote: '"Estimert leveringstid er 3–7 virkedager, avhengig av fraktmetode."',
    verifiedAt: '2026-11-28',
  },
  discshopen: {
    days: null,
    cutoff: null,
    ships: 'sendes samme dag',
    source: 'https://discshopen.no/frakt-og-levering/',
    quote: '"Vi sender alle pakker samme dag som bestillingene kommer inn." No transit time stated.',
    verifiedAt: '2026-11-28',
  },
  rocketdiscs: {
    days: null,
    cutoff: null,
    ships: 'sendes innen 2 virkedager',
    source: 'https://rocketdiscs.com/faq',
    quote: '"Standard orders shipped form the Rocket Discs warehouse are shipped within two business days." Transit to Norway not stated.',
    verifiedAt: '2026-11-28',
  },
};

// Read 2026-11-28 and deliberately left out:
//   nydisk — contradicts itself: the front page says "Bestill før kl. 12:00 på
//     hverdager – sendes samme dag", the shipping policy says "Vi sender varer
//     Mandag, Onsdag og Torsdag" (transit "1-5 virkedager"). Needs the store's
//     answer before either is shown.
//   wearediscgolf, aceshop (WAF challenge page), frisbeebutikken, starframe,
//   krokhol, frisbeesor ("veiledende", no figure), discsor, ugglans ("specified
//   when ordering") — no figure published that the probe could read.
//   discsport, discace — blocked from runners; their prices are hidden anyway.

module.exports = { DELIVERY_TIMES };
