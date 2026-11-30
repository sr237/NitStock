import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes } from 'react-router-dom';
import api from './api.js';

// Show the four main pages in a shared navigation layout.
export default function App() {
  return <><header><Link className="brand" to="/">NitStock</Link><nav>
    <NavLink to="/">Stocks</NavLink><NavLink to="/customers">Customers</NavLink>
    <NavLink to="/portfolio">Portfolio</NavLink><NavLink to="/reports">Reports</NavLink>
  </nav></header><main><Routes><Route path="/" element={<Stocks />} />
    <Route path="/customers" element={<Customers />} /><Route path="/portfolio" element={<Portfolio />} />
    <Route path="/reports" element={<Reports />} /></Routes></main></>;
}

// Browse stocks and filter by company or sector.
function Stocks() {
  const [rows, setRows] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    api.get('/stocks').then(({ data }) => { setRows(data); setSectors([...new Set(data.map(row => row.sector))]); })
      .catch(() => setError('Could not load stocks.'));
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => api.get('/stocks', { params: { search, sector } })
      .then(({ data }) => setRows(data)).catch(() => setError('Could not load stocks.')), 200);
    return () => clearTimeout(timer);
  }, [search, sector]);
  return <><PageTitle title="Stocks" subtitle="Browse companies and current stock prices." />
    {error && <p className="error">{error}</p>}<div className="filters">
      <input placeholder="Search company" value={search} onChange={event => setSearch(event.target.value)} />
      <select value={sector} onChange={event => setSector(event.target.value)}><option value="">All sectors</option>
        {sectors.map(item => <option key={item}>{item}</option>)}</select></div>
    <Table columns={['Ticker', 'Company', 'Sector', 'Type', 'Price']}
      rows={rows.map(row => [row.ticker, row.company, row.sector, row.type, money(row.price)])} /></>;
}

// Add and list customers without login fields.
function Customers() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ name: '', dob: '', phone: '' });
  const [message, setMessage] = useState('');
  async function load() {
    try { setRows((await api.get('/customers')).data); }
    catch { setMessage('Could not load customers.'); }
  }
  useEffect(() => { load(); }, []);
  async function submit(event) {
    event.preventDefault();
    try { await api.post('/customers', form); setForm({ name: '', dob: '', phone: '' }); setMessage('Customer added.'); load(); }
    catch (error) { setMessage(error.response?.data?.error || 'Could not add customer.'); }
  }
  return <><PageTitle title="Customers" subtitle="Add a customer to start recording trades." />
    <form className="form-row" onSubmit={submit}>
      <input required placeholder="Full name" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} />
      <input required type="date" value={form.dob} onChange={event => setForm({ ...form, dob: event.target.value })} />
      <input required placeholder="Phone number" value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} />
      <button>Add customer</button>
    </form>{message && <p>{message}</p>}
    <Table columns={['ID', 'Name', 'Date of birth', 'Phone']}
      rows={rows.map(row => [row.id, row.name, date(row.dob), row.phone])} /></>;
}

// Show calculated portfolio totals and record buys or sells.
function Portfolio() {
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [stocks, setStocks] = useState([]);
  const [portfolio, setPortfolio] = useState({ holdings: [], netInvested: 0, currentValue: 0, profitLoss: 0 });
  const [ticker, setTicker] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [message, setMessage] = useState('');
  useEffect(() => {
    api.get('/customers').then(({ data }) => { setCustomers(data); if (data.length) setCustomerId(String(data[0].id)); });
    api.get('/stocks').then(({ data }) => setStocks(data));
  }, []);
  async function load() {
    if (!customerId) return;
    try { setPortfolio((await api.get(`/portfolio/${customerId}`)).data); }
    catch (error) { setMessage(error.response?.data?.error || 'Could not load portfolio.'); }
  }
  useEffect(() => { load(); }, [customerId]);
  async function buy(event) {
    event.preventDefault();
    try { await api.post('/portfolio', { customerId, ticker, quantity: Number(quantity) }); setMessage('Buy recorded.'); load(); }
    catch (error) { setMessage(error.response?.data?.error || 'Could not record buy.'); }
  }
  async function sell(stock) {
    const amount = Number(prompt(`Whole shares to sell (held: ${stock.Quantity})`, stock.Quantity));
    if (!Number.isSafeInteger(amount) || amount <= 0) return;
    try { await api.post(`/portfolio/${customerId}/${stock.ticker}/sell`, { quantity: amount }); setMessage('Sell recorded.'); load(); }
    catch (error) { setMessage(error.response?.data?.error || 'Could not record sell.'); }
  }
  return <><PageTitle title="Portfolio" subtitle="Holdings and totals are calculated from trade history." />
    <label className="control">Customer<select value={customerId} onChange={event => setCustomerId(event.target.value)}>
      {customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name} (#{customer.id})</option>)}
    </select></label>
    <form className="form-row" onSubmit={buy}><select required value={ticker} onChange={event => setTicker(event.target.value)}>
      <option value="">Choose stock</option>{stocks.map(stock => <option key={stock.ticker} value={stock.ticker}>{stock.ticker} · {stock.company}</option>)}
    </select><input required type="number" min="1" step="1" value={quantity} onChange={event => setQuantity(event.target.value)} />
      <button disabled={!customerId}>Buy shares</button></form>{message && <p>{message}</p>}
    <div className="summary"><p>Net invested: <strong>{money(portfolio.netInvested)}</strong></p>
      <p>Current value: <strong>{money(portfolio.currentValue)}</strong></p>
      <p>Profit / loss: <strong>{money(portfolio.profitLoss)}</strong></p></div>
    <Table columns={['Ticker', 'Company', 'Quantity', 'Current price', 'Current value', '']}
      rows={portfolio.holdings.map(stock => [stock.ticker, stock.company, stock.Quantity, money(stock.price), money(stock.currentValue),
        <button className="secondary" onClick={() => sell(stock)}>Sell</button>])} /></>;
}

// Load and show the requested holder and sector reports.
function Reports() {
  const [top, setTop] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([api.get('/reports/top-stocks'), api.get('/reports/sector-summary')])
      .then(([holders, summary]) => { setTop(holders.data); setSectors(summary.data); })
      .catch(() => setError('Could not load reports.'));
  }, []);
  return <><PageTitle title="Reports" subtitle="See active holders and sector coverage." />{error && <p className="error">{error}</p>}
    <section><h2>Top stocks by number of holders</h2><Table columns={['Ticker', 'Company', 'Holders']}
      rows={top.map(row => [row.ticker, row.company, row.holders])} /></section>
    <section><h2>Companies and stocks per sector</h2><Table columns={['Sector', 'Companies', 'Stocks']}
      rows={sectors.map(row => [row.sector, row.companies, row.stocks])} /></section></>;
}

// Render a page title and short description.
function PageTitle({ title, subtitle }) { return <div className="page-title"><h1>{title}</h1><p>{subtitle}</p></div>; }

// Render simple tables from labels and cell values.
function Table({ columns, rows }) {
  return <div className="table-wrap"><table><thead><tr>{columns.map(column => <th key={column}>{column}</th>)}</tr></thead>
    <tbody>{rows.length ? rows.map((row, index) => <tr key={index}>{row.map((value, cell) =>
      <td key={cell}>{value ?? '—'}</td>)}</tr>) : <tr><td className="empty" colSpan={columns.length}>No records found.</td></tr>}</tbody></table></div>;
}

// Format money and dates for display.
function money(value) { return `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`; }
function date(value) { return value ? new Date(value).toLocaleDateString('en-IN') : '—'; }
