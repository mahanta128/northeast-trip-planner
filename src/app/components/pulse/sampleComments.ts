import type { PulseComment } from "./types";

/**
 * ILLUSTRATIVE comments for the design-lab preview only.
 * Written for this mock-up: they are not real YouTube comments, carry no
 * links, and every card is marked "Illustrative". Dates and like counts are
 * placeholders to show the layout. Ordered so that index i covers state i % 8.
 */
const RAW: Omit<PulseComment, "source" | "illustrative">[] = [
  { id: "s01", state: "Arunachal Pradesh", place: "Tawang", text: "The drive over Sela Pass took longer than the map said, but I have never seen a sky that blue. Carry cash, the ATMs up there run out fast.", publishedAt: "2026-10-14", likeCount: 412 },
  { id: "s02", state: "Assam", place: "Kaziranga", text: "We did the early jeep safari and saw three rhinos before 7 am. Book the slot the day before, they fill up in peak season.", publishedAt: "2026-11-02", likeCount: 268 },
  { id: "s03", state: "Manipur", place: "Loktak Lake", text: "Floating phumdis at sunrise, fishermen gliding past. Nothing on my phone camera comes close to what it felt like.", publishedAt: "2026-09-21", likeCount: 97 },
  { id: "s04", state: "Meghalaya", place: "Cherrapunji", text: "It rained the whole day and it was still the best day of the trip. The root bridge walk is steep coming back, take it slow.", publishedAt: "2026-08-30", likeCount: 1540 },
  { id: "s05", state: "Mizoram", place: "Aizawl", text: "Quietest, cleanest city I have visited in India. People queue for everything, even the taxis. Loved it.", publishedAt: "2026-07-18", likeCount: 333 },
  { id: "s06", state: "Nagaland", place: "Kohima", text: "Went for Hornbill, stayed a week extra. The village homestays near Khonoma were the real highlight for us.", publishedAt: "2026-12-08", likeCount: 721 },
  { id: "s07", state: "Sikkim", place: "Gangtok", text: "Woke up at 4:30 for the Kanchenjunga view from the balcony. Clouds rolled in by 6, so go early.", publishedAt: "2026-11-25", likeCount: 589 },
  { id: "s08", state: "Tripura", place: "Melaghar", text: "Neermahal at dusk is unreal, a palace sitting in the middle of a lake. Hardly any crowds when we went.", publishedAt: "2026-10-03", likeCount: 146 },
  { id: "s09", state: "Arunachal Pradesh", place: "Ziro", text: "Ziro in September during the music festival: rice fields, pine hills and the friendliest Apatani hosts. Get your permit sorted first.", likeCount: 205 },
  { id: "s10", state: "Assam", place: "Majuli", text: "Took the ferry from Jorhat to Majuli. Slow, crowded, beautiful. Spend at least two nights, one is not enough.", publishedAt: "2026-06-11", likeCount: 88 },
  { id: "s11", state: "Manipur", place: "Imphal", text: "Ima Keithel, the market run entirely by women, was the most memorable part of Imphal. Try the black rice kheer.", publishedAt: "2026-05-27" },
  { id: "s12", state: "Meghalaya", place: "Dawki", text: "The Umngot river really is that clear in winter. In monsoon it turns green and fast, so plan around the season.", publishedAt: "2026-01-19", likeCount: 2310 },
  { id: "s13", state: "Mizoram", place: "Reiek", text: "A short drive from Aizawl and you are above the clouds. Perfect half-day trip if the weather plays along.", publishedAt: "2026-04-09", likeCount: 54 },
  { id: "s14", state: "Nagaland", place: "Dzükou Valley", text: "Trek is muddy for the first hour, then the valley opens up and it is just endless green hills. Bring layers, nights are cold.", publishedAt: "2026-09-05", likeCount: 960 },
  { id: "s15", state: "Sikkim", place: "Lachung", text: "Yumthang in April with the rhododendrons out. The road is rough but every turn is worth it.", publishedAt: "2026-04-22", likeCount: 377 },
  { id: "s16", state: "Tripura", place: "Unakoti", text: "Rock carvings hidden in the forest, bigger than I expected. Very few tourists, which made it feel like a discovery." },
];

export const SAMPLE_PULSE_COMMENTS: PulseComment[] = RAW.map((c) => ({ ...c, source: "youtube", illustrative: true }));
