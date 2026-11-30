# NitStock, explained simply

## 1. What the project does (five lines)

1. NitStock displays ten sample stocks from five sectors.
2. It lets a user add customers without creating login accounts.
3. A buy or sell is saved as a dated row in the trade history.
4. It calculates current holdings and portfolio totals from that history.
5. It provides reports about stock holders and sector sizes.

## 2. Tables and columns

`PK` means primary key: the value that uniquely identifies a row. `FK` means foreign key: a value that must refer to a row in another table. `UNIQUE` means the value cannot be repeated.

| Table | Columns and purpose |
| --- | --- |
| `SECTOR` | `Sector_Name` (PK): names a market sector such as IT or Banking. It avoids repeating sector definitions on every company. |
| `COMPANY` | `Company_ID` (PK): company identifier. `Company_Name` (UNIQUE): human-readable name with no duplicates. `Headquarters`, `CEO`: company details. `Sector_Name` (FK): the company's sector, which must exist in `SECTOR`. |
| `STOCK` | `Ticker_Code` (PK): symbol such as `TCS1`. `Company_ID` (FK): issuing company. `Stock_Type`: `COMMON` or `PREFERRED`. `Current_Price`: positive latest displayed price, initialized from the old closing price data. |
| `CUSTOMER` | `Customer_ID` (PK, auto-increment): database-generated customer number. `Name`, `DOB`, `Phone_Number`: customer details; phone is unique. No password is stored because there is no login. |
| `TRADE` | `Trade_ID` (PK, auto-increment): unique trade number. `Customer_ID` and `Ticker_Code` (FKs): who traded what. `Trade_Type`: `BUY` or `SELL`. `Quantity` and `Price`: positive shares and the price paid/received per share. `Trade_Date`: date of the trade. Every buy and sell is retained. |
| `DBA` | `Login_ID` (PK), `Name`, `DOB`, `Phone_Number`: retained sample administrator contact data. It has no app relationship or login role. Password data was removed. |
| `TECHNICALS` | `Ticker_Code` (PK and FK to `STOCK`), `Low_All_Time`, `High_All_Time`, `Open_Day`, `Close_Day`, `IPO_Price`: sample price measurements for a stock. |
| `COMPANY_FUNDAMENTALS` | `Company_ID` (PK and FK to `COMPANY`), `Income`, `Revenue`, `EBITDA`, `Debt`, `Dividend`: sample financial measures for one company. |
| `HOLDINGS` view | `Customer_ID`, `Ticker_Code`, `Quantity`: calculated net shares per customer and stock. Its pair of IDs identifies a result row; quantity is bought shares minus sold shares. Rows at zero are hidden. A view stores a query, not another copy of the quantities. |

`CHECK` constraints reject non-positive stock prices, trade prices, or trade quantities, and reject stock/trade types outside their allowed values. Foreign keys prevent trades for missing customers or stocks.

## 3. Relationships, with sample data

- One sector can group many companies; each company points to one sector. For example, `TCS` (`Company_ID` 5001) belongs to the `IT` sector.
- One company can issue multiple stock symbols; each stock refers to one company. `TCS1` and `TCS2` both point to TCS (5001).
- A company may have one fundamentals row. TCS (5001) is matched to its income and revenue figures by `Company_ID`.
- A stock may have one technicals row. `TCS1` connects to its `TECHNICALS` row through `Ticker_Code`; its closing price is 700.
- A customer can make many trades, and a stock can appear in trades by many customers. Customer 6001 buys and sells `TCS1`; each row points to customer 6001 and stock `TCS1`.
- Holdings is derived from those customer and stock trade relationships. Customer 6001 bought 100 `TCS1` shares and sold 20, so `HOLDINGS` shows 80.
- `DBA` has no relationship to the app's trading data. The original schema did not connect administrators to companies, customers, or trades.

## 4. Normalization through 3NF, and the holdings view

Normalization organizes data to reduce repeated facts and update mistakes.

1. **First normal form (1NF):** each column holds one value, and each table has a key. A trade is one row, not a list of shares in a cell.
2. **Second normal form (2NF):** non-key columns describe the whole key. Most tables have a single-column key. Holdings has a composite identity (customer plus ticker), and its quantity describes that pair.
3. **Third normal form (3NF):** non-key columns depend on the key, the whole key, and no other non-key column. A company's sector label is stored in `SECTOR` and linked by a key; company details live in `COMPANY`; trades keep the price for that particular transaction instead of duplicating company details.

Holdings is a view because it can be calculated from the trade ledger. Storing a separate quantity would create two sources of truth: the trade rows and the saved balance could disagree. The view sums buys and subtracts sells, then filters out zero or negative results. Portfolio `Net_Invested` uses all trades, including a fully sold stock: buy value minus sell value. `Current_Value` only values positive held quantities at `STOCK.Current_Price`. `Profit_Loss` is current value minus net invested.

## 5. The eight queries

The actual SQL is in `queries.sql`. The output examples below come from the included seed rows; ordering can depend on MySQL unless that query specifies an order.

### Query 1 — cheap common stocks

Purpose: find common stocks under 1,000. `SELECT` chooses ticker and price; `FROM` chooses `STOCK`; `WHERE` keeps rows matching both the type and price conditions.

Sample: `TCS1 | 700.00`.

### Query 2 — stocks with company and sector

Purpose: show names connected to each ticker. `FROM STOCK s` gives the starting rows. `JOIN COMPANY c` matches company IDs. `SELECT` chooses the three displayed fields. `ORDER BY` sorts by company and ticker.

Sample: `TCS1 | TCS | IT`; `TCS2 | TCS | IT`.

### Query 3 — stock count by sector

Purpose: count stocks in each sector. `JOIN` connects each stock to its company to get the sector. `COUNT(*)` counts matching stocks. `GROUP BY` makes one result per sector.

Sample: `IT | 2`; `Banking | 2`; each of the five sectors has 2 stocks.

### Query 4 — customers with at least 100 bought shares

Purpose: demonstrate filtering grouped results. `WHERE Trade_Type='BUY'` discards sells before calculation. `SUM(Quantity)` adds bought shares. `GROUP BY Customer_ID` calculates one total per customer. `HAVING` keeps groups whose total is at least 100.

Sample: customer IDs 6001–6007 all qualify; their bought totals are `140, 100, 250, 150, 120, 160, 109` respectively.

### Query 5 — prices above average

Purpose: use a subquery to compare each stock with the market sample average. The inner `SELECT AVG(...)` calculates 3,000. The outer `WHERE` keeps prices above it.

Sample tickers: `SUNPHARMA1`, `HDFCBANK1`, `SUNPHARMA2`, `HDFCBANK2`.

### Query 6 — current holdings view

Purpose: read calculated balances. `FROM HOLDINGS` uses the view, which already groups trades and hides sold-out stocks. `SELECT` shows customer, ticker, and positive quantity. `ORDER BY` sorts the list.

Sample: `6001 | TCS1 | 80`; customer 6002's fully sold `MARUTI1` does not appear.

### Query 7 — net invested by customer

Purpose: count all buy and sell amounts, even when the customer no longer holds that ticker. `JOIN` associates each trade with a customer. `CASE` makes buys positive and sells negative. `SUM` adds the signed amounts. `GROUP BY` gives one total per customer.

Sample: `6001 | Sneha Gupta | 65000.00`; `6002 | Rakesh Patel | 36900.00`.

### Query 8 — portfolio value and profit/loss

Purpose: calculate a full total for every customer. The first derived table sums signed trade amounts for net invested. The second uses `HOLDINGS` joined to `STOCK` to sum quantity times current price. `LEFT JOIN` keeps a customer even when a total is absent. `COALESCE` turns a missing total into zero. The final expression subtracts net invested from current value.

Sample: `6001 | Sneha Gupta | 65000.00 | 96000.00 | 31000.00` (customer, net invested, current value, profit/loss). Query columns are in that order after the ID and name.

## 6. How a buy and sell travel through the app

**Buy:** the Portfolio page sends customer ID, ticker, and quantity from React to `POST /api/portfolio`. Express checks that the ID and quantity look valid, opens a MySQL transaction, reads the stock's current price and checks the customer exists, then inserts one `BUY` row with today's date and that price. It commits the transaction. The page reloads the portfolio, which calculates holdings and totals from `TRADE`.

**Sell:** the page sends a quantity to `POST /api/portfolio/:customerId/:ticker/sell`. Express opens a transaction and runs `SELECT ... FOR UPDATE` on that customer's row. That row lock makes another sale for that same customer wait until this transaction finishes. It reads the current price, calculates net shares from trades, and rejects the sale if the requested amount is too large. Otherwise it inserts a `SELL` row and commits. On an error it rolls back. Two concurrent sales therefore cannot both use the same old balance and oversell it. The lock is held until commit or rollback.

## 7. What each file does

- `create.sql`: drops/recreates the database, creates the eight tables and view, then inserts sample rows.
- `queries.sql`: eight example SQL queries from basic filtering to portfolio calculations.
- `readme.md`: setup, routes, and the Mermaid ER diagram.
- `EXPLANATION.md`: this beginner walkthrough and interview preparation.
- `server/index.js`: starts Express, enables JSON and cross-origin requests, mounts route files, and handles unexpected errors.
- `server/db.js`: creates the MySQL connection pool from environment settings.
- `server/.env.example`: names the database and port settings to copy into `.env`.
- `server/routes/stocks.js`: lists/searches/filter stocks.
- `server/routes/customers.js`: lists and creates customers.
- `server/routes/portfolio.js`: calculates portfolio output and records buys/sells.
- `server/routes/reports.js`: runs the two reports.
- `server/package.json`: server start commands and existing dependencies.
- `client/index.html`: browser page where React is mounted.
- `client/src/main.jsx`: mounts React, routing, and CSS.
- `client/src/App.jsx`: navigation, four pages, forms, tables, and display formatting.
- `client/src/api.js`: shared Axios client for Express requests.
- `client/src/style.css`: page and table styles.
- `client/package.json`: client start/build commands and existing dependencies.
- `client/package-lock.json` and `server/package-lock.json`: exact installed package versions.

## 8. What the old design removed, and what that costs

The earlier design had 20 tables, including `BROKER`, `PORTFOLIO`, `LISTINGS`, `GOES`, `OWNS`, and `EXCHANGE`. The simplified design removes those and also removes the old separate common/preferred subtype tables, exchange listings, stock indices, sector-industry list, helplines, and login passwords. Trades now record a customer directly, and the portfolio is calculated instead of saved. Common/preferred is a checked `STOCK.Stock_Type` value. Existing sectors, companies, ticker codes, customers, closing prices, technical measurements, company fundamentals, and DBA contact samples remain.

This loses broker assignments, exchange order matching, exchange membership, index membership, multiple sector industries, company helpline numbers, subtype-specific stock fields, and precomputed portfolio snapshots. It also means the sample app does not track cash balances, fees, taxes, dividends as transactions, or historical market prices. The trade price is retained, but current portfolio values use one current price per stock.

## 9. Twenty likely interview questions

1. **What does NitStock do?** It lists sample stocks, records customer trades, calculates portfolios, and shows reports.
2. **What is a primary key?** A column (or columns) that uniquely identifies a row.
3. **What is a foreign key?** A column that points to a valid row in another table.
4. **Why is `Company_Name` unique?** To prevent two companies from having the same name.
5. **Why is `Customer_ID` auto-incremented?** MySQL assigns a new ID when a customer is added.
6. **Why store `Company_ID` on `STOCK`?** It links each ticker to its issuing company without repeating company details.
7. **Why use `TRADE`?** It is a permanent record of each buy and sell, including its price and date.
8. **How is a holding quantity calculated?** Sum buys and subtract sells for one customer and ticker.
9. **Why is `HOLDINGS` a view?** It avoids storing a duplicate balance that could disagree with the trade history.
10. **What does `CHECK` do?** It rejects invalid values such as a negative quantity or unknown trade type.
11. **What does a `JOIN` do?** It combines rows whose keys match, such as a ticker and its company.
12. **What is `GROUP BY` for?** It creates groups so functions like `SUM` or `COUNT` can summarize each group.
13. **How is net invested calculated?** Buy quantity times price, minus sell quantity times price, including fully sold stocks.
14. **How is profit/loss calculated?** Current value of held shares minus net invested.
15. **Why keep price on each trade?** The price at purchase or sale may differ from today's price.
16. **What is a transaction?** A group of database actions that commits together or rolls back together.
17. **Why lock the customer row on a sell?** Concurrent sales for that customer take turns checking the balance.
18. **What happens when a customer sells too many shares?** The API rejects the request and does not insert a sell trade.
19. **What is the purpose of Express here?** It provides API routes between the React interface and MySQL.
20. **What is a limitation of this app?** It is a learning demo; it does not implement login, fees, tax, or real-time market prices.

## 10. Honest resume bullets

- Built a React and Express stock-market demo backed by a normalized MySQL schema and sample data.
- Added trade-based portfolio calculations, SQL constraints, and a holdings view for customer positions.
- Implemented transactional buy/sell API routes with row locking to reject overselling, plus stock-holder and sector reports.
