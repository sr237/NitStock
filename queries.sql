USE STOCK_MARKET;

-- 1. WHERE: find common stocks priced below 1,000.
SELECT Ticker_Code, Current_Price FROM STOCK
WHERE Stock_Type = 'COMMON' AND Current_Price < 1000;

-- 2. JOIN: show each stock with its company and sector.
SELECT s.Ticker_Code, c.Company_Name, c.Sector_Name
FROM STOCK s JOIN COMPANY c ON c.Company_ID = s.Company_ID
ORDER BY c.Company_Name, s.Ticker_Code;

-- 3. GROUP BY: count stocks in each sector.
SELECT c.Sector_Name, COUNT(*) AS Stock_Count
FROM COMPANY c JOIN STOCK s ON s.Company_ID = c.Company_ID
GROUP BY c.Sector_Name;

-- 4. HAVING: show customers whose total bought quantity is at least 100.
SELECT Customer_ID, SUM(Quantity) AS Shares_Bought
FROM TRADE WHERE Trade_Type = 'BUY'
GROUP BY Customer_ID HAVING SUM(Quantity) >= 100;

-- 5. Subquery: list stocks priced above the average stock price.
SELECT Ticker_Code, Current_Price FROM STOCK
WHERE Current_Price > (SELECT AVG(Current_Price) FROM STOCK);

-- 6. View: show currently held shares, excluding fully sold stocks.
SELECT Customer_ID, Ticker_Code, Quantity FROM HOLDINGS
ORDER BY Customer_ID, Ticker_Code;

-- 7. JOIN and GROUP BY: calculate each customer's net invested amount, including fully sold stocks.
SELECT c.Customer_ID, c.Name,
       SUM(CASE WHEN t.Trade_Type='BUY' THEN t.Quantity*t.Price ELSE -t.Quantity*t.Price END) AS Net_Invested
FROM CUSTOMER c JOIN TRADE t ON t.Customer_ID=c.Customer_ID
GROUP BY c.Customer_ID, c.Name ORDER BY c.Customer_ID;

-- 8. Multiple joins and aggregation: calculate each customer's current value and profit or loss.
SELECT c.Customer_ID, c.Name,
       COALESCE(i.Net_Invested,0) AS Net_Invested,
       COALESCE(v.Current_Value,0) AS Current_Value,
       COALESCE(v.Current_Value,0)-COALESCE(i.Net_Invested,0) AS Profit_Loss
FROM CUSTOMER c
LEFT JOIN (SELECT Customer_ID,
  SUM(CASE WHEN Trade_Type='BUY' THEN Quantity*Price ELSE -Quantity*Price END) AS Net_Invested
  FROM TRADE GROUP BY Customer_ID) i ON i.Customer_ID=c.Customer_ID
LEFT JOIN (SELECT h.Customer_ID, SUM(h.Quantity*s.Current_Price) AS Current_Value
  FROM HOLDINGS h JOIN STOCK s ON s.Ticker_Code=h.Ticker_Code GROUP BY h.Customer_ID) v
  ON v.Customer_ID=c.Customer_ID
ORDER BY c.Customer_ID;
