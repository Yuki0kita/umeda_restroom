import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createTheme, IntlProvider, ThemeProvider } from 'smarthr-ui'
import 'smarthr-ui/smarthr-ui.css'
import { App } from './App'
import './styles.css'

const theme = createTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <IntlProvider locale="ja">
        <App />
      </IntlProvider>
    </ThemeProvider>
  </StrictMode>,
)
