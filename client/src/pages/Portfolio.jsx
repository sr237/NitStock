import React, { useEffect, useState } from 'react';
import api from '../api.js';
import { money } from '../format.js';
import { PageTitle, Table } from '../components/Common.jsx';

// Select a customer, see their portfolio, and record buys or sells.
export default function Portfolio() {
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [stocks, setStocks] = useState([]);
  const [portfolio, setPortfolio] = useState({
    holdings: [], netInvested: 0, currentValue: 0, profitLoss: 0,
  });
  const [ticker, setTicker] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.get('/customers').then(({ data }) => {
      setCustomers(data);
      if (data.length) setCustomerId(String(data[0].id));
    });
    api.get('/stocks').then(({ data }) => setStocks(data));
  }, []);

  async function loadPortfolio() {
    if (!customerId) return;
    try {
      setPortfolio((await api.get(`/portfolio/${customerId}`)).data);
    } catch (error) {
      setMessage(error.response?.data?.error || 'Could not load portfolio.');
    }
  }

  useEffect(() => { loadPortfolio(); }, [customerId]);

  async function buyShares(event) {
    event.preventDefault();
    try {
      await api.post('/portfolio', { customerId, ticker, quantity: Number(quantity) });
      setMessage('Buy recorded.');
      loadPortfolio();
    } catch (error) {
      setMessage(error.response?.data?.error || 'Could not record buy.');
    }
  }

  async function sellShares(stock) {
    const amount = Number(prompt(`Whole shares to sell (held: ${stock.Quantity})`, stock.Quantity));
    if (!Number.isSafeInteger(amount) || amount <= 0) return;
    try {
      await api.post(`/portfolio/${customerId}/${stock.ticker}/sell`, { quantity: amount });
      setMessage('Sell recorded.');
      loadPortfolio();
    } catch (error) {
      setMessage(error.response?.data?.error || 'Could not record sell.');
    }
  }

  return <>
    <PageTitle title="Portfolio" subtitle="Holdings and totals are calculated from trade history." />
    <label className="control">Customer
      <select value={customerId} onChange={event => setCustomerId(event.target.value)}>
        {customers.map(customer => <option key={customer.id} value={customer.id}>
          {customer.name} (#{customer.id})
        </option>)}
      </select>
    </label>
    <form className="form-row" onSubmit={buyShares}>
      <select required value={ticker} onChange={event => setTicker(event.target.value)}>
        <option value="">Choose stock</option>
        {stocks.map(stock => <option key={stock.ticker} value={stock.ticker}>
          {stock.ticker} · {stock.company}
        </option>)}
      </select>
      <input required type="number" min="1" step="1" value={quantity}
        onChange={event => setQuantity(event.target.value)} />
      <button disabled={!customerId}>Buy shares</button>
    </form>
    {message && <p>{message}</p>}
    <div className="summary">
      <p>Net invested: <strong>{money(portfolio.netInvested)}</strong></p>
      <p>Current value: <strong>{money(portfolio.currentValue)}</strong></p>
      <p>Profit / loss: <strong>{money(portfolio.profitLoss)}</strong></p>
    </div>
    <Table columns={['Ticker', 'Company', 'Quantity', 'Current price', 'Current value', '']}
      rows={portfolio.holdings.map(stock => [stock.ticker, stock.company, stock.Quantity,
        money(stock.price), money(stock.currentValue),
        <button className="secondary" onClick={() => sellShares(stock)}>Sell</button>])} />
  </>;
}
