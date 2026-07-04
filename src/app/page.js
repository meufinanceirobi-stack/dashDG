'use client';
import React, { useEffect, useState, useMemo } from 'react';
import styles from './page.module.css';
import MetricCard from '../components/MetricCard';
import { fetchRawData, processData } from '../lib/dataProcessor';
import { 
  TrendingUp, 
  DollarSign, 
  Activity, 
  PieChart as PieChartIcon, 
  BarChart3, 
  Scissors,
  Calendar,
  RefreshCw,
  LayoutDashboard,
  Wallet,
  BarChart2,
  ChevronDown,
  ChevronRight,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend, CartesianGrid 
} from 'recharts';

const formatCurrency = (value) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};

export default function Dashboard() {
  const [rawData, setRawData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // State for active tab in sidebar
  const [activeTab, setActiveTab] = useState('dre'); // dre, cashflow, reports

  // State for date range picker
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  // State for expandable rows in DRE
  const [expandedRows, setExpandedRows] = useState({});

  const loadData = async (isRefresh = false) => {
    if (isRefresh) setIsRefreshing(true);
    try {
      const raw = await fetchRawData();
      setRawData(raw);
    } catch (error) {
      console.error("Error loading data", error);
    } finally {
      if (!isRefresh) setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const data = useMemo(() => {
    if (!rawData) return null;
    return processData(rawData, dateRange);
  }, [rawData, dateRange]);

  useEffect(() => {
    if (data && data.dreWaterfall) {
      // Auto-expand the row with the highest absolute value that has subgroups
      let maxVal = -1;
      let maxIdx = -1;
      data.dreWaterfall.forEach((row, idx) => {
        if (row.Subgrupos && row.Subgrupos.length > 0) {
          if (Math.abs(row.Valor) > maxVal) {
            maxVal = Math.abs(row.Valor);
            maxIdx = idx;
          }
        }
      });
      if (maxIdx !== -1) {
        setExpandedRows({ [maxIdx]: true });
      }
    }
  }, [data]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: 'var(--accent-gold)', fontSize: '1.5rem' }}>Carregando dados financeiros...</div>
      </div>
    );
  }

  if (!data) return <div>Erro ao carregar dados.</div>;

  const { 
    kpis, 
    dreWaterfall, 
    cursosVsServicos, 
    topServices, 
    cashFlowData, 
    outflowsByClassData, 
    outflowsByDetailData,
    inflowsByDetailData
  } = data;

  const pieData = [
    { name: 'Serviços', value: cursosVsServicos.servicos.total, color: 'var(--accent-purple)' },
    { name: 'Cursos', value: cursosVsServicos.cursos.total, color: 'var(--accent-gold)' }
  ];

  const clearFilter = () => {
    setDateRange({ start: '', end: '' });
  };

  const toggleRow = (idx) => {
    setExpandedRows(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const toggleAllRows = () => {
    const allExpanded = dreWaterfall.every((row, idx) => {
      if (!row.Subgrupos || row.Subgrupos.length === 0) return true;
      return expandedRows[idx];
    });

    if (allExpanded) {
      setExpandedRows({});
    } else {
      const allOpen = {};
      dreWaterfall.forEach((row, idx) => {
        if (row.Subgrupos && row.Subgrupos.length > 0) {
          allOpen[idx] = true;
        }
      });
      setExpandedRows(allOpen);
    }
  };

  return (
    <div className={styles.dashboardLayout}>
      <aside className={styles.sidebar}>
        <div className={styles.sidebarTitle}>
          <Activity size={24} color="var(--accent-gold)" />
          <span>Gestão DG</span>
        </div>
        <button 
          className={`${styles.sidebarItem} ${activeTab === 'dre' ? styles.sidebarItemActive : ''}`}
          onClick={() => setActiveTab('dre')}
        >
          <LayoutDashboard size={20} />
          DRE
        </button>
        <button 
          className={`${styles.sidebarItem} ${activeTab === 'cashflow' ? styles.sidebarItemActive : ''}`}
          onClick={() => setActiveTab('cashflow')}
        >
          <Wallet size={20} />
          Fluxo de Caixa
        </button>
        <button 
          className={`${styles.sidebarItem} ${activeTab === 'reports' ? styles.sidebarItemActive : ''}`}
          onClick={() => setActiveTab('reports')}
        >
          <BarChart2 size={20} />
          Relatórios
        </button>
      </aside>

      <main className={styles.dashboardContainer}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>
              {activeTab === 'dre' && 'DRE Dashboard Premium'}
              {activeTab === 'cashflow' && 'Fluxo de Caixa'}
              {activeTab === 'reports' && 'Relatórios de Saídas'}
            </h1>
            <p className={styles.subtitle}>Análise de vendas e performance financeira</p>
          </div>
          
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', marginTop: '1rem' }}>
            <button 
              onClick={() => loadData(true)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--panel-bg)', color: 'var(--text-primary)', border: '1px solid var(--panel-border)', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontSize: '0.9rem', opacity: isRefreshing ? 0.7 : 1 }}
              disabled={isRefreshing}
            >
              <RefreshCw size={16} color="var(--accent-gold)" className={isRefreshing ? 'spin' : ''} />
              {isRefreshing ? 'Atualizando...' : 'Atualizar Dados'}
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--panel-bg)', padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid var(--panel-border)' }}>
              <Calendar size={18} color="var(--text-secondary)" />
              <input 
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                style={{ background: 'transparent', color: 'var(--text-primary)', border: 'none', outline: 'none', fontSize: '0.95rem' }}
                className={styles.dateInput}
              />
              <span style={{ color: 'var(--text-secondary)' }}>até</span>
              <input 
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                style={{ background: 'transparent', color: 'var(--text-primary)', border: 'none', outline: 'none', fontSize: '0.95rem' }}
                className={styles.dateInput}
              />
            </div>
            {(dateRange.start || dateRange.end) && (
              <button 
                onClick={clearFilter}
                style={{ background: 'var(--accent-negative)', color: 'var(--text-secondary)', border: '1px solid var(--panel-border)', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontSize: '0.9rem' }}
              >
                Limpar Filtro
              </button>
            )}
          </div>
        </header>

        {activeTab === 'dre' && (
          <>
            <section className={styles.kpiGrid}>
              <MetricCard title="Faturamento Bruto" value={kpis.FaturamentoBruto} icon={DollarSign} />
              <MetricCard title="Faturamento Líquido" value={kpis.FaturamentoLiquido} icon={TrendingUp} />
              <MetricCard title="Lucro Bruto" value={kpis.LucroBruto} icon={PieChartIcon} />
              <MetricCard title="EBITDA" value={kpis.EBITDA} icon={BarChart3} />
              <MetricCard title="Lucro Líquido" value={kpis.LucroLiquido} icon={DollarSign} />
            </section>

            <section className={styles.mainGrid}>
              <div className={`glass-panel ${styles.chartContainer} ${styles.fullWidth}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h2 className={styles.chartTitle} style={{ marginBottom: 0 }}>Demonstração do Resultado do Exercício (DRE)</h2>
                  <button 
                    onClick={toggleAllRows}
                    style={{ background: 'transparent', color: 'var(--accent-gold)', border: '1px solid var(--accent-gold)', padding: '0.4rem 0.8rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                  >
                    {Object.keys(expandedRows).length > 0 ? (
                      <><Minimize2 size={16} /> Recolher Todos</>
                    ) : (
                      <><Maximize2 size={16} /> Expandir Todos</>
                    )}
                  </button>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table className={styles.waterfallTable}>
                    <thead>
                      <tr>
                        <th>Descrição da Conta</th>
                        <th style={{ textAlign: 'right' }}>Valor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dreWaterfall.map((row, idx) => {
                        let rowClass = styles.dreRow;
                        if (row.IsSubtotal) rowClass = `${styles.dreRow} ${styles.rowSubtotal}`;
                        else if (row.IsPositive && row.Valor > 0) rowClass = `${styles.dreRow} ${styles.rowPositive}`;
                        else if (row.IsNegative && row.Valor > 0) rowClass = `${styles.dreRow} ${styles.rowNegative}`;

                        const displayValue = row.IsNegative && !row.IsSubtotal ? -row.Valor : row.Valor;
                        const hasSubgroups = row.Subgrupos && row.Subgrupos.length > 0;
                        const isExpanded = expandedRows[idx];

                        return (
                          <React.Fragment key={idx}>
                            <tr 
                              className={rowClass} 
                              onClick={() => hasSubgroups && toggleRow(idx)}
                              style={{ cursor: hasSubgroups ? 'pointer' : 'default' }}
                            >
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                  {hasSubgroups ? (
                                    isExpanded ? <ChevronDown size={16} color="var(--accent-gold)" /> : <ChevronRight size={16} color="var(--accent-gold)" />
                                  ) : (
                                    <div style={{ width: '16px' }} />
                                  )}
                                  <span style={{ fontWeight: hasSubgroups ? '600' : 'normal' }}>{row.NomeOriginal}</span>
                                </div>
                              </td>
                              <td className={styles.value} style={{ fontWeight: hasSubgroups || row.IsSubtotal ? '600' : 'normal' }}>
                                {formatCurrency(displayValue)}
                              </td>
                            </tr>
                            {hasSubgroups && (
                              <tr className={`${styles.subgroupsContainer} ${isExpanded ? styles.expanded : ''}`}>
                                <td colSpan="2" style={{ padding: 0 }}>
                                  <div className={styles.subgroupsContent}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                      <tbody>
                                        {row.Subgrupos.map((sub, sIdx) => {
                                          const subDisplayValue = row.IsNegative ? -sub.value : sub.value;
                                          const pct = row.Valor !== 0 ? (sub.value / row.Valor) * 100 : 0;
                                          return (
                                            <tr key={sIdx} className={styles.rowChild}>
                                              <td style={{ paddingLeft: '2.5rem' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                  <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{sub.name}</span>
                                                  <span className={styles.badge}>{pct.toFixed(1)}%</span>
                                                </div>
                                              </td>
                                              <td className={styles.value} style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                                {formatCurrency(subDisplayValue)}
                                              </td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className={`glass-panel ${styles.chartContainer}`}>
                <h2 className={styles.chartTitle}><Scissors size={20} /> Distribuição de Receita</h2>
                <div style={{ height: '300px', width: '100%' }}>
                  {pieData[0].value === 0 && pieData[1].value === 0 ? (
                    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>Sem dados para o período</div>
                  ) : (
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value) => formatCurrency(value)}
                          contentStyle={{ backgroundColor: 'var(--panel-bg)', borderColor: 'var(--panel-border)', borderRadius: '8px' }}
                        />
                        <Legend verticalAlign="bottom" height={36}/>
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              <div className={`glass-panel ${styles.chartContainer}`}>
                <h2 className={styles.chartTitle}>Top Categorias / Serviços</h2>
                <div className={styles.serviceList}>
                  {topServices.length === 0 ? (
                     <div style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '2rem' }}>Sem dados para o período</div>
                  ) : (
                    topServices.slice(0, 5).map((srv, idx) => {
                      const maxVal = topServices[0].value;
                      const pct = maxVal > 0 ? (srv.value / maxVal) * 100 : 0;
                      return (
                        <div key={idx}>
                          <div className={styles.serviceItem}>
                            <span className={styles.serviceName}>{srv.name}</span>
                            <span className={styles.serviceVal}>{formatCurrency(srv.value)}</span>
                          </div>
                          <div className={styles.progressBar}>
                            <div className={styles.progressFill} style={{ width: `${pct}%` }}></div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'cashflow' && (
          <section className={styles.mainGrid}>
            <div className={`glass-panel ${styles.chartContainer} ${styles.fullWidth}`}>
              <h2 className={styles.chartTitle}>Fluxo de Caixa (Entradas vs Saídas)</h2>
              <div style={{ height: '400px', width: '100%' }}>
                {cashFlowData.length === 0 ? (
                  <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>Sem dados para o período</div>
                ) : (
                  <ResponsiveContainer>
                    <LineChart data={cashFlowData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                      <XAxis dataKey="date" stroke="var(--text-secondary)" />
                      <YAxis stroke="var(--text-secondary)" tickFormatter={(val) => `R$ ${val/1000}k`} />
                      <Tooltip 
                        formatter={(value) => formatCurrency(value)}
                        contentStyle={{ backgroundColor: 'var(--panel-bg)', borderColor: 'var(--panel-border)', borderRadius: '8px' }}
                      />
                      <Legend />
                      <Line type="monotone" dataKey="Entradas" stroke="var(--positive-color)" strokeWidth={3} dot={{r: 4}} />
                      <Line type="monotone" dataKey="Saidas" stroke="var(--negative-color)" strokeWidth={3} dot={{r: 4}} />
                      <Line type="monotone" dataKey="Saldo" stroke="var(--accent-gold)" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </section>
        )}

        {activeTab === 'reports' && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className={`glass-panel ${styles.chartContainer} ${styles.fullWidth}`}>
              <h2 className={styles.chartTitle}>Saídas por Classificação</h2>
              <div style={{ height: '400px', width: '100%' }}>
                {outflowsByClassData.length === 0 ? (
                  <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>Sem dados para o período</div>
                ) : (
                  <ResponsiveContainer>
                    <BarChart data={outflowsByClassData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                      <XAxis dataKey="name" stroke="var(--text-secondary)" angle={-45} textAnchor="end" height={80} />
                      <YAxis stroke="var(--text-secondary)" tickFormatter={(val) => `R$ ${val/1000}k`} width={80} />
                      <Tooltip 
                        formatter={(value) => formatCurrency(value)}
                        contentStyle={{ backgroundColor: 'var(--panel-bg)', borderColor: 'var(--panel-border)', borderRadius: '8px' }}
                      />
                      <Bar dataKey="value" fill="var(--negative-color)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className={`glass-panel ${styles.chartContainer} ${styles.fullWidth}`}>
              <h2 className={styles.chartTitle}>Saídas por Detalhamento</h2>
              <div style={{ height: '400px', width: '100%' }}>
                {outflowsByDetailData.length === 0 ? (
                  <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>Sem dados para o período</div>
                ) : (
                  <ResponsiveContainer>
                    <BarChart data={outflowsByDetailData.slice(0, 10)} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                      <XAxis dataKey="name" stroke="var(--text-secondary)" angle={-45} textAnchor="end" height={80} />
                      <YAxis stroke="var(--text-secondary)" tickFormatter={(val) => `R$ ${val/1000}k`} width={80} />
                      <Tooltip 
                        formatter={(value) => formatCurrency(value)}
                        contentStyle={{ backgroundColor: 'var(--panel-bg)', borderColor: 'var(--panel-border)', borderRadius: '8px' }}
                      />
                      <Bar dataKey="value" fill="var(--accent-purple)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className={`glass-panel ${styles.chartContainer} ${styles.fullWidth}`}>
              <h2 className={styles.chartTitle}>Faturamento por Tipos de Venda (Detalhamento)</h2>
              <div style={{ height: '400px', width: '100%' }}>
                {inflowsByDetailData.length === 0 ? (
                  <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>Sem dados para o período</div>
                ) : (
                  <ResponsiveContainer>
                    <BarChart data={inflowsByDetailData.slice(0, 10)} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                      <XAxis dataKey="name" stroke="var(--text-secondary)" angle={-45} textAnchor="end" height={80} />
                      <YAxis stroke="var(--text-secondary)" tickFormatter={(val) => `R$ ${val/1000}k`} width={80} />
                      <Tooltip 
                        formatter={(value) => formatCurrency(value)}
                        contentStyle={{ backgroundColor: 'var(--panel-bg)', borderColor: 'var(--panel-border)', borderRadius: '8px' }}
                      />
                      <Bar dataKey="value" fill="var(--positive-color)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
