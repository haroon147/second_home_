/**
 * An untouched copy of the website's built-in content, taken when the site starts.
 * lib/live.jsx later swaps the lists in src/data for what is stored in Firestore, so the admin panel's
 * "Fill in missing website content" uses this copy instead. Imported by live.jsx so it is taken first.
 */
import { services } from './services';
import { articles, faqs } from './resources';
import { packages, sessionFees } from './fees';
import { clinic } from './clinic';

const copy = (v) => JSON.parse(JSON.stringify(v));

export const builtin = {
  services: copy(services),
  articles: copy(articles),
  faqs: copy(faqs),
  packages: copy(packages),
  sessionFees: copy(sessionFees),
  clinic: copy(clinic),
};
