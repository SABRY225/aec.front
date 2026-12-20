import React from 'react'
import ReactDOM from 'react-dom/client'
import ReactGA from 'react-ga4'
import App from './App.jsx'
import './index.css'

ReactGA.initialize(import.meta.env.VITE_GA_MEASUREMENT_ID)

// Capture CRM affiliate referral code (?ref=...) and persist in localStorage
try {
  const params = new URLSearchParams(window.location.search);
  const refCode = params.get('ref');
  if (refCode && refCode.trim()) {
    localStorage.setItem('aec_affiliate_ref', refCode.trim());
  }
} catch {
  // ignore storage errors
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)