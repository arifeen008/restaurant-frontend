// restaurant-frontend/src/pages/OrderPlacement.jsx
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import apiClient from "../apiClient";
import Swal from "sweetalert2";

function OrderPlacement() {
  const { tableId } = useParams();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tableInfo, setTableInfo] = useState(null);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableId]); // ดึงข้อมูลเมื่อ tableId เปลี่ยน

  const fetchData = async () => {
    try {
      setLoading(true);
      // ดึงข้อมูลโต๊ะ
      const tableRes = await apiClient.get(`/tables/${tableId}`);
      setTableInfo(tableRes.data);

      // ดึงหมวดหมู่พร้อมเมนูในแต่ละหมวด
      const categoryRes = await apiClient.get("/categories?with_items=true");
      setCategories(categoryRes.data);
      if (categoryRes.data.length > 0) {
        setSelectedCategory(categoryRes.data[0].id); // เลือกหมวดหมู่แรกเป็นค่าเริ่มต้น
      }

      // ตรวจสอบว่ามีออเดอร์เก่าอยู่แล้วหรือไม่
      if (tableRes.data.current_order) {
        const currentOrderItems = tableRes.data.current_order.items.map(
          (item) => ({
            menu_item_id: item.menu_item_id,
            name: item.menu_item.name,
            quantity: item.quantity,
            price: parseFloat(item.price), // make sure price is number
            notes: item.notes,
            order_item_id: item.id, // ID ของ order_item (สำหรับลบหรือแก้ไข)
          })
        );
        setCart(currentOrderItems);
      }

      setError(null);
    } catch (err) {
      console.error("Error fetching data:", err);
      setError("ไม่สามารถโหลดข้อมูลเมนูหรือโต๊ะได้");
    } finally {
      setLoading(false);
    }
  };

  const currentCategoryItems =
    categories.find((cat) => cat.id === selectedCategory)?.menu_items || [];

  const addToCart = (item) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find(
        (i) => i.menu_item_id === item.id && !i.order_item_id
      ); // รายการใหม่ที่ยังไม่ถูกส่ง
      if (existingItem) {
        return prevCart.map((i) =>
          i.menu_item_id === item.id && !i.order_item_id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [
        ...prevCart,
        {
          menu_item_id: item.id,
          name: item.name,
          quantity: 1,
          price: parseFloat(item.price),
          notes: "",
        },
      ];
    });
  };

  const updateCartItemQuantity = (index, delta) => {
    setCart((prevCart) => {
      const newCart = [...prevCart];
      newCart[index].quantity += delta;
      if (newCart[index].quantity <= 0) {
        // ถ้าจำนวนเป็น 0 หรือน้อยกว่า ให้ลบรายการออก
        return newCart.filter((_, i) => i !== index);
      }
      return newCart;
    });
  };

  const updateCartItemNotes = (index, notes) => {
    setCart((prevCart) => {
      const newCart = [...prevCart];
      newCart[index].notes = notes;
      return newCart;
    });
  };

  const submitOrder = async () => {
    if (cart.length === 0) {
      // Alert (Warning)
      Swal.fire("ตะกร้าว่าง", "กรุณาเลือกรายการอาหารก่อน", "warning");
      return;
    }

    // กรองเอาเฉพาะรายการใหม่ที่ยังไม่มี order_item_id (ยังไม่ได้ส่งไป backend)
    const newItems = cart.filter((item) => !item.order_item_id);

    if (newItems.length === 0 && tableInfo?.current_order) {
      // Alert (Info)
      Swal.fire("ไม่มีรายการใหม่", "คุณยังไม่ได้เพิ่มรายการอาหารใหม่", "info");
      return;
    }

    const orderData = {
      table_id: tableId,
      user_id: 1, // TODO: แก้เป็น User ที่ Login
      items: newItems.map((item) => ({
        menu_item_id: item.menu_item_id,
        quantity: item.quantity,
        notes: item.notes,
      })),
    };

    try {
      setLoading(true);
      let response;
      const isNewOrder = !tableInfo?.current_order;

      response = await apiClient.post("/orders", orderData);

      // Alert (Success)
      Swal.fire({
        title: isNewOrder ? "ส่งออเดอร์สำเร็จ!" : "เพิ่มรายการอาหารสำเร็จ!",
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
      });

      // refresh ข้อมูลออเดอร์หลังจากส่ง
      // fetchData(); // ดึงข้อมูลออเดอร์ล่าสุด
      navigate(`/bill/${response.data.id}`); // อาจจะ redirect ไปหน้าบิล
    } catch (err) {
      console.error(
        "Error submitting order:",
        err.response?.data || err.message
      );
      // Alert (Error)
      Swal.fire({
        title: "เกิดข้อผิดพลาด!",
        text:
          "เกิดข้อผิดพลาดในการส่งออเดอร์: " +
          (err.response?.data?.message || err.message),
        icon: "error",
      });
      setError(
        "เกิดข้อผิดพลาดในการส่งออเดอร์: " +
          (err.response?.data?.message || err.message)
      );
    } finally {
      setLoading(false);
    }
  };

  const calculateTotal = () => {
    return cart
      .reduce((sum, item) => sum + item.price * item.quantity, 0)
      .toFixed(2);
  };

  if (loading && categories.length === 0)
    return <div className="text-center text-xl p-8">กำลังโหลดเมนู...</div>;
  if (error)
    return <div className="text-center text-xl text-red-600 p-8">{error}</div>;

  return (
    <div className="flex flex-col lg:flex-row gap-6 p-4 bg-white rounded-lg shadow-lg">
      {/* ฝั่งซ้าย: รายการเมนู */}
      <div className="flex-1 lg:w-2/3">
        <h2 className="text-3xl font-bold mb-4 text-gray-800">
          สั่งอาหารสำหรับโต๊ะ {tableInfo?.name}
          {tableInfo?.current_order && (
            <span className="text-lg text-gray-600 ml-2">
              (มีออเดอร์ ID: {tableInfo.current_order.id})
            </span>
          )}
        </h2>

        {/* แถบหมวดหมู่ */}
        <div className="flex space-x-2 mb-4 overflow-x-auto pb-2">
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors duration-200 ${
                selectedCategory === category.id
                  ? "bg-blue-600 text-white shadow-md"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>

        {/* รายการเมนูในหมวดหมู่ที่เลือก */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentCategoryItems.length > 0 ? (
            currentCategoryItems.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-xl font-semibold mb-1 text-gray-800">
                    {item.name}
                  </h3>
                  <p className="text-gray-600 text-sm mb-2">
                    {item.description}
                  </p>
                  <p className="text-lg font-bold text-blue-700">
                    {parseFloat(item.price).toFixed(2)} บาท
                  </p>
                </div>
                <button
                  onClick={() => addToCart(item)}
                  disabled={!item.is_available}
                  className={`mt-4 w-full py-2 rounded-md font-semibold transition-colors duration-200 ${
                    item.is_available
                      ? "bg-green-500 text-white hover:bg-green-600"
                      : "bg-gray-300 text-gray-500 cursor-not-allowed"
                  }`}
                >
                  {item.is_available ? "เพิ่มลงตะกร้า" : "ไม่พร้อมขาย"}
                </button>
              </div>
            ))
          ) : (
            <p className="col-span-full text-center text-gray-500">
              ไม่มีรายการอาหารในหมวดหมู่นี้
            </p>
          )}
        </div>
      </div>

      {/* ฝั่งขวา: ตะกร้าสินค้า (ออเดอร์) */}
      <div className="lg:w-1/3 p-6 bg-gray-50 rounded-lg shadow-md border border-gray-200">
        <h3 className="text-2xl font-bold mb-4 text-gray-800">รายการที่สั่ง</h3>
        {cart.length === 0 ? (
          <p className="text-gray-500">ยังไม่มีรายการอาหารในตะกร้า</p>
        ) : (
          <div className="space-y-4">
            {cart.map((item, index) => (
              <div
                key={item.order_item_id || `${item.menu_item_id}-${index}`}
                className="flex flex-col p-3 border-b border-gray-200 last:border-b-0"
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="font-semibold text-gray-800">
                    {item.name}
                  </span>
                  <span className="text-gray-700">
                    {(item.price * item.quantity).toFixed(2)} บาท
                  </span>
                </div>
                <div className="flex items-center space-x-2 text-gray-600 text-sm mb-2">
                  <button
                    onClick={() => updateCartItemQuantity(index, -1)}
                    disabled={item.order_item_id && item.quantity === 1} // ลบรายการที่ถูกส่งไปแล้วต้องทำในหน้าบิล หรือต้องมี API เฉพาะ
                    className="px-2 py-1 bg-gray-200 rounded-md hover:bg-gray-300"
                  >
                    -
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    onClick={() => updateCartItemQuantity(index, 1)}
                    className="px-2 py-1 bg-gray-200 rounded-md hover:bg-gray-300"
                  >
                    +
                  </button>
                  <span className="ml-auto text-sm">
                    ราคา: {item.price.toFixed(2)}
                  </span>
                </div>
                <input
                  type="text"
                  placeholder="หมายเหตุ (เช่น ไม่เผ็ด)"
                  value={item.notes}
                  onChange={(e) => updateCartItemNotes(index, e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-md text-sm"
                  disabled={!!item.order_item_id} // ถ้าส่งแล้วแก้ไม่ได้
                />
                {item.order_item_id && (
                  <p className="text-xs text-blue-500 mt-1">ส่งไปครัวแล้ว</p>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-gray-300">
          <h4 className="text-xl font-bold flex justify-between text-gray-800">
            <span>ยอดรวม:</span>
            <span>{calculateTotal()} บาท</span>
          </h4>
        </div>
        <button
          onClick={submitOrder}
          disabled={
            loading || cart.filter((item) => !item.order_item_id).length === 0
          } // ปุ่มจะ active เมื่อมีรายการใหม่
          className={`mt-6 w-full py-3 rounded-md font-semibold text-white transition-colors duration-200 ${
            loading || cart.filter((item) => !item.order_item_id).length === 0
              ? "bg-blue-300 cursor-not-allowed"
              : "bg-blue-600 hover:bg-blue-700 shadow-lg"
          }`}
        >
          {loading
            ? "กำลังส่ง..."
            : tableInfo?.current_order
            ? "เพิ่มรายการ"
            : "ยืนยันออเดอร์"}
        </button>
        <button
          onClick={() => navigate("/")}
          className="mt-3 w-full py-3 rounded-md font-semibold text-gray-700 bg-gray-200 hover:bg-gray-300 transition-colors duration-200"
        >
          กลับสู่แดชบอร์ด
        </button>
      </div>
    </div>
  );
}

export default OrderPlacement;
