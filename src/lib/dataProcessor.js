import Papa from 'papaparse';

const DRE_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRrsDz64_2Ql0zN1_zdjV2JmDX0-y2n6gRwjgX_izCEESce5YrZbYqrXXtF7mzFpHpFli7XiyIT4U_B/pub?gid=0&single=true&output=csv";
const LANCAMENTOS_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRrsDz64_2Ql0zN1_zdjV2JmDX0-y2n6gRwjgX_izCEESce5YrZbYqrXXtF7mzFpHpFli7XiyIT4U_B/pub?gid=1934484272&single=true&output=csv";

const parseMonetaryValue = (val) => {
  if (!val) return 0;
  const cleanStr = val.replace(/[R$\s\.]/g, '').replace(',', '.');
  return parseFloat(cleanStr) || 0;
};

const parseDateFromBR = (dateStr) => {
  if (!dateStr) return null;
  const parts = dateStr.split('/');
  if (parts.length !== 3) return null;
  // DD/MM/YYYY -> Date(YYYY, MM-1, DD)
  return new Date(parts[2], parts[1] - 1, parts[0]);
};

const fetchCsv = async (url) => {
  const res = await fetch(url, { cache: 'no-store' });
  const text = await res.text();
  return new Promise((resolve) => {
    Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: header => header.trim(),
      complete: (results) => resolve(results.data),
    });
  });
};

export const fetchRawData = async () => {
  const [dreData, lancamentosData] = await Promise.all([
    fetchCsv(DRE_URL),
    fetchCsv(LANCAMENTOS_URL)
  ]);
  return { dreData, lancamentosData };
};

export const processData = (rawData, dateRange = { start: null, end: null }) => {
  const { dreData, lancamentosData } = rawData;

  let cursosCount = 0;
  let servicosCount = 0;
  let cursosTotal = 0;
  let servicosTotal = 0;
  const rankingContas = {};

  const normalizeStr = (str) => {
    if (!str) return "";
    return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  };

  let processedLancamentos = lancamentosData.map(lancamento => {
    const getVal = (possibleKeys) => {
      const keys = Object.keys(lancamento);
      for (const pk of possibleKeys) {
        const normalizedPk = normalizeStr(pk);
        const found = keys.find(k => normalizeStr(k) === normalizedPk);
        if (found) {
          const val = lancamento[found];
          if (val !== undefined && val !== null && String(val).trim() !== "") {
            return val;
          }
        }
      }
      return null;
    };

    const valorRaw = getVal(["Valor", "Valor(R$)", "Quantia"]) || lancamento.Valor;
    const valor = parseMonetaryValue(valorRaw);
    
    // Parse DD/MM/YYYY to Date object from "Data"
    const dataStr = getVal(["Data", "Data do Lançamento"]) || lancamento["Data"] || "";
    const dateObj = parseDateFromBR(dataStr);

    return {
      ...lancamento,
      ValorFloat: valor,
      Classificação: getVal(["Classificação", "Classificacao", "Grupo"]) || "Outros",
      Categoria: getVal(["Categoria", "Subcategoria", "Sub-categoria"]) || "Outros",
      Descrição: getVal(["Descrição", "Descricao", "Detalhamento", "Detalhe", "Item", "Serviço"]) || "Outros",
      Detalhamento: getVal(["Descrição", "Descricao", "Detalhamento", "Detalhe", "Item", "Serviço"]) || "Outros",
      Conta: getVal(["Conta", "Descrição", "Descricao", "Detalhamento", "Detalhe", "Item", "Serviço"]) || "Outros",
      DateObj: dateObj
    };
  });

  // Apply Filter based on Date Range
  if (dateRange.start || dateRange.end) {
    processedLancamentos = processedLancamentos.filter(l => {
      if (!l.DateObj) return true; // If parsing failed, keep it or discard it. Keeping it for safety.
      
      let inRange = true;
      if (dateRange.start) {
        const startD = new Date(dateRange.start); // YYYY-MM-DD
        startD.setHours(0,0,0,0);
        if (l.DateObj < startD) inRange = false;
      }
      if (dateRange.end) {
        const endD = new Date(dateRange.end);
        endD.setHours(23,59,59,999);
        if (l.DateObj > endD) inRange = false;
      }
      return inRange;
    });
  }

  // Calculate Aggregations
  const aggregatedGroups = {};
  const subgroupsByClassificacao = {};

  processedLancamentos.forEach(l => {
    // Track for Ranking
    if (!rankingContas[l.Conta]) rankingContas[l.Conta] = 0;
    rankingContas[l.Conta] += l.ValorFloat;

    // Track Services vs Courses
    if (l.Detalhamento.toLowerCase().includes("curso")) {
      cursosCount++;
      cursosTotal += l.ValorFloat;
    } else if (l.Detalhamento.toLowerCase().includes("serviço")) {
      servicosCount++;
      servicosTotal += l.ValorFloat;
    }

    const c = l.Classificação;
    const cat = l.Categoria || "Outros";
    const desc = l.Descrição || "Outros";

    if (!aggregatedGroups[c]) aggregatedGroups[c] = 0;
    aggregatedGroups[c] += l.ValorFloat;

    if (!subgroupsByClassificacao[c]) subgroupsByClassificacao[c] = {};
    if (!subgroupsByClassificacao[c][cat]) subgroupsByClassificacao[c][cat] = { total: 0, items: {} };
    subgroupsByClassificacao[c][cat].total += l.ValorFloat;

    if (!subgroupsByClassificacao[c][cat].items[desc]) subgroupsByClassificacao[c][cat].items[desc] = 0;
    subgroupsByClassificacao[c][cat].items[desc] += l.ValorFloat;
  });

  // Calculate DRE Waterfall
  let currentRunningTotal = 0;
  const dreWaterfall = dreData.map(linha => {
    const groupNameRaw = linha.Grupo;
    const isSubtotal = linha.Subtotal === "1" || linha.Subtotal === 1;
    
    let isPositive = groupNameRaw.includes("(+)");
    let isNegative = groupNameRaw.includes("(-)");
    let isEqual = groupNameRaw.includes("(=)");
    
    const cleanGroupName = groupNameRaw.replace(/^\([\+=!-]\)\s*/, '').trim();
    let value = 0;
    
    if (isSubtotal || isEqual) {
      value = currentRunningTotal;
    } else {
      value = aggregatedGroups[cleanGroupName] || 0;
      if (isPositive) currentRunningTotal += value;
      else if (isNegative) currentRunningTotal -= value;
    }

    let subgroups = [];
    if (!isSubtotal && !isEqual && subgroupsByClassificacao[cleanGroupName]) {
      subgroups = Object.keys(subgroupsByClassificacao[cleanGroupName])
        .map(cat => ({
          name: cat,
          value: subgroupsByClassificacao[cleanGroupName][cat].total,
          items: Object.keys(subgroupsByClassificacao[cleanGroupName][cat].items)
            .map(desc => ({
              name: desc,
              value: subgroupsByClassificacao[cleanGroupName][cat].items[desc]
            }))
            .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
        }))
        .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
    }

    return {
      Ordem: parseInt(linha.Ordem || "0", 10),
      NomeGrupo: cleanGroupName,
      NomeOriginal: groupNameRaw,
      IsSubtotal: isSubtotal || isEqual,
      IsPositive: isPositive,
      IsNegative: isNegative,
      Valor: value,
      Subgrupos: subgroups
    };
  });

  const getDREValue = (name) => dreWaterfall.find(r => r.NomeGrupo === name)?.Valor || 0;

  const kpis = {
    FaturamentoBruto: getDREValue("Faturamento Bruto"),
    FaturamentoLiquido: getDREValue("Faturamento Líquido"),
    LucroBruto: getDREValue("Lucro Bruto"),
    EBITDA: getDREValue("Resultado Operacional (EBIDTA)"),
    LucroLiquido: getDREValue("Lucro Líquido")
  };

  const topServices = Object.keys(rankingContas)
    .map(key => ({ name: key, value: rankingContas[key] }))
    .sort((a, b) => b.value - a.value);

  // --- NEW AGGREGATIONS FOR CHARTS ---

  // Cash Flow (Entradas vs Saidas by Date)
  const cashFlowMap = {};
  const outflowsByClass = {};
  const outflowsByDetail = {};
  const inflowsByDetail = {};
  const faturamentoByConta = {};

  processedLancamentos.forEach(l => {
    const isEntrada = l.Classificação?.toLowerCase().includes('faturamento') || l.Classificação?.toLowerCase().includes('receita');
    
    // Group by Date for Cash Flow
    const dateKey = l["Data"] || "Sem Data";
    if (!cashFlowMap[dateKey]) cashFlowMap[dateKey] = { date: dateKey, Entradas: 0, Saidas: 0, Saldo: 0 };
    
    if (isEntrada) {
      cashFlowMap[dateKey].Entradas += l.ValorFloat;
      cashFlowMap[dateKey].Saldo += l.ValorFloat;

      // Group Inflows by Detail
      let d = l.Detalhamento || "Outros";
      // Remove as palavras "venda", "serviço" e "de" para limpar o gráfico
      d = d.replace(/venda(?:s)?/ig, '')
           .replace(/servi[çc]o(?:s)?/ig, '')
           .replace(/\bde\b/ig, '')
           .trim();
           
      if (!d) d = "Outros"; // Caso a string fique vazia

      if (!inflowsByDetail[d]) inflowsByDetail[d] = 0;
      inflowsByDetail[d] += l.ValorFloat;

      if (l.Classificação === "Faturamento Bruto") {
        const conta = l.Conta || "Outros";
        if (!faturamentoByConta[conta]) faturamentoByConta[conta] = 0;
        faturamentoByConta[conta] += l.ValorFloat;
      }
    } else {
      cashFlowMap[dateKey].Saidas += l.ValorFloat;
      cashFlowMap[dateKey].Saldo -= l.ValorFloat;

      // Group Outflows by Classification
      const c = l.Classificação || "Outros";
      if (!outflowsByClass[c]) outflowsByClass[c] = 0;
      outflowsByClass[c] += l.ValorFloat;

      // Group Outflows by Detail
      const d = l.Detalhamento || "Outros";
      if (!outflowsByDetail[d]) outflowsByDetail[d] = 0;
      outflowsByDetail[d] += l.ValorFloat;
    }
  });

  const cashFlowData = Object.values(cashFlowMap).sort((a, b) => {
    const dateA = parseDateFromBR(a.date);
    const dateB = parseDateFromBR(b.date);
    if(dateA && dateB) return dateA - dateB;
    return 0;
  });

  const outflowsByClassData = Object.keys(outflowsByClass)
    .map(key => ({ name: key, value: outflowsByClass[key] }))
    .sort((a, b) => b.value - a.value);

  const outflowsByDetailData = Object.keys(outflowsByDetail)
    .map(key => ({ name: key, value: outflowsByDetail[key] }))
    .sort((a, b) => b.value - a.value);

  const inflowsByDetailData = Object.keys(inflowsByDetail)
    .map(key => ({ name: key, value: inflowsByDetail[key] }))
    .sort((a, b) => b.value - a.value);

  const faturamentoByContaSorted = Object.keys(faturamentoByConta)
    .map(key => ({ name: key, value: faturamentoByConta[key] }))
    .sort((a, b) => b.value - a.value);

  let faturamentoByContaData = [];
  if (faturamentoByContaSorted.length > 10) {
    faturamentoByContaData = faturamentoByContaSorted.slice(0, 10);
    const outrosTotal = faturamentoByContaSorted.slice(10).reduce((acc, curr) => acc + curr.value, 0);
    if (outrosTotal > 0) {
      faturamentoByContaData.push({ name: 'Outros', value: outrosTotal });
    }
  } else {
    faturamentoByContaData = faturamentoByContaSorted;
  }

  return {
    kpis,
    dreWaterfall,
    cursosVsServicos: {
      cursos: { count: cursosCount, total: cursosTotal },
      servicos: { count: servicosCount, total: servicosTotal }
    },
    topServices,
    rawLancamentos: processedLancamentos,
    cashFlowData,
    outflowsByClassData,
    outflowsByDetailData,
    inflowsByDetailData,
    faturamentoByContaData
  };
};
