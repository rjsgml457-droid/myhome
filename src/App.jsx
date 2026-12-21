import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { FavoritesProvider } from './lib/favorites'
import BrowsePage from './pages/BrowsePage'
import DetailPage from './pages/DetailPage'
import FavoritesPage from './pages/FavoritesPage'

function App() {
  return (
    <FavoritesProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<BrowsePage />} />
            <Route path="favorites" element={<FavoritesPage />} />
            <Route path="place/:contentid" element={<DetailPage />} />
            <Route path="*" element={<BrowsePage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </FavoritesProvider>
  )
}

export default App
