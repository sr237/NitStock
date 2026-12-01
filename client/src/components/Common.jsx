import React from 'react';

// Display a page heading and its short description.
export function PageTitle({ title, subtitle }) {
  return <div className="page-title"><h1>{title}</h1><p>{subtitle}</p></div>;
}

// Display rows of values in a simple table.
export function Table({ columns, rows }) {
  return <div className="table-wrap">
    <table>
      <thead><tr>{columns.map(column => <th key={column}>{column}</th>)}</tr></thead>
      <tbody>
        {rows.length ? rows.map((row, index) => <tr key={index}>
          {row.map((value, cell) => <td key={cell}>{value ?? '—'}</td>)}
        </tr>) : <tr><td className="empty" colSpan={columns.length}>No records found.</td></tr>}
      </tbody>
    </table>
  </div>;
}
