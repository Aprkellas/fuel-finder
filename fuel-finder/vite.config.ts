import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function proxyEntry(target: string, rewritePath: string) {
  return {
    target,
    changeOrigin: true,
    secure: false,
    rewrite: () => rewritePath,
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/fuel/asda': proxyEntry('https://storelocator.asda.com', '/fuel_prices_data.json'),
      '/api/fuel/bp': proxyEntry('https://www.bp.com', '/en_gb/united-kingdom/home/fuelprices/fuel_prices_data.json'),
      '/api/fuel/morrisons': proxyEntry('https://www.morrisons.com', '/fuel-prices/fuel.json'),
      '/api/fuel/tesco': proxyEntry('https://www.tesco.com', '/fuel_prices/fuel_prices_data.json'),
      '/api/fuel/sainsburys': proxyEntry('https://api.sainsburys.co.uk', '/v1/exports/latest/fuel_prices_data.json'),
      '/api/fuel/mfg': proxyEntry('https://fuel.motorfuelgroup.com', '/fuel_prices_data.json'),
      '/api/fuel/sgn': proxyEntry('https://www.sgnretail.uk', '/files/data/SGN_daily_fuel_prices.json'),
      '/api/fuel/rontec': proxyEntry('https://www.rontec-servicestations.co.uk', '/fuel-prices/data/fuel_prices_data.json'),
      '/api/fuel/jet': proxyEntry('https://jetlocal.co.uk', '/fuel_prices_data.json'),
      '/api/fuel/esso': proxyEntry('https://fuelprices.esso.co.uk', '/latestdata.json'),
    },
  },
})
