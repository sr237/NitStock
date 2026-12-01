import React from 'react';
import { Link, NavLink, Route, Routes } from 'react-router-dom';
import Stocks from './pages/Stocks.jsx';
import Customers from './pages/Customers.jsx';
import Portfolio from './pages/Portfolio.jsx';
import Reports from './pages/Reports.jsx';

// Show the shared navigation and route each URL to its page.
export default function App() {
  return <>
    <header>
      <Link className="brand" to="/">NitStock</Link>
      <nav>
        <NavLink to="/">Stocks</NavLink>
        <NavLink to="/customers">Customers</NavLink>
        <NavLink to="/portfolio">Portfolio</NavLink>
        <NavLink to="/reports">Reports</NavLink>
      </nav>
    </header>
    <main>
      <Routes>
        <Route path="/" element={<Stocks />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/portfolio" element={<Portfolio />} />
        <Route path="/reports" element={<Reports />} />
      </Routes>
    </main>
  </>;
}
