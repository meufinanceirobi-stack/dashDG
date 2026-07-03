import React from 'react';

const formatCurrency = (value) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};

export default function MetricCard({ title, value, icon: Icon, isNegativeOk = false }) {
  const isNegative = value < 0;
  const isPositive = value > 0;
  
  let colorClass = '';
  if (title.toLowerCase().includes('lucro') || title.toLowerCase().includes('ebitda') || title.toLowerCase().includes('faturamento')) {
      if (isPositive) colorClass = 'var(--positive-color)';
      if (isNegative) colorClass = 'var(--negative-color)';
  } else if (title.toLowerCase().includes('custo') || title.toLowerCase().includes('despesa')) {
      // For expenses, negative might be expected, positive might be bad.
      if (isPositive) colorClass = 'var(--negative-color)';
  }

  return (
    <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <h3 style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', fontWeight: 500 }}>{title}</h3>
        {Icon && <Icon size={20} color="var(--accent-purple)" />}
      </div>
      <div>
        <p style={{ fontSize: '2rem', fontWeight: 700, color: colorClass || 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
          {formatCurrency(value)}
        </p>
      </div>
    </div>
  );
}
