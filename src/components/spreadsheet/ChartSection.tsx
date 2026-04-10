"use client"

import { ChartConfig, ChartType } from "@/lib/spreadsheet-engine";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  AreaChart,
  Area,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell
} from "recharts";

interface ChartSectionProps {
  charts: ChartConfig[];
  onRemove: (id: string) => void;
}

const COLORS = ['#16a34a', '#2563eb', '#dc2626', '#ca8a04', '#7c3aed', '#db2777'];

export function ChartSection({ charts, onRemove }: ChartSectionProps) {
  if (charts.length === 0) return null;

  const renderChart = (chart: ChartConfig) => {
    const keys = chart.data.length > 0 ? Object.keys(chart.data[0]).filter(k => k !== 'name') : [];

    switch (chart.type) {
      case 'bar':
        return (
          <BarChart data={chart.data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            {keys.map((k, i) => <Bar key={k} dataKey={k} fill={COLORS[i % COLORS.length]} />)}
          </BarChart>
        );
      case 'line':
        return (
          <LineChart data={chart.data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            {keys.map((k, i) => <Line key={k} type="monotone" dataKey={k} stroke={COLORS[i % COLORS.length]} />)}
          </LineChart>
        );
      case 'area':
        return (
          <AreaChart data={chart.data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            {keys.map((k, i) => <Area key={k} type="monotone" dataKey={k} fill={COLORS[i % COLORS.length]} stroke={COLORS[i % COLORS.length]} />)}
          </AreaChart>
        );
      case 'pie':
        const pieData = chart.data.map(d => ({ name: d.name, value: d[keys[0]] || 0 }));
        return (
          <PieChart>
            <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} fill="#8884d8" label>
              {pieData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        );
      case 'scatter':
        return (
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" dataKey="name" name="Value" />
            <YAxis type="number" dataKey={keys[0]} name="Metric" />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} />
            <Legend />
            <Scatter name={chart.title} data={chart.data} fill="#16a34a" />
          </ScatterChart>
        );
      default:
        return null;
    }
  };

  return (
    <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-t bg-muted/10">
      {charts.map((chart) => (
        <Card key={chart.id} className="shadow-md">
          <CardHeader className="flex flex-row items-center justify-between py-2 px-4 space-y-0 border-b">
            <div className="flex flex-col">
              <CardTitle className="text-sm font-bold">{chart.title}</CardTitle>
              <span className="text-[10px] text-muted-foreground uppercase tracking-widest">{chart.range}</span>
            </div>
            <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full hover:bg-destructive/10 hover:text-destructive" onClick={() => onRemove(chart.id)}>
              <X className="h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent className="p-4 h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              {renderChart(chart) || <div>Unsupported Chart Type</div>}
            </ResponsiveContainer>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
