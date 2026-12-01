import React, { useEffect, useState } from 'react';
import api from '../api.js';
import { money } from '../format.js';
import { PageTitle, Table } from '../components/Common.jsx';

// Browse stocks and filter by company name or sector.
export default function Stocks() {
  const [rows, setRows] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/stocks')
      .then(({ data }) => {
        setRows(data);
        setSectors([...new Set(data.map(row => row.sector))]);
      })
      .catch(() => setError('Could not load stocks.'));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      api.get('/stocks', { params: { search, sector } })
        .then(({ data }) => setRows(data))
        .catch(() => setError('Could not load stocks.'));
    }, 200);
    return () => clearTimeout(timer);
  }, [search, sector]);

  return <>
    <PageTitle title="Stocks" subtitle="Browse companies and current stock prices." />
    {error && <p className="error">{error}</p>}
    <div className="filters">
      <input placeholder="Search company" value={search}
        onChange={event => setSearch(event.target.value)} />
      <select value={sector} onChange={event => setSector(event.target.value)}>
        <option value="">All sectors</option>
        {sectors.map(item => <option key={item}>{item}</option>)}
      </select>
    </div>
    <Table columns={['Ticker', 'Company', 'Sector', 'Type', 'Price']}
      rows={rows.map(row => [row.ticker, row.company, row.sector, row.type, money(row.price)])} />
  </>;
}
