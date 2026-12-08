import type { EChartsOption } from 'echarts';
import { fmtNum } from './chart-options';

/** Cores de eixo, texto e tooltip de cada tema. */
export interface ChartPalette { text: string; muted: string; axis: string; split: string; tooltip: string; tooltipText: string; label: string }

export const CHART_PALETTES: Record<'light' | 'dark', ChartPalette> = {
  light: { text: '#262c37', muted: '#5f6b7c', axis: '#e3e8ef', split: '#f0f3f7', tooltip: '#1A202C', tooltipText: '#F8FAFC', label: '#3b4452' },
  dark: { text: '#e6ebf2', muted: '#9aa6b6', axis: '#2a323d', split: '#212831', tooltip: '#0b0f14', tooltipText: '#e6ebf2', label: '#c9d2de' },
};

export interface CompareSeries { name: string; data: (number | null)[]; color: string }

const FONT = 'Figtree, Inter, sans-serif';

/**
 * Barras dos dois anos lado a lado (como no relatório de indicadores), com o valor em cima de cada
 * barra. `horizontal` deita as barras para rótulos longos (ex.: motivos de encerramento).
 */
export function compareBarOption(labels: string[], series: CompareSeries[], palette: ChartPalette, horizontal = false): EChartsOption {
  const axisLabel = { color: palette.muted, fontSize: 11, fontFamily: FONT };
  const category = {
    type: 'category' as const, data: labels, axisTick: { show: false }, axisLine: { lineStyle: { color: palette.axis } },
    axisLabel: { ...axisLabel, interval: 0, ...(horizontal ? { width: 150, overflow: 'truncate' as const } : { hideOverlap: false }) },
  };
  const value = {
    type: 'value' as const, minInterval: 1, axisLabel: { ...axisLabel, formatter: (n: number) => fmtNum(n) },
    splitLine: { lineStyle: { color: palette.split } },
  };
  return {
    textStyle: { fontFamily: FONT },
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: palette.tooltip, borderColor: 'transparent',
      textStyle: { color: palette.tooltipText, fontFamily: FONT, fontSize: 12 },
      valueFormatter: (n: unknown) => (n === null || n === undefined || n === '-' ? '—' : fmtNum(Number(n))),
    },
    legend: { top: 0, right: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 10, textStyle: { color: palette.muted, fontFamily: FONT, fontSize: 11.5 } },
    grid: { left: 4, right: horizontal ? 36 : 8, top: 34, bottom: 4, containLabel: true },
    xAxis: horizontal ? value : category,
    yAxis: horizontal ? { ...category, inverse: true } : value,
    series: series.map(item => ({
      name: item.name, type: 'bar', data: item.data, barMaxWidth: horizontal ? 14 : 22, barGap: '18%',
      itemStyle: { color: item.color, borderRadius: horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0] },
      label: { show: true, position: horizontal ? 'right' : 'top', color: palette.label, fontSize: 10, fontFamily: FONT, formatter: (p: any) => (p.value ? fmtNum(p.value) : '') },
    })),
  };
}
