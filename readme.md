# NitStock

NitStock is a small stock-market learning app built with MySQL, Express, and React. It shows companies and stocks, lets a student add customers and record trades, calculates portfolios from trade history, and displays reports.

## Database setup

1. Install MySQL Server **8.0.16 or later** and start it.
2. Open `create.sql` in MySQL Workbench or run `mysql -u root -p < create.sql`.
3. The script drops and recreates the `STOCK_MARKET` database before creating and seeding its eight tables. **Running it again deletes the current project database and its data.** Use it only when that reset is intended.
4. Run `mysql -u root -p STOCK_MARKET < queries.sql` to see the eight example queries.

## Run the API

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Set `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `DB_PORT` in `server/.env` for your MySQL server. Then run:

```powershell
npm run dev
```

The API defaults to `http://localhost:5000`.

## Run the client

In a second terminal:

```powershell
cd client
npm install
npm run dev
```

Open the local address Vite prints (usually `http://localhost:5173`). The client uses `http://localhost:5000/api`; set `VITE_API_URL` in `client/.env` to change it.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/stocks?search=TCS&sector=IT` | List stocks; optional company and sector filters. |
| GET | `/api/customers` | List customers. |
| POST | `/api/customers` | Add `{ "name", "dob", "phone" }`. |
| GET | `/api/portfolio/:customerId` | Return holdings, net invested, current value, and profit/loss. |
| POST | `/api/portfolio` | Record `{ "customerId", "ticker", "quantity" }` as a buy. |
| POST | `/api/portfolio/:customerId/:ticker/sell` | Record `{ "quantity" }` as a sell after checking holdings. |
| GET | `/api/reports/top-stocks` | Rank stocks by current holder count. |
| GET | `/api/reports/sector-summary` | Count companies and stocks in each sector. |

## Database diagram

```mermaid
erDiagram
    SECTOR ||--o{ COMPANY : groups
    COMPANY ||--o{ STOCK : issues
    COMPANY ||--o| COMPANY_FUNDAMENTALS : has
    STOCK ||--o| TECHNICALS : describes
    CUSTOMER ||--o{ TRADE : makes
    STOCK ||--o{ TRADE : appears_in
    CUSTOMER ||--o{ HOLDINGS : has_calculated
    STOCK ||--o{ HOLDINGS : appears_in_calculated
    SECTOR {
      string Sector_Name PK
    }
    COMPANY {
      int Company_ID PK
      string Company_Name UK
      string Headquarters
      string CEO
      string Sector_Name FK
    }
    STOCK {
      string Ticker_Code PK
      int Company_ID FK
      string Stock_Type
      decimal Current_Price
    }
    CUSTOMER {
      int Customer_ID PK
      string Name
      date DOB
      string Phone_Number UK
    }
    TRADE {
      int Trade_ID PK
      int Customer_ID FK
      string Ticker_Code FK
      string Trade_Type
      int Quantity
      decimal Price
      date Trade_Date
    }
    HOLDINGS {
      int Customer_ID FK
      string Ticker_Code FK
      int Quantity
    }
    DBA {
      int Login_ID PK
      string Name
      date DOB
      string Phone_Number
    }
    TECHNICALS {
      string Ticker_Code PK/FK
      decimal Low_All_Time
      decimal High_All_Time
      decimal Open_Day
      decimal Close_Day
      decimal IPO_Price
    }
    COMPANY_FUNDAMENTALS {
      int Company_ID PK/FK
      bigint Income
      bigint Revenue
      bigint EBITDA
      bigint Debt
      bigint Dividend
    }
```

`HOLDINGS` is a view, not a stored table. The `DBA` table preserves the old sample contact records; it is separate from the app because there is no login feature. See [EXPLANATION.md](EXPLANATION.md) for a beginner-friendly walkthrough of the schema, queries, API flow, and interview questions.
