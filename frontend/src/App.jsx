import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { FavoritesProvider } from './lib/favorites'
import BrowsePage from './pages/BrowsePage'
import DetailPage from './pages/DetailPage'
import FavoritesPage from './pages/FavoritesPage'

// 개발용 화면이라 배포 빌드에는 넣지 않는다.
const ApiGuidePage = import.meta.env.DEV ? lazy(() => import('./pages/ApiGuidePage')) : null
const BackendDataPage = import.meta.env.DEV ? lazy(() => import('./pages/BackendDataPage')) : null

function App() {
  return (
    <FavoritesProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<BrowsePage />} />
            <Route path="favorites" element={<FavoritesPage />} />
            <Route path="place/:contentid" element={<DetailPage />} />
            {BackendDataPage && (
              <Route
                path="backend-data"
                element={
                  <Suspense fallback={null}>
                    <BackendDataPage />
                  </Suspense>
                }
              />
            )}
            {ApiGuidePage && (
              <Route
                path="api-guide"
                element={
                  <Suspense fallback={null}>
                    <ApiGuidePage />
                  </Suspense>
                }
              />
            )}
            <Route path="*" element={<BrowsePage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </FavoritesProvider>
  )
}

export default App
