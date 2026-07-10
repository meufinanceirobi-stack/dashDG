import { fetchRawData, processData } from './src/lib/dataProcessor.js';

async function test() {
  const raw = await fetchRawData();
  const processed = processData(raw);
  const categories = new Set(processed.rawLancamentos.map(l => l.Categoria));
  const descricoes = new Set(processed.rawLancamentos.map(l => l.Descrição));
  console.log("Categorias:", Array.from(categories));
  console.log("Descricoes:", Array.from(descricoes).slice(0, 10)); // Just 10 to not flood
}

test();
