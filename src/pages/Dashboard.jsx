// restaurant-frontend/src/pages/Dashboard.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import apiClient from "../apiClient";

function Dashboard() {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchTables();
    // อาจจะตั้ง interval ให้ refresh ทุกๆ X วินาที
    const interval = setInterval(fetchTables, 10000); // refresh ทุก 10 วินาที
    return () => clearInterval(interval);
  }, []);

  const fetchTables = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get("/tables");
      setTables(response.data);
      setError(null);
    } catch (err) {
      console.error("Error fetching tables:", err);
      setError("ไม่สามารถโหลดข้อมูลโต๊ะได้");
    } finally {
      setLoading(false);
    }
  };

  const handleTableClick = (table) => {
    // ถ้าโต๊ะมีออเดอร์อยู่แล้ว ให้ไปหน้า BillManagement
    if (table.current_order) {
      navigate(`/bill/${table.current_order.id}`);
    } else {
      // ถ้าโต๊ะว่าง ให้ไปหน้า OrderPlacement เพื่อสั่งอาหาร
      navigate(`/order/${table.id}`);
    }
  };

  const getTableStatusClass = (status) => {
    switch (status) {
      case "available":
        return "bg-green-500 hover:bg-green-600";
      case "occupied":
        return "bg-red-500 hover:bg-red-600";
      case "reserved":
        return "bg-yellow-500 hover:bg-yellow-600";
      case "cleaning":
        return "bg-blue-500 hover:bg-blue-600";
      default:
        return "bg-gray-400";
    }
  };

  if (loading && tables.length === 0)
    return (
      <div className="text-center text-xl p-8">กำลังโหลดข้อมูลโต๊ะ...</div>
    );
  if (error)
    return <div className="text-center text-xl text-red-600 p-8">{error}</div>;

  return (
    <div className="p-4">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">สถานะโต๊ะ</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {tables.map((table) => (
          <div
            key={table.id}
            className={`rounded-lg shadow-md p-6 cursor-pointer transform transition duration-200 hover:scale-105 ${getTableStatusClass(
              table.status
            )} text-white`}
            onClick={() => handleTableClick(table)}
          >
            <h2 className="text-2xl font-semibold mb-2">{table.name}</h2>
            <p className="text-lg">ความจุ: {table.capacity} ท่าน</p>
            <p className="text-lg capitalize">
              สถานะ:{" "}
              {table.status === "available"
                ? "ว่าง"
                : table.status === "occupied"
                ? "ไม่ว่าง"
                : table.status === "reserved"
                ? "จอง"
                : "ทำความสะอาด"}
            </p>
            {table.current_order && (
              <p className="text-sm mt-2">
                Order ID: {table.current_order.id} | ยอดรวม:{" "}
                {parseFloat(table.current_order.total_amount).toFixed(2)} บาท
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default Dashboard;
