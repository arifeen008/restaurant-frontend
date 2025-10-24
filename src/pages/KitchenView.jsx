// restaurant-frontend/src/pages/KitchenView.jsx
import React, { useState, useEffect } from "react";
import apiClient from "../apiClient";

function KitchenView() {
  const [activeOrders, setActiveOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchActiveOrders();
    const interval = setInterval(fetchActiveOrders, 5000); // refresh ทุก 5 วินาที
    return () => clearInterval(interval);
  }, []);

  const fetchActiveOrders = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get("/kitchen/active-items");
      setActiveOrders(response.data);
      setError(null);
    } catch (err) {
      console.error("Error fetching active orders:", err);
      setError("ไม่สามารถโหลดข้อมูลออเดอร์ในครัวได้");
    } finally {
      setLoading(false);
    }
  };

  const updateItemStatus = async (orderItemId, newStatus) => {
    try {
      await apiClient.patch(`/kitchen/order-items/${orderItemId}/status`, {
        status: newStatus,
      });
      fetchActiveOrders(); // รีโหลดข้อมูลหลังอัปเดต
    } catch (err) {
      console.error("Error updating item status:", err);
      setError("ไม่สามารถอัปเดตสถานะรายการอาหารได้");
    }
  };

  const getStatusColorClass = (status) => {
    switch (status) {
      case "pending":
        return "bg-red-200 text-red-800";
      case "cooking":
        return "bg-yellow-200 text-yellow-800";
      case "ready":
        return "bg-green-200 text-green-800";
      case "served":
        return "bg-blue-200 text-blue-800";
      default:
        return "bg-gray-200 text-gray-800";
    }
  };

  if (loading && activeOrders.length === 0)
    return (
      <div className="text-center text-xl p-8">กำลังโหลดรายการอาหาร...</div>
    );
  if (error)
    return <div className="text-center text-xl text-red-600 p-8">{error}</div>;

  return (
    <div className="p-4">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">หน้าจอครัว</h1>

      {activeOrders.length === 0 ? (
        <div className="text-center text-gray-600 text-xl p-10 bg-white rounded-lg shadow-md">
          ไม่มีรายการอาหารที่กำลังดำเนินการ
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {activeOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-200"
            >
              <div className="bg-blue-600 text-white p-4 flex justify-between items-center">
                <h2 className="text-xl font-semibold">
                  โต๊ะ: {order.table.name}
                </h2>
                <span className="text-sm">
                  สั่งเมื่อ: {new Date(order.created_at).toLocaleTimeString()}
                </span>
              </div>
              <div className="p-4">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between items-center bg-gray-50 p-3 rounded-md mb-3 last:mb-0 border border-gray-100"
                  >
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">
                        {item.menu_item.name} x {item.quantity}
                      </h3>
                      {item.notes && (
                        <p className="text-sm text-gray-600 mt-1">
                          หมายเหตุ: {item.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end space-y-1">
                      <span
                        className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColorClass(
                          item.status
                        )} capitalize`}
                      >
                        {item.status === "pending"
                          ? "รอทำ"
                          : item.status === "cooking"
                          ? "กำลังทำ"
                          : item.status === "ready"
                          ? "เสร็จแล้ว"
                          : "เสิร์ฟแล้ว"}
                      </span>
                      <div className="flex space-x-1 mt-2">
                        {item.status !== "cooking" && (
                          <button
                            onClick={() => updateItemStatus(item.id, "cooking")}
                            className="bg-yellow-500 hover:bg-yellow-600 text-white text-xs px-3 py-1 rounded"
                          >
                            เริ่มทำ
                          </button>
                        )}
                        {item.status !== "ready" &&
                          item.status !== "served" && (
                            <button
                              onClick={() => updateItemStatus(item.id, "ready")}
                              className="bg-green-500 hover:bg-green-600 text-white text-xs px-3 py-1 rounded"
                            >
                              เสร็จแล้ว
                            </button>
                          )}
                        {/* (อาจจะมีปุ่มสำหรับยกเลิกรายการอาหารสำหรับครัว) */}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-4 bg-gray-100 border-t border-gray-200 text-right text-gray-700">
                <span className="font-semibold">Order ID: {order.id}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default KitchenView;
