# F1 Finance Garage

Vitalii Kondratiuk · GU username: vkondratiuk · BMIS 235 — HTML-4, Path 2

[Live website](https://f1-code-garage.pages.dev/)

- **Investment Lab** discounts a fictional team's cash flows and shows how the rate changes NPV.
- **Finance Academy** offers unlimited PV, FV and NPV practice with hints and worked answers.
- **Budget Control** compares team upgrades and finds the highest-NPV combination within a budget.

All amounts are fictional and shown in millions of dollars. The site also includes the Reaction Challenge and F1 reference pages.

From the repository root, run `python3 -m http.server 8000` and open [localhost:8000](http://localhost:8000/). Run the calculation tests with `node tests/finance.cjs`. The site uses plain HTML, CSS and JavaScript.

Formulas follow OpenStax *Principles of Finance*, [Time Value of Money](https://openstax.org/books/principles-finance/pages/7-3-methods-for-solving-time-value-of-money-problems) and [Net Present Value](https://openstax.org/books/principles-finance/pages/16-2-net-present-value-npv-method).
