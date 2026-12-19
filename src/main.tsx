import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { WorkspaceProvider } from "./lib/store";
import App from "./App";
import "./index.css";
import "./design.css";
import "./editorial.css";
import { MotionConfig } from "framer-motion";
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      <WorkspaceProvider>
        <MotionConfig reducedMotion="user">
          <App />
        </MotionConfig>
      </WorkspaceProvider>
    </HashRouter>
  </React.StrictMode>,
);

import "./signature.css";
import './operations.css';
if(import.meta.env.PROD && 'serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.warn));}

import "./intelligence.css";
