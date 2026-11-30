import { Router } from 'express';
import db from '../db.js';

const router = Router();

// Rank stocks by the number of customers who currently hold them.
router.get('/top-stocks', async (_req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT h.Ticker_Code AS ticker, c.Company_Name AS company, COUNT(*) AS holders
       FROM HOLDINGS h JOIN STOCK s ON s.Ticker_Code=h.Ticker_Code
       JOIN COMPANY c ON c.Company_ID=s.Company_ID
       GROUP BY h.Ticker_Code,c.Company_Name ORDER BY holders DESC,h.Ticker_Code LIMIT 5`);
    res.json(rows);
  } catch (err) { next(err); }
});

// Count companies and stocks in every sector, including sectors with no stocks.
router.get('/sector-summary', async (_req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT se.Sector_Name AS sector, COUNT(DISTINCT c.Company_ID) AS companies,
              COUNT(DISTINCT s.Ticker_Code) AS stocks
       FROM SECTOR se LEFT JOIN COMPANY c ON c.Sector_Name=se.Sector_Name
       LEFT JOIN STOCK s ON s.Company_ID=c.Company_ID
       GROUP BY se.Sector_Name ORDER BY se.Sector_Name`);
    res.json(rows);
  } catch (err) { next(err); }
});

export default router;
