import React, { useState, useEffect } from "react";
import apiClient from "../apiClient";
import Swal from "sweetalert2";
function KitchenView() {
  const [activeOrders, setActiveOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchActiveOrders();
    // Refresh ทุก 5 วินาทีเหมือนเดิม
    const interval = setInterval(fetchActiveOrders, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchActiveOrders = async () => {
    try {
      const response = await apiClient.get("/kitchen/active-items");
      setActiveOrders(response.data);
      setError(null);
    } catch (err) {
      console.error("Error fetching active orders:", err);
      // หากการโหลดล้มเหลว (เช่น API ดับ) ให้แสดง Error
      setError("ไม่สามารถโหลดข้อมูลออเดอร์ในครัวได้");
    } finally {
      // เมื่อโหลดเสร็จ (ไม่ว่าจะครั้งแรกหรือรีเฟรช)
      // ให้ตั้งค่า loading เป็น false เสมอ
      setLoading(false);
    }
  };

  /**
   * อัปเดตสถานะอาหาร (เริ่มทำ, เสร็จแล้ว)
   */
  const updateItemStatus = async (orderItemId, newStatus) => {
    try {
      await apiClient.patch(`/kitchen/order-items/${orderItemId}/status`, {
        status: newStatus,
      });
      fetchActiveOrders(); // รีโหลดข้อมูลทันทีหลังอัปเดต
    } catch (err) {
      console.error("Error updating item status:", err);
      setError("ไม่สามารถอัปเดตสถานะรายการอาหารได้");
    }
  };

  /**
   * (ใหม่) ฟังก์ชันสำหรับยกเลิกรายการอาหาร
   */
  const handleCancelItem = async (item) => {
    // Confirm (Cancel Item)
    Swal.fire({
      title: "ยกเลิกรายการนี้?",
      text: `คุณแน่ใจหรือไม่ที่จะ "ยกเลิก" รายการ "${item.menu_item.name} x ${item.quantity}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "ใช่, ยกเลิก",
      cancelButtonText: "ไม่",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await apiClient.delete(`/order-items/${item.id}`);
          // Alert (Success) - ใช้แบบ Toast เล็กๆ
          Swal.fire({
            title: "ยกเลิกรายการสำเร็จ!",
            icon: "success",
            toast: true,
            position: "top-end",
            timer: 2000,
            showConfirmButton: false,
          });
          fetchActiveOrders(); // รีโหลดข้อมูลทันทีหลังลบ
        } catch (err) {
          console.error("Error cancelling item:", err);
          // Alert (Error)
          Swal.fire({
            title: "เกิดข้อผิดพลาด!",
            text: err.response?.data?.message || "ไม่สามารถยกเลิกรายการได้",
            icon: "error",
          });
        }
      }
    });
  };

  const getStatusColorClass = (status) => {
    switch (status) {
      case "pending":
        return "bg-red-200 text-red-800";
      case "cooking":
        return "bg-yellow-200 text-yellow-800";
      case "ready":
        return "bg-green-200 text-green-800";
      default:
        return "bg-gray-200 text-gray-800";
    }
  };

  // *** นี่คือจุดที่แก้ไข ***
  // เราจะแสดง "กำลังโหลด..." เฉพาะเมื่อ loading เป็น true
  // และยังไม่มีออเดอร์แสดงอยู่เลย (เช่น ตอนเปิดหน้าครั้งแรก)
  if (loading && activeOrders.length === 0) {
    return (
      <div className="text-center text-xl p-8">กำลังโหลดรายการอาหาร...</div>
    );
  }

  // แสดง Error หาก API มีปัญหา
  if (error) {
    return <div className="text-center text-xl text-red-600 p-8">{error}</div>;
  }

  return (
    <div className="p-4">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">หน้าจอครัว</h1>

      {/* ถ้าไม่มีออเดอร์เลย (และไม่ได้กำลังโหลด) */}
      {!loading && activeOrders.length === 0 ? (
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
                    className="flex justify-between items-start bg-gray-50 p-3 rounded-md mb-3 last:mb-0 border border-gray-100"
                  >
                    {/* ส่วนแสดงชื่อและหมายเหตุ */}
                    <div className="flex-1 pr-2">
                      <h3 className="text-lg font-medium text-gray-900">
                        {item.menu_item.name} x {item.quantity}
                      </h3>
                      {item.notes && (
                        <p className="text-sm text-red-600 mt-1">
                          หมายเหตุ: {item.notes}
                        </p>
                      )}
                    </div>

                    {/* ส่วนแสดงสถานะและปุ่ม */}
                    <div className="flex flex-col items-end space-y-2">
                      <span
                        className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColorClass(
                          item.status
                        )} capitalize`}
                      >
                        {item.status === "pending"
                          ? "รอทำ"
                          : item.status === "cooking"
                          ? "กำลังทำ"
                          : "เสร็จแล้ว"}
                      </span>

                      {/* *** (ใหม่) แถบปุ่ม *** */}
                      <div className="flex flex-col sm:flex-row gap-1">
                        {/* ปุ่มเริ่มทำ: แสดงเมื่อสถานะเป็น "รอทำ" */}
                        {item.status === "pending" && (
                          <button
                            onClick={() => updateItemStatus(item.id, "cooking")}
                            className="bg-yellow-500 hover:bg-yellow-600 text-white text-xs px-3 py-1 rounded"
                          >
                            เริ่มทำ
                          </button>
                        )}

                        {/* ปุ่มเสร็จแล้ว: แสดงเมื่อสถานะเป็น "กำลังทำ" */}
                        {item.status === "cooking" && (
                          <button
                            onClick={() => updateItemStatus(item.id, "ready")}
                            className="bg-green-500 hover:bg-green-600 text-white text-xs px-3 py-1 rounded"
                          >
                            เสร็จแล้ว
                          </button>
                        )}

                        {/* (ใหม่) ปุ่มยกเลิก: แสดงเมื่อสถานะเป็น "รอทำ" เท่านั้น */}
                        {item.status === "pending" && (
                          <button
                            onClick={() => handleCancelItem(item)}
                            className="bg-red-500 hover:bg-red-600 text-white text-xs px-3 py-1 rounded"
                          >
                            ยกเลิก
                          </button>
                        )}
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
