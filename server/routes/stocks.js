import { Router } from 'express';
import db from '../db.js';

const router = Router();

// Return stocks, with optional company-name and sector filters.
router.get('/', async (req, res, next) => {
  try {
    const search = `%${req.query.search || ''}%`;
    const sector = req.query.sector || '%';
    const [rows] = await db.execute(
      `SELECT s.Ticker_Code AS ticker, c.Company_Name AS company, c.Sector_Name AS sector,
              s.Stock_Type AS type, s.Current_Price AS price
       FROM STOCK s JOIN COMPANY c ON c.Company_ID=s.Company_ID
       WHERE c.Company_Name LIKE ? AND c.Sector_Name LIKE ?
       ORDER BY c.Company_Name, s.Ticker_Code`, [search, sector]);
    res.json(rows);
  } catch (err) { next(err); }
});

export default router;
