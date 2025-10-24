// restaurant-frontend/src/pages/MenuManagement.jsx
import React, { useState, useEffect } from "react";
import apiClient from "../apiClient";
import Swal from "sweetalert2";
function MenuManagement() {
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    id: null,
    name: "",
    description: "",
    price: "",
    category_id: "",
    is_available: true,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [menuRes, catRes] = await Promise.all([
        apiClient.get("/menu-items"),
        apiClient.get("/categories"),
      ]);
      setMenuItems(menuRes.data);
      setCategories(catRes.data);
      if (catRes.data.length > 0) {
        setForm((prev) => ({ ...prev, category_id: catRes.data[0].id }));
      }
      setError(null);
    } catch (err) {
      console.error("Error fetching data:", err);
      setError("ไม่สามารถโหลดข้อมูลเมนูหรือหมวดหมู่ได้");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({
      ...form,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const isEditing = !!form.id;

      if (isEditing) {
        await apiClient.put(`/menu-items/${form.id}`, form);
      } else {
        await apiClient.post("/menu-items", form);
      }

      // Alert (Success)
      Swal.fire({
        title: isEditing ? "อัปเดตเมนูสำเร็จ!" : "เพิ่มเมนูสำเร็จ!",
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
      });

      resetForm();
      fetchData();
    } catch (err) {
      console.error(
        "Error saving menu item:",
        err.response?.data || err.message
      );
      // Alert (Error)
      Swal.fire({
        title: "เกิดข้อผิดพลาด!",
        text:
          "เกิดข้อผิดพลาดในการบันทึกเมนู: " +
          (err.response?.data?.message || err.message),
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (item) => {
    setForm({
      id: item.id,
      name: item.name,
      description: item.description || "",
      price: item.price,
      category_id: item.category_id,
      is_available: item.is_available,
    });
  };

  const handleDelete = async (id) => {
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: `คุณต้องการลบเมนู "${name}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "ใช่, ลบเลย",
      cancelButtonText: "ยกเลิก",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          setLoading(true);
          await apiClient.delete(`/menu-items/${id}`);

          // Alert (Success)
          Swal.fire("ลบแล้ว!", "เมนูของคุณถูกลบเรียบร้อย", "success");
          fetchData();
        } catch (err) {
          console.error("Error deleting menu item:", err);
          // Alert (Error)
          Swal.fire({
            title: "เกิดข้อผิดพลาด!",
            text:
              "เกิดข้อผิดพลาดในการลบเมนู: " +
              (err.response?.data?.message || err.message),
            icon: "error",
          });
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const resetForm = () => {
    setForm({
      id: null,
      name: "",
      description: "",
      price: "",
      category_id: categories.length > 0 ? categories[0].id : "",
      is_available: true,
    });
  };

  if (loading && menuItems.length === 0)
    return (
      <div className="text-center text-xl p-8">กำลังโหลดข้อมูลเมนู...</div>
    );
  if (error)
    return <div className="text-center text-xl text-red-600 p-8">{error}</div>;

  return (
    <div className="p-4 bg-white rounded-lg shadow-lg">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">จัดการเมนูอาหาร</h1>

      {/* Form เพิ่ม/แก้ไขเมนู */}
      <form
        onSubmit={handleSubmit}
        className="mb-8 p-6 border border-gray-200 rounded-md bg-gray-50"
      >
        <h2 className="text-2xl font-semibold mb-4 text-gray-800">
          {form.id ? "แก้ไขเมนู" : "เพิ่มเมนูใหม่"}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-gray-700"
            >
              ชื่อเมนู
            </label>
            <input
              type="text"
              name="name"
              id="name"
              value={form.name}
              onChange={handleChange}
              required
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
            />
          </div>
          <div>
            <label
              htmlFor="price"
              className="block text-sm font-medium text-gray-700"
            >
              ราคา
            </label>
            <input
              type="number"
              name="price"
              id="price"
              value={form.price}
              onChange={handleChange}
              required
              min="0"
              step="0.01"
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
            />
          </div>
          <div className="col-span-1 md:col-span-2">
            <label
              htmlFor="description"
              className="block text-sm font-medium text-gray-700"
            >
              คำอธิบาย
            </label>
            <textarea
              name="description"
              id="description"
              value={form.description}
              onChange={handleChange}
              rows="3"
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
            ></textarea>
          </div>
          <div>
            <label
              htmlFor="category_id"
              className="block text-sm font-medium text-gray-700"
            >
              หมวดหมู่
            </label>
            <select
              name="category_id"
              id="category_id"
              value={form.category_id}
              onChange={handleChange}
              required
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 bg-white"
            >
              <option value="">เลือกหมวดหมู่</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center mt-6">
            <input
              type="checkbox"
              name="is_available"
              id="is_available"
              checked={form.is_available}
              onChange={handleChange}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded"
            />
            <label
              htmlFor="is_available"
              className="ml-2 block text-sm font-medium text-gray-700"
            >
              พร้อมขาย
            </label>
          </div>
        </div>
        <div className="mt-6 flex space-x-3">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white font-semibold rounded-md shadow-md hover:bg-blue-700 transition-colors duration-200"
          >
            {loading
              ? "กำลังบันทึก..."
              : form.id
              ? "บันทึกการแก้ไข"
              : "เพิ่มเมนู"}
          </button>
          {form.id && (
            <button
              type="button"
              onClick={resetForm}
              className="px-6 py-2 bg-gray-200 text-gray-800 font-semibold rounded-md shadow-sm hover:bg-gray-300 transition-colors duration-200"
            >
              ยกเลิก
            </button>
          )}
        </div>
      </form>

      {/* ตารางแสดงรายการเมนู */}
      <h2 className="text-2xl font-semibold mb-4 text-gray-800">
        รายการเมนูทั้งหมด
      </h2>
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-200 rounded-md">
          <thead className="bg-gray-100">
            <tr>
              <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">
                ชื่อเมนู
              </th>
              <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">
                หมวดหมู่
              </th>
              <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">
                ราคา
              </th>
              <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">
                สถานะ
              </th>
              <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">
                การจัดการ
              </th>
            </tr>
          </thead>
          <tbody>
            {menuItems.map((item) => (
              <tr
                key={item.id}
                className="border-b border-gray-200 hover:bg-gray-50"
              >
                <td className="py-3 px-4 text-sm text-gray-800">{item.name}</td>
                <td className="py-3 px-4 text-sm text-gray-800">
                  {item.category?.name || "N/A"}
                </td>
                <td className="py-3 px-4 text-sm text-gray-800">
                  {parseFloat(item.price).toFixed(2)}
                </td>
                <td className="py-3 px-4 text-sm">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      item.is_available
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {item.is_available ? "พร้อมขาย" : "ไม่พร้อมขาย"}
                  </span>
                </td>
                <td className="py-3 px-4 text-sm space-x-2">
                  <button
                    onClick={() => handleEdit(item)}
                    className="text-blue-600 hover:text-blue-800 font-medium"
                  >
                    แก้ไข
                  </button>
                  <button
                    onClick={() => handleDelete(item.id, item.name)}
                    className="text-red-600 hover:text-red-800 font-medium"
                  >
                    ลบ
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default MenuManagement;
