import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import OrderPlacement from "./pages/OrderPlacement";
import KitchenView from "./pages/KitchenView";
import MenuManagement from "./pages/MenuManagement"; // จะสร้างในอนาคต
import TableManagement from "./pages/TableManagement"; // จะสร้างในอนาคต
import BillManagement from "./pages/BillManagement"; // จะสร้างในอนาคต
import SalesReport from './pages/SalesReport';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-100">
        <nav className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-4 shadow-md">
          <div className="container mx-auto flex justify-between items-center">
            <Link to="/" className="text-2xl font-bold tracking-wider">
              Restaurant POS
            </Link>
            <div className="space-x-4">
              <Link to="/" className="hover:text-blue-200">
                แดชบอร์ด
              </Link>
              <Link to="/kitchen" className="hover:text-blue-200">
                หน้าจอครัว
              </Link>
              {/* สำหรับ Admin จะมีลิงก์เพิ่มเติม */}
              <Link to="/admin/menu" className="hover:text-blue-200">
                จัดการเมนู
              </Link>
              <Link to="/admin/tables" className="hover:text-blue-200">
                จัดการโต๊ะ
              </Link>
              <Link to="/reports/sales" className="hover:text-blue-200">
                รายงาน
              </Link>
              
            </div>
          </div>
        </nav>

        <main className="container mx-auto p-4 mt-4">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/order/:tableId" element={<OrderPlacement />} />
            <Route path="/kitchen" element={<KitchenView />} />
            <Route path="/admin/menu" element={<MenuManagement />} />
            <Route path="/admin/tables" element={<TableManagement />} />
            <Route path="/bill/:orderId" element={<BillManagement />} />
            <Route path="/reports/sales" element={<SalesReport />} />
            {/* เพิ่ม routes สำหรับ Login, Register และอื่นๆ ในอนาคต */}
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
