# Chai Clock

**How long do you have to work to buy a cup of tea?** Pick a job and two countries, and watch two people work until each can afford the same thing.

### [Open Chai Clock](https://everydaybuilds.github.io/chai-clock/)

![Two workers earning a Big Mac, one in India and one in the United Kingdom](docs/race.gif)

A shop, kitchen or care worker in India works about 3 hours 41 minutes for a Big Mac. In the United Kingdom it takes about 21 minutes. (Average pay, 2025.)

## Try it

Go to [everydaybuilds.github.io/chai-clock](https://everydaybuilds.github.io/chai-clock/), or download `index.html` and open it in any browser. The whole thing is that one file: nothing to install, no account and no tracking.

## What you can compare

| Item | Countries | Price from |
|---|---|---|
| A cup of tea | 5 | One named source per country |
| A Big Mac | 53 | The Economist, Big Mac index |
| A day of healthy food | 104 | World Bank, lowest cost of a healthy diet |
| An iPhone 17 | 11 | Apple's own online stores, 26 December 2026 |
| Something else | 104 | You type the price |

## How it works

Minutes of work = price ÷ average hourly pay × 60. Pay comes from the International Labour Organization, for nine groups of jobs. Price and pay are never more than one year apart.

## Please read this before quoting a number

- **Jobs are groups.** Official figures don't split nurses from teachers, so they share a group with other professionals.
- **Employees only.** Self-employed people, such as many street sellers and farmers, aren't counted.
- **Averages hide a lot.** Pay is an average, usually before tax. A few high earners pull it up.
- **Years differ.** Some countries last reported pay in 2018. The page warns you when two countries are three or more years apart.
- **Tea prices are rough.** India's is a news report from Delhi, Türkiye's is the highest price allowed at basic tea houses in Bursa, and the UK's comes from 17 cafes.
- **Left out:** Madagascar, because its food price and pay are clearly in different units.

## Add your country's tea price

Only five countries have a tea price so far. The easy way: [fill in this short form](https://github.com/everydaybuilds/chai-clock/issues/new?template=tea-price.yml). You don't need to know any code.

To add it yourself, edit `data/prices.json` and include the price, the month, a short note and a link to a source anyone can open. Then run:

```
node scripts/build-data.mjs
node scripts/build-page.mjs
node --test
```

The first command also fetches the newest pay, burger and food figures. The second packs everything into `index.html`, so make changes in `src/`, not in `index.html`. You need [Node.js](https://nodejs.org) 22 or newer.

## Credits

Code: MIT licence. The data belongs to its publishers:

- Pay: [ILOSTAT, International Labour Organization](https://ilostat.ilo.org/), CC BY 4.0
- Big Mac: [The Economist, Big Mac index](https://github.com/TheEconomist/big-mac-data), CC BY 4.0
- Healthy food: [World Bank, Food Prices for Nutrition](https://databank.worldbank.org/source/food-prices-for-nutrition), CC BY 4.0

Work times are calculated by this project. It isn't connected with McDonald's, Apple or any of these organisations.
