import { LiveProvider } from "./live/Session";
import Auth from "./live/Auth";
import Live from "./live/Live";
import CommandCenter from "./live/CommandCenter";
import Intelligence from "./pages/Intelligence";
import CatalogTools from "./pages/CatalogTools";
import { Admin, POS, Warehouse } from "./pages/Operations";
import ThemeToggle from "./components/ThemeToggle";
import { Routes, Route, Navigate } from "react-router-dom";
import Shell from "./components/Shell";
import { Landing, Login, Setup } from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import Sales from "./pages/Sales";
import { Customers, Udhaaro } from "./pages/Customers";
import SmartBuy from "./pages/SmartBuy";
import Invoices from "./pages/Invoices";
import { Forecast, Analytics } from "./pages/Insights";
import Assistant from "./pages/Assistant";
import Settings from "./pages/Settings";
import { Toasts } from "./components/ui";
export default function App() {
  return (
    <LiveProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Auth />} />
        <Route path="/register" element={<Auth creating />} />
        <Route path="/setup" element={<Auth creating />} />
        <Route path="/live/*" element={<Live key="retailer"/>} />
        <Route path="/platform-admin/*" element={<CommandCenter/>} />
        <Route path="/app" element={<Shell />}>
          <Route index element={<Dashboard />} />
          <Route path="admin" element={<Admin/>}/><Route path="pos" element={<POS/>}/><Route path="warehouse" element={<Warehouse/>}/>
          <Route path="catalog" element={<CatalogTools />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="products" element={<Inventory />} />
          <Route path="sales" element={<Sales />} />
          <Route path="customers" element={<Customers />} />
          <Route path="udhaaro" element={<Udhaaro />} />
          <Route path="smartbuy" element={<SmartBuy />} />
          <Route path="invoices" element={<Invoices />} />
          <Route path="intelligence" element={<Intelligence />} />
          <Route path="forecast" element={<Forecast />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="assistant" element={<Assistant />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toasts />
      <ThemeToggle />
    </LiveProvider>
  );
}
