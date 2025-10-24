import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import apiClient from "../apiClient";
import Swal from "sweetalert2"; // <-- 1. Import Swal

function BillManagement() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  // เราจะไม่ใช้ setError แล้ว แต่จะยิง Swal ทันที
  // const [error, setError] = useState(null);

  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [transactionRef, setTransactionRef] = useState("");

  useEffect(() => {
    fetchOrderDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get(`/orders/${orderId}`);
      setOrder(response.data);
      setDiscount(parseFloat(response.data.discount || 0));
    } catch (err) {
      console.error("Error fetching order details:", err);
      if (err.response && err.response.status === 404) {
        // 2. Alert (Error)
        Swal.fire({
          title: "ไม่พบข้อมูล",
          text: "ไม่พบออเดอร์ที่คุณกำลังค้นหา",
          icon: "error",
          confirmButtonText: "กลับหน้าหลัก",
        }).then(() => {
          navigate("/");
        });
      } else {
        Swal.fire({
          title: "เกิดข้อผิดพลาด",
          text: "ไม่สามารถโหลดรายละเอียดออเดอร์ได้",
          icon: "error",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCheckout = async () => {
    if (!order || order.status === "paid" || order.status === "cancelled") {
      Swal.fire("ไม่สามารถชำระเงินได้", "ออเดอร์นี้ถูกปิดไปแล้ว", "info");
      return;
    }

    const netAmount =
      order.items.reduce((sum, item) => sum + item.price * item.quantity, 0) -
      discount;

    // 3. Confirm (Checkout)
    Swal.fire({
      title: "ยืนยันการชำระเงิน?",
      text: `ยอดรวมสุทธิ ${netAmount.toFixed(2)} บาท ด้วย "${paymentMethod}"`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "ยืนยัน",
      cancelButtonText: "ยกเลิก",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          setLoading(true);
          await apiClient.post(`/orders/${orderId}/checkout`, {
            discount: discount,
            payment_method: paymentMethod,
            transaction_ref: paymentMethod !== "cash" ? transactionRef : null,
          });

          // 4. Alert (Success)
          await Swal.fire({
            title: "ชำระเงินสำเร็จ!",
            icon: "success",
            timer: 2000,
            showConfirmButton: false,
          });
          navigate("/"); // กลับหน้าแดชบอร์ด
        } catch (err) {
          console.error("Error during checkout:", err);
          // 5. Alert (Error)
          Swal.fire({
            title: "เกิดข้อผิดพลาด!",
            text:
              "เกิดข้อผิดพลาดในการชำระเงิน: " +
              (err.response?.data?.message || err.message),
            icon: "error",
          });
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleCancelOrder = async () => {
    if (!order || order.status === "paid" || order.status === "cancelled") {
      Swal.fire("ไม่สามารถยกเลิกได้", "ออเดอร์นี้ถูกปิดไปแล้ว", "info");
      return;
    }

    // 6. Confirm (Cancel Order)
    Swal.fire({
      title: "ยืนยันการยกเลิกออเดอร์?",
      text: `คุณต้องการยกเลิกออเดอร์ ID: ${order.id} โต๊ะ ${order.table.name} ใช่หรือไม่?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "ใช่, ยกเลิกเลย",
      cancelButtonText: "ไม่",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          setLoading(true);
          await apiClient.post(`/orders/${orderId}/cancel`);

          // 7. Alert (Success)
          await Swal.fire({
            title: "ยกเลิกออเดอร์แล้ว",
            icon: "success",
            timer: 2000,
            showConfirmButton: false,
          });
          navigate("/");
        } catch (err) {
          console.error("Error cancelling order:", err);
          // 8. Alert (Error)
          Swal.fire({
            title: "เกิดข้อผิดพลาด!",
            text:
              "เกิดข้อผิดพลาดในการยกเลิกออเดอร์: " +
              (err.response?.data?.message || err.message),
            icon: "error",
          });
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleRemoveOrderItem = async (orderItemId, itemName) => {
    // 9. Confirm (Delete Item)
    Swal.fire({
      title: "ลบรายการอาหาร?",
      text: `คุณแน่ใจที่จะลบ "${itemName}" ออกจากบิล?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "ใช่, ลบเลย",
      cancelButtonText: "ไม่",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          setLoading(true);
          await apiClient.delete(`/order-items/${orderItemId}`);

          // 10. Alert (Success)
          Swal.fire({
            title: "ลบรายการสำเร็จ!",
            icon: "success",
            toast: true, // แสดงแบบ popup เล็กๆ
            position: "top-end",
            timer: 2000,
            showConfirmButton: false,
          });
          fetchOrderDetails(); // โหลดข้อมูลออเดอร์ใหม่
        } catch (err) {
          console.error("Error removing order item:", err);
          // 11. Alert (Error)
          Swal.fire({
            title: "ลบไม่สำเร็จ!",
            text:
              "ไม่สามารถลบรายการอาหารได้: " +
              (err.response?.data?.message || err.message),
            icon: "error",
          });
        } finally {
          setLoading(false);
        }
      }
    });
  };

  // ... (ส่วน Render JSX เหมือนเดิมเป๊ะ) ...
  // (โค้ดส่วน JSX ทั้งหมดของคุณที่นี่)
  if (loading && !order)
    return (
      <div className="text-center text-xl p-8">
        กำลังโหลดรายละเอียดออเดอร์...
      </div>
    );
  // if (error) ... (เราไม่ใช้ state error แล้ว)
  if (!order)
    return <div className="text-center text-xl p-8">ไม่พบข้อมูลออเดอร์</div>;

  const totalAmount = order.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const netAmount = totalAmount - discount;
  const isPaid = order.status === "paid";
  const isCancelled = order.status === "cancelled";

  const renderItemStatus = (status) => {
    switch (status) {
      case "pending":
        return "รอทำ";
      case "cooking":
        return "กำลังทำ";
      case "ready":
        return "พร้อมเสิร์ฟ";
      case "served":
        return "เสิร์ฟแล้ว";
      default:
        return status;
    }
  };
  const getItemStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "bg-red-100 text-red-800";
      case "cooking":
        return "bg-yellow-100 text-yellow-800";
      case "ready":
        return "bg-green-100 text-green-800";
      case "served":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="p-4 bg-white rounded-lg shadow-lg max-w-2xl mx-auto">
      {/* ส่วนหัว */}
      <h1 className="text-3xl font-bold mb-2 text-gray-800">
        บิลสำหรับโต๊ะ: {order.table.name}
      </h1>
      <p className="text-gray-500 mb-6 text-sm">Order ID: {order.id}</p>

      {/* ข้อมูลทั่วไป */}
      <div className="mb-6 grid grid-cols-2 gap-4">
        <p className="text-gray-700 text-lg">
          พนักงาน: <span className="font-semibold">{order.user.name}</span>
        </p>
        <p className="text-gray-700 text-lg">
          วันที่/เวลา:{" "}
          <span className="font-semibold">
            {new Date(order.created_at).toLocaleString()}
          </span>
        </p>
        <p
          className={`col-span-2 text-lg font-bold ${
            isPaid
              ? "text-green-600"
              : isCancelled
              ? "text-red-600"
              : "text-orange-600"
          }`}
        >
          สถานะ:{" "}
          {isPaid
            ? "ชำระเงินแล้ว"
            : isCancelled
            ? "ยกเลิกแล้ว"
            : order.status === "served"
            ? "เสิร์ฟแล้ว"
            : "รอชำระเงิน"}
        </p>
      </div>

      {/* รายการอาหาร */}
      <h2 className="text-2xl font-bold mb-4 text-gray-800 border-b pb-2">
        รายการอาหาร
      </h2>
      <div className="space-y-3 mb-6">
        {order.items.map((item) => (
          <div
            key={item.id}
            className="flex justify-between items-start bg-gray-50 p-3 rounded-md border border-gray-200"
          >
            <div>
              <p className="font-semibold text-gray-900">
                {item.menu_item.name} x {item.quantity}
              </p>
              {item.notes && (
                <p className="text-sm text-gray-600">หมายเหตุ: {item.notes}</p>
              )}
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded-full ${getItemStatusColor(
                  item.status
                )} capitalize`}
              >
                {renderItemStatus(item.status)}
              </span>
            </div>
            <div className="flex items-center space-x-2 text-right">
              <span className="font-bold text-gray-800">
                {(item.price * item.quantity).toFixed(2)} บาท
              </span>
              {!isPaid && !isCancelled && item.status === "pending" && (
                <button
                  onClick={() =>
                    handleRemoveOrderItem(item.id, item.menu_item.name)
                  }
                  disabled={loading}
                  className="text-red-500 hover:text-red-700 text-2xl font-bold"
                  title="ลบรายการ"
                >
                  &times;
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* สรุปยอดเงิน */}
      <div className="border-t border-gray-300 pt-4 mb-6">
        <div className="flex justify-between text-xl font-medium text-gray-800 mb-2">
          <span>ยอดรวมทั้งหมด:</span>
          <span>{totalAmount.toFixed(2)} บาท</span>
        </div>
        <div className="flex justify-between items-center text-xl font-medium text-gray-800 mb-2">
          <span>ส่วนลด:</span>
          {!isPaid && !isCancelled ? (
            <input
              type="number"
              value={discount}
              onChange={(e) =>
                setDiscount(Math.max(0, parseFloat(e.target.value) || 0))
              }
              className="w-28 p-2 border border-gray-300 rounded-md text-right font-semibold"
              min="0"
              max={totalAmount}
              disabled={loading}
            />
          ) : (
            <span>{parseFloat(order.discount).toFixed(2)} บาท</span>
          )}
        </div>
        <div className="flex justify-between text-2xl font-bold text-blue-700 mt-4">
          <span>รวมสุทธิ:</span>
          <span>{netAmount.toFixed(2)} บาท</span>
        </div>
      </div>

      {/* ส่วนเลือกการชำระเงิน */}
      {!isPaid && !isCancelled && (
        <div className="mb-6">
          <h3 className="text-xl font-semibold mb-3 text-gray-800">
            วิธีการชำระเงิน
          </h3>
          <div className="flex flex-wrap gap-3">
            {[
              { value: "cash", label: "เงินสด" },
              { value: "qr_promptpay", label: "QR PromptPay" },
              { value: "credit_card", label: "บัตรเครดิต" },
              { value: "bank_transfer", label: "โอนเงิน" },
            ].map((method) => (
              <label
                key={method.value}
                className={`flex items-center space-x-2 p-3 border rounded-md cursor-pointer ${
                  paymentMethod === method.value
                    ? "bg-blue-50 border-blue-500"
                    : "border-gray-300"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={method.value}
                  checked={paymentMethod === method.value}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="form-radio text-blue-600"
                  disabled={loading}
                />
                <span className="capitalize text-gray-700">{method.label}</span>
              </label>
            ))}
          </div>

          {paymentMethod !== "cash" && (
            <div className="mt-4">
              <label
                htmlFor="transaction_ref"
                className="block text-sm font-medium text-gray-700"
              >
                เลขที่อ้างอิง (ถ้ามี)
              </label>
              <input
                type="text"
                id="transaction_ref"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                placeholder="เลขที่ Slip หรือ Transaction ID"
                disabled={loading}
              />
            </div>
          )}
        </div>
      )}

      {/* ปุ่ม Actions */}
      {!isPaid && !isCancelled && (
        <div className="space-y-3">
          <div className="flex space-x-4">
            <button
              onClick={() => navigate(`/order/${order.table_id}`)}
              disabled={loading}
              className="flex-1 py-3 px-6 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-md shadow-md transition-colors duration-200 disabled:bg-blue-300"
            >
              เพิ่มรายการอาหาร
            </button>
            <button
              onClick={handleCheckout}
              disabled={loading}
              className="flex-1 py-3 px-6 bg-green-600 hover:bg-green-700 text-white font-bold rounded-md shadow-md transition-colors duration-200 disabled:bg-green-300"
            >
              {loading ? "กำลังบันทึก..." : "ชำระเงิน"}
            </button>
          </div>
          <button
            onClick={handleCancelOrder}
            disabled={loading}
            className="w-full py-3 px-6 bg-red-600 hover:bg-red-700 text-white font-bold rounded-md shadow-md transition-colors duration-200 disabled:bg-red-300"
          >
            ยกเลิกออเดอร์
          </button>
        </div>
      )}

      {/* ปุ่มกลับหน้าหลัก */}
      <button
        onClick={() => navigate("/")}
        className="mt-4 w-full py-3 px-6 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-md shadow-sm transition-colors duration-200"
      >
        กลับสู่แดชบอร์ด
      </button>
    </div>
  );
}

export default BillManagement;
