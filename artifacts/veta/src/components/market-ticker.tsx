import { useListMarketData, useGetCoinMarketData } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, Activity } from "lucide-react";
import { useState } from "react";
import { LineChart, Line, ResponsiveContainer, YAxis, Tooltip, CartesianGrid, XAxis } from "recharts";

export function MarketTicker() {
  const { data: coins, isLoading } = useListMarketData();
  const [selectedCoinId, setSelectedCoinId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="flex gap-4 overflow-hidden py-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-16 w-48 shrink-0 rounded-lg" />
        ))}
      </div>
    );
  }

  const marqueeCoins = coins ? [...coins, ...coins] : [];

  return (
    <>
      <div className="w-full overflow-hidden pb-4 group [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
        <div className="flex gap-4 w-max animate-marquee group-hover:[animation-play-state:paused]">
          {marqueeCoins.map((coin, i) => (
            <Card
              key={`${coin.id}-${i}`}
              className="shrink-0 w-48 cursor-pointer hover:border-primary/50 transition-colors bg-card/50 backdrop-blur-sm"
              onClick={() => setSelectedCoinId(coin.id)}
            >
              <CardContent className="p-3">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <img src={coin.image} alt={coin.name} className="w-5 h-5 rounded-full" />
                    <span className="font-semibold text-sm">{coin.symbol.toUpperCase()}</span>
                  </div>
                  <span className={`text-xs font-medium flex items-center gap-1 ${
                    (coin.priceChangePercentage24h || 0) >= 0 ? 'text-green-500' : 'text-red-500'
                  }`}>
                    {(coin.priceChangePercentage24h || 0) >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {Math.abs(coin.priceChangePercentage24h || 0).toFixed(2)}%
                  </span>
                </div>
                <div className="text-lg font-bold font-mono">
                  ${coin.currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Dialog open={!!selectedCoinId} onOpenChange={(open) => !open && setSelectedCoinId(null)}>
        <DialogContent className="sm:max-w-[600px]">
          {selectedCoinId && <CoinDetail id={selectedCoinId} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function CoinDetail({ id }: { id: string }) {
  const { data: coin, isLoading } = useGetCoinMarketData(id, { query: { enabled: !!id, queryKey: ['coin', id] } });

  if (isLoading || !coin) {
    return <div className="p-8 flex justify-center"><Activity className="w-8 h-8 animate-pulse text-muted-foreground" /></div>;
  }

  const chartData = coin.sparkline7d.map((price, i) => ({ index: i, price }));
  const isPositive = (coin.priceChangePercentage24h || 0) >= 0;
  const lineColor = isPositive ? "hsl(var(--chart-2))" : "hsl(var(--chart-1))";

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-3 text-xl">
          <img src={coin.image} alt={coin.name} className="w-8 h-8 rounded-full" />
          {coin.name} <span className="text-muted-foreground text-sm font-normal">{coin.symbol.toUpperCase()}</span>
        </DialogTitle>
      </DialogHeader>
      <div className="mt-6 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-sm text-muted-foreground mb-1">Current Price</div>
            <div className="text-4xl font-bold font-mono">
              ${coin.currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}
            </div>
          </div>
          <div className={`flex items-center gap-1 text-lg font-medium ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
            {isPositive ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
            {Math.abs(coin.priceChangePercentage24h || 0).toFixed(2)}%
          </div>
        </div>

        <div className="h-[220px] w-full border border-border rounded-lg p-4 bg-muted/10">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="index" hide />
              <YAxis domain={['auto', 'auto']} hide />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                labelFormatter={() => ""}
                formatter={(value: number) => [
                  `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`,
                  "Price",
                ]}
              />
              <Line
                type="monotone"
                dataKey="price"
                stroke={lineColor}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5, stroke: lineColor, strokeWidth: 2, fill: "hsl(var(--background))" }}
                isAnimationActive={true}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Market Cap</div>
            <div className="font-mono text-sm">${(coin.marketCap / 1e9).toFixed(2)}B</div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">24h Vol</div>
            <div className="font-mono text-sm">${(coin.totalVolume / 1e9).toFixed(2)}B</div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">24h High</div>
            <div className="font-mono text-sm">${coin.high24h?.toLocaleString(undefined, { maximumFractionDigits: 4 })}</div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">24h Low</div>
            <div className="font-mono text-sm">${coin.low24h?.toLocaleString(undefined, { maximumFractionDigits: 4 })}</div>
          </div>
        </div>
      </div>
    </>
  );
}
