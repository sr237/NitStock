import { Router } from 'express';
import db from '../db.js';

const router = Router();

// Return current holdings and calculate all portfolio totals from trade history.
router.get('/:customerId', async (req, res, next) => {
  try {
    const customerId = Number(req.params.customerId);
    const [customers] = await db.execute('SELECT Customer_ID FROM CUSTOMER WHERE Customer_ID=?', [customerId]);
    if (!customers.length) return res.status(404).json({ error: 'Customer not found' });
    const [holdings] = await db.execute(
      `SELECT h.Ticker_Code AS ticker, c.Company_Name AS company, h.Quantity,
              s.Current_Price AS price, h.Quantity*s.Current_Price AS currentValue
       FROM HOLDINGS h JOIN STOCK s ON s.Ticker_Code=h.Ticker_Code
       JOIN COMPANY c ON c.Company_ID=s.Company_ID
       WHERE h.Customer_ID=? ORDER BY c.Company_Name, h.Ticker_Code`, [customerId]);
    const [[totals]] = await db.execute(
      `SELECT COALESCE(SUM(CASE WHEN Trade_Type='BUY' THEN Quantity*Price ELSE -Quantity*Price END),0) AS netInvested
       FROM TRADE WHERE Customer_ID=?`, [customerId]);
    const currentValue = holdings.reduce((sum, row) => sum + Number(row.currentValue), 0);
    const netInvested = Number(totals.netInvested);
    res.json({ holdings, netInvested, currentValue, profitLoss: currentValue - netInvested });
  } catch (err) { next(err); }
});

// Record a buy at the stock's current price in a database transaction.
router.post('/', async (req, res, next) => {
  const customerId = Number(req.body.customerId);
  const { ticker } = req.body;
  const quantity = Number(req.body.quantity);
  if (!Number.isInteger(customerId) || !ticker || !Number.isSafeInteger(quantity) || quantity <= 0) {
    return res.status(400).json({ error: 'customerId, ticker, and a positive whole-number quantity are required' });
  }
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    const [[stock]] = await conn.execute('SELECT Current_Price AS price FROM STOCK WHERE Ticker_Code=?', [ticker]);
    const [[customer]] = await conn.execute('SELECT Customer_ID FROM CUSTOMER WHERE Customer_ID=?', [customerId]);
    if (!customer || !stock) {
      await conn.rollback();
      return res.status(404).json({ error: 'Customer or stock not found' });
    }
    await conn.execute(
      "INSERT INTO TRADE (Customer_ID,Ticker_Code,Trade_Type,Quantity,Price,Trade_Date) VALUES (?,?,'BUY',?,?,CURRENT_DATE)",
      [customerId, ticker, quantity, stock.price]);
    await conn.commit();
    res.status(201).json({ customerId, ticker, type: 'BUY', quantity, price: stock.price });
  } catch (err) {
    if (conn) await conn.rollback();
    next(err);
  } finally { conn?.release(); }
});

// Lock the customer while checking holdings so simultaneous sales cannot oversell.
router.post('/:customerId/:ticker/sell', async (req, res, next) => {
  const customerId = Number(req.params.customerId);
  const { ticker } = req.params;
  const quantity = Number(req.body.quantity);
  if (!Number.isInteger(customerId) || !Number.isSafeInteger(quantity) || quantity <= 0) {
    return res.status(400).json({ error: 'customerId and a positive whole-number quantity are required' });
  }
  let conn;
  try {
    conn = await db.getConnection();
    // Under TiDB's default snapshot isolation, the holdings SUM could be stale after waiting for this lock.
    await conn.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await conn.beginTransaction();
    const [customers] = await conn.execute(
      'SELECT Customer_ID FROM CUSTOMER WHERE Customer_ID=? FOR UPDATE', [customerId]);
    if (!customers.length) {
      await conn.rollback();
      return res.status(404).json({ error: 'Customer not found' });
    }
    const [[stock]] = await conn.execute('SELECT Current_Price AS price FROM STOCK WHERE Ticker_Code=?', [ticker]);
    if (!stock) {
      await conn.rollback();
      return res.status(404).json({ error: 'Stock not found' });
    }
    const [[holding]] = await conn.execute(
      `SELECT COALESCE(SUM(CASE WHEN Trade_Type='BUY' THEN Quantity ELSE -Quantity END),0) AS quantity
       FROM TRADE WHERE Customer_ID=? AND Ticker_Code=?`, [customerId, ticker]);
    if (Number(holding.quantity) < quantity) {
      await conn.rollback();
      return res.status(400).json({ error: 'Not enough shares to sell' });
    }
    await conn.execute(
      "INSERT INTO TRADE (Customer_ID,Ticker_Code,Trade_Type,Quantity,Price,Trade_Date) VALUES (?,?,'SELL',?,?,CURRENT_DATE)",
      [customerId, ticker, quantity, stock.price]);
    await conn.commit();
    res.status(201).json({ customerId, ticker, type: 'SELL', quantity, price: stock.price });
  } catch (err) {
    if (conn) await conn.rollback();
    next(err);
  } finally { conn?.release(); }
});

export default router;
