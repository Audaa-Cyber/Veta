import { Router, type IRouter } from "express";
import {
  ListMarketDataQueryParams,
  ListMarketDataResponse,
  GetCoinMarketDataParams,
  GetCoinMarketDataResponse,
} from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

interface CoinGeckoMarket {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number | null;
  price_change_percentage_24h: number | null;
  total_volume: number;
  high_24h: number | null;
  low_24h: number | null;
  circulating_supply: number | null;
  ath: number | null;
  sparkline_in_7d?: { price: number[] };
}

router.get("/market-data", async (req, res): Promise<void> => {
  const query = ListMarketDataQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const limit = query.data.limit ?? 12;
  const PINNED_IDS = ["mantle"];

  try {
    const [topResponse, pinnedResponse] = await Promise.all([
      fetch(
        `${COINGECKO_BASE}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${limit}&page=1&sparkline=false`,
      ),
      fetch(
        `${COINGECKO_BASE}/coins/markets?vs_currency=usd&ids=${PINNED_IDS.join(",")}&sparkline=false`,
      ),
    ]);

    if (!topResponse.ok) {
      throw new Error(`CoinGecko responded with ${topResponse.status}`);
    }

    const topCoins = (await topResponse.json()) as CoinGeckoMarket[];
    const pinnedCoins = pinnedResponse.ok
      ? ((await pinnedResponse.json()) as CoinGeckoMarket[])
      : [];

    const seen = new Set(topCoins.map((coin) => coin.id));
    const coins = [
      ...topCoins,
      ...pinnedCoins.filter((coin) => !seen.has(coin.id)),
    ];

    const data = coins.map((coin) => ({
      id: coin.id,
      symbol: coin.symbol,
      name: coin.name,
      image: coin.image,
      currentPrice: coin.current_price,
      marketCap: coin.market_cap,
      marketCapRank: coin.market_cap_rank,
      priceChangePercentage24h: coin.price_change_percentage_24h,
      totalVolume: coin.total_volume,
    }));

    res.json(ListMarketDataResponse.parse(data));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch market data from CoinGecko");
    res.status(502).json({ error: "Failed to fetch live market data" });
  }
});

router.get("/market-data/:id", async (req, res): Promise<void> => {
  const params = GetCoinMarketDataParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  try {
    const response = await fetch(
      `${COINGECKO_BASE}/coins/markets?vs_currency=usd&ids=${encodeURIComponent(params.data.id)}&sparkline=true`,
    );

    if (!response.ok) {
      throw new Error(`CoinGecko responded with ${response.status}`);
    }

    const coins = (await response.json()) as CoinGeckoMarket[];
    const coin = coins[0];

    if (!coin) {
      res.status(404).json({ error: "Coin not found" });
      return;
    }

    const data = {
      id: coin.id,
      symbol: coin.symbol,
      name: coin.name,
      image: coin.image,
      currentPrice: coin.current_price,
      marketCap: coin.market_cap,
      marketCapRank: coin.market_cap_rank,
      priceChangePercentage24h: coin.price_change_percentage_24h,
      totalVolume: coin.total_volume,
      high24h: coin.high_24h,
      low24h: coin.low_24h,
      circulatingSupply: coin.circulating_supply,
      ath: coin.ath,
      sparkline7d: coin.sparkline_in_7d?.price ?? [],
    };

    res.json(GetCoinMarketDataResponse.parse(data));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch coin detail from CoinGecko");
    res.status(502).json({ error: "Failed to fetch live market data" });
  }
});

export default router;
