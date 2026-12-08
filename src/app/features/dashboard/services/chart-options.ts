import type { EChartsOption } from 'echarts';

/** Estilos e construtores de gráficos (mesmo padrão do dashprocess). */
export const TT = { backgroundColor: '#1A202C', borderColor: 'transparent', textStyle: { color: '#F8FAFC', fontFamily: 'Inter', fontSize: 12 } };
export const AX = {
  axisLine: { lineStyle: { color: '#E5E9F0' } }, axisTick: { show: false },
  axisLabel: { color: '#94A3B8', fontSize: 11, fontFamily: 'Inter' }, splitLine: { lineStyle: { color: '#F1F5F9' } },
};
export const LEG = { textStyle: { fontFamily: 'Inter', fontSize: 11.5, color: '#64748B' }, itemWidth: 10, itemHeight: 10, icon: 'roundRect' };
export const GRID = { left: 8, right: 8, top: 32, bottom: 8, containLabel: true };

export const fmtNum = (value: number | null | undefined) => Number(value || 0).toLocaleString('pt-BR');
export const fmtPct = (value: number, digits = 0) => `${(Number(value || 0) * 100).toLocaleString('pt-BR', { maximumFractionDigits: digits })}%`;

export interface ChartItem { name: string; value: number; color: string; }

/** Rosca com o total no centro. */
export function donutOption(items: ChartItem[], center = ''): EChartsOption {
  return {
    tooltip: { ...TT, trigger: 'item', formatter: (p: any) => `${p.name}<br/><b>${fmtNum(p.value)}</b> (${p.percent}%)` },
    title: center ? { text: center, left: 'center', top: 'center', textStyle: { fontFamily: 'Inter', fontSize: 18, fontWeight: 700, color: '#1A202C' } } : undefined,
    series: [{
      type: 'pie', radius: ['56%', '78%'], center: ['50%', '50%'], avoidLabelOverlap: true,
      data: items.map(item => ({ name: item.name, value: item.value, itemStyle: { color: item.color } })),
      label: { show: false }, emphasis: { scale: true, scaleSize: 4 }, itemStyle: { borderWidth: 2, borderColor: '#fff' },
    }],
  };
}

/** Barras verticais coloridas por item. */
export function barOption(items: ChartItem[]): EChartsOption {
  return {
    tooltip: { ...TT, trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (params: any) => { const p = params[0]; return `${p.name}<br/><b>${fmtNum(p.value)}</b>`; } },
    grid: { left: 8, right: 8, top: 16, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: items.map(item => item.name), ...AX, splitLine: { show: false }, axisLabel: { ...AX.axisLabel, interval: 0, fontSize: 10.5 } },
    yAxis: { type: 'value', ...AX, minInterval: 1, axisLabel: { ...AX.axisLabel, formatter: (value: number) => value >= 1000 ? `${Math.round(value / 100) / 10} mil` : String(value) } },
    series: [{ type: 'bar', barMaxWidth: 34, data: items.map(item => ({ value: item.value, itemStyle: { color: item.color, borderRadius: [4, 4, 0, 0] } })) }],
  };
}

/** Barras agrupadas: total × parte (ex.: turmas cadastradas × em andamento). */
export function groupedBarOption(labels: string[], series: { name: string; data: number[]; color: string }[]): EChartsOption {
  return {
    tooltip: { ...TT, trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { ...LEG, top: 0 },
    grid: GRID,
    xAxis: { type: 'category', data: labels, ...AX, splitLine: { show: false }, axisLabel: { ...AX.axisLabel, interval: 0 } },
    yAxis: { type: 'value', ...AX, minInterval: 1 },
    series: series.map(item => ({ name: item.name, type: 'bar', data: item.data, barMaxWidth: 22, itemStyle: { color: item.color, borderRadius: [4, 4, 0, 0] } })),
  };
}
