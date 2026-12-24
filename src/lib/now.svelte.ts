import { today } from "./dates.ts";

const MINUTE_MS = 60_000;

// The current day for the lists and the open entry, because the app can stay open past midnight.
export const now = $state({ day: today() });

// One timer until midnight would be late on a computer that sleeps.
setInterval(() => (now.day = today()), MINUTE_MS);
