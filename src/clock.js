// All the sums behind Chai Clock. No page code here, so it can be tested on its own.
(() => {
  const JOBS = {
    1: { list: 'manager', one: 'A manager', eg: 'Shop managers, directors, senior officials' },
    2: { list: 'nurse, teacher or other professional', one: 'A nurse, teacher or other professional', eg: 'Nurses, teachers, doctors, engineers, accountants' },
    3: { list: 'technician', one: 'A technician', eg: 'Lab technicians, assistant nurses, site supervisors' },
    4: { list: 'office clerk', one: 'An office clerk', eg: 'Clerks, receptionists, data entry workers' },
    5: { list: 'shop, kitchen or care worker', one: 'A shop, kitchen or care worker', eg: 'Shop assistants, cooks, waiters, carers, guards' },
    6: { list: 'skilled farm worker', one: 'A skilled farm worker', eg: 'Crop and animal farmers, gardeners, fishers' },
    7: { list: 'builder or craft worker', one: 'A builder or craft worker', eg: 'Builders, electricians, tailors, bakers, mechanics' },
    8: { list: 'driver or machine operator', one: 'A driver or machine operator', eg: 'Drivers, factory machine operators, assemblers' },
    9: { list: 'cleaner or labourer', one: 'A cleaner or labourer', eg: 'Cleaners, helpers, building and farm labourers' },
  };
  const ITEMS = {
    tea: { list: 'a cup of tea', plural: 'cups of tea' },
    bigmac: { list: 'a Big Mac', plural: 'Big Macs' },
    food: { list: 'a day of healthy food', plural: 'days of healthy food' },
    iphone: { list: 'an iPhone 17', plural: 'iPhones' },
    own: { list: 'something else', plural: 'of them' },
  };
  const WORKDAY = 8 * 60;

  // Minutes of work = price / pay per hour x 60
  function minutes(price, hourlyPay) {
    return price > 0 && hourlyPay > 0 ? (price / hourlyPay) * 60 : null;
  }
  function minutesFor(country, job, item, ownPrice) {
    if (!country) return null;
    const price = item === 'own' ? ownPrice : country.items[item]?.price;
    return minutes(price, country.pay[job]);
  }
  // Rounded on purpose: the data is not exact to the second.
  function duration(min) {
    if (min == null || !isFinite(min)) return '';
    if (min < 1) return `${Math.max(1, Math.round(min * 60))} sec`;
    if (min < 9.95) return `${+min.toFixed(1)} min`;
    const m = Math.round(min);
    if (m < 60) return `${m} min`;
    if (m < 2 * WORKDAY) return m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`;
    const d = min / WORKDAY;
    return `${d < 9.95 ? +d.toFixed(1) : Math.round(d).toLocaleString('en')} working days`;
  }
  function ranking(countries, job, item) {
    return Object.entries(countries)
      .map(([id, c]) => ({ id, name: c.name, year: c.year, min: minutesFor(c, job, item) }))
      .filter(r => r.min != null)
      .sort((a, b) => a.min - b.min);
  }
  const available = (countries, job, item) => Object.keys(countries)
    .filter(id => countries[id].pay[job] && (item === 'own' || countries[id].items[item]));
  function compare(minA, minB) {
    if (minA == null || minB == null) return null;
    const slow = Math.max(minA, minB), fast = Math.min(minA, minB);
    return { slow, fast, ratio: slow / fast, faster: minA === minB ? null : minA < minB ? 'a' : 'b' };
  }
  const times = r => r < 1.05 ? 'about the same' : r < 9.95 ? `${+r.toFixed(1)} times` : `${Math.round(r)} times`;

  globalThis.ChaiClock = { JOBS, ITEMS, WORKDAY, minutes, minutesFor, duration, ranking, available, compare, times };
})();
