import React, { useEffect, useState } from 'react';
import api from '../api.js';
import { date } from '../format.js';
import { PageTitle, Table } from '../components/Common.jsx';

// Add customers and show the current customer list.
export default function Customers() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ name: '', dob: '', phone: '' });
  const [message, setMessage] = useState('');

  async function loadCustomers() {
    try {
      setRows((await api.get('/customers')).data);
    } catch {
      setMessage('Could not load customers.');
    }
  }

  useEffect(() => { loadCustomers(); }, []);

  async function addCustomer(event) {
    event.preventDefault();
    try {
      await api.post('/customers', form);
      setForm({ name: '', dob: '', phone: '' });
      setMessage('Customer added.');
      loadCustomers();
    } catch (error) {
      setMessage(error.response?.data?.error || 'Could not add customer.');
    }
  }

  return <>
    <PageTitle title="Customers" subtitle="Add a customer to start recording trades." />
    <form className="form-row" onSubmit={addCustomer}>
      <input required placeholder="Full name" value={form.name}
        onChange={event => setForm({ ...form, name: event.target.value })} />
      <input required type="date" value={form.dob}
        onChange={event => setForm({ ...form, dob: event.target.value })} />
      <input required placeholder="Phone number" value={form.phone}
        onChange={event => setForm({ ...form, phone: event.target.value })} />
      <button>Add customer</button>
    </form>
    {message && <p>{message}</p>}
    <Table columns={['ID', 'Name', 'Date of birth', 'Phone']}
      rows={rows.map(row => [row.id, row.name, date(row.dob), row.phone])} />
  </>;
}
