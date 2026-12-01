import React, { useEffect, useState } from 'react';
import api from '../api.js';
import { PageTitle, Table } from '../components/Common.jsx';

// Show the current holder ranking and sector counts.
export default function Reports() {
  const [topStocks, setTopStocks] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/reports/top-stocks'), api.get('/reports/sector-summary')])
      .then(([holders, summary]) => {
        setTopStocks(holders.data);
        setSectors(summary.data);
      })
      .catch(() => setError('Could not load reports.'));
  }, []);

  return <>
    <PageTitle title="Reports" subtitle="See active holders and sector coverage." />
    {error && <p className="error">{error}</p>}
    <section>
      <h2>Top stocks by number of holders</h2>
      <Table columns={['Ticker', 'Company', 'Holders']}
        rows={topStocks.map(row => [row.ticker, row.company, row.holders])} />
    </section>
    <section>
      <h2>Companies and stocks per sector</h2>
      <Table columns={['Sector', 'Companies', 'Stocks']}
        rows={sectors.map(row => [row.sector, row.companies, row.stocks])} />
    </section>
  </>;
}
