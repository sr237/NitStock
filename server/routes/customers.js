import { Router } from 'express';
import db from '../db.js';

const router = Router();

// Return customer details for the customer list and portfolio selector.
router.get('/', async (_req, res, next) => {
  try {
    const [rows] = await db.execute(
      'SELECT Customer_ID AS id, Name AS name, DOB AS dob, Phone_Number AS phone FROM CUSTOMER ORDER BY Customer_ID');
    res.json(rows);
  } catch (err) { next(err); }
});

// Add a customer; MySQL assigns the next customer ID.
router.post('/', async (req, res, next) => {
  const { name, dob, phone } = req.body;
  if (!name || !dob || !phone) return res.status(400).json({ error: 'name, dob, and phone are required' });
  try {
    const [result] = await db.execute(
      'INSERT INTO CUSTOMER (Name, DOB, Phone_Number) VALUES (?, ?, ?)', [name, dob, phone]);
    res.status(201).json({ id: result.insertId, name, dob, phone });
  } catch (err) { next(err); }
});

export default router;
