// restaurant-frontend/src/pages/TableManagement.jsx
import React, { useState, useEffect } from "react";
import apiClient from "../apiClient";
import Swal from "sweetalert2";

function TableManagement() {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    id: null,
    name: "",
    capacity: "",
    status: "available",
  });

  const statuses = ["available", "occupied", "reserved", "cleaning"];

  useEffect(() => {
    fetchTables();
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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({
      ...form,
      [name]: value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const isEditing = !!form.id;

      if (isEditing) {
        await apiClient.put(`/tables/${form.id}`, form);
      } else {
        await apiClient.post("/tables", form);
      }

      // Alert (Success)
      Swal.fire({
        title: isEditing ? "อัปเดตโต๊ะสำเร็จ!" : "เพิ่มโต๊ะสำเร็จ!",
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
      });

      resetForm();
      fetchTables();
    } catch (err) {
      console.error("Error saving table:", err.response?.data || err.message);
      // Alert (Error)
      Swal.fire({
        title: "เกิดข้อผิดพลาด!",
        text:
          "เกิดข้อผิดพลาดในการบันทึกโต๊ะ: " +
          (err.response?.data?.message || err.message),
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (table) => {
    setForm({
      id: table.id,
      name: table.name,
      capacity: table.capacity,
      status: table.status,
    });
  };

  const handleDelete = async (id) => {
    // Confirm (Delete Item)
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: `คุณต้องการลบโต๊ะ "${name}"? (ต้องเป็นโต๊ะว่างเท่านั้น)`,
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
          await apiClient.delete(`/tables/${id}`);

          // Alert (Success)
          Swal.fire("ลบแล้ว!", "โต๊ะของคุณถูกลบเรียบร้อย", "success");
          fetchTables();
        } catch (err) {
          console.error("Error deleting table:", err);
          // Alert (Error)
          Swal.fire({
            title: "เกิดข้อผิดพลาด!",
            text:
              "เกิดข้อผิดพลาดในการลบโต๊ะ: " +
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
      capacity: "",
      status: "available",
    });
  };

  if (loading && tables.length === 0)
    return (
      <div className="text-center text-xl p-8">กำลังโหลดข้อมูลโต๊ะ...</div>
    );
  if (error)
    return <div className="text-center text-xl text-red-600 p-8">{error}</div>;

  return (
    <div className="p-4 bg-white rounded-lg shadow-lg">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">จัดการโต๊ะ</h1>

      {/* Form เพิ่ม/แก้ไขโต๊ะ */}
      <form
        onSubmit={handleSubmit}
        className="mb-8 p-6 border border-gray-200 rounded-md bg-gray-50"
      >
        <h2 className="text-2xl font-semibold mb-4 text-gray-800">
          {form.id ? "แก้ไขโต๊ะ" : "เพิ่มโต๊ะใหม่"}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-gray-700"
            >
              ชื่อโต๊ะ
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
              htmlFor="capacity"
              className="block text-sm font-medium text-gray-700"
            >
              ความจุ (คน)
            </label>
            <input
              type="number"
              name="capacity"
              id="capacity"
              value={form.capacity}
              onChange={handleChange}
              required
              min="1"
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
            />
          </div>
          <div>
            <label
              htmlFor="status"
              className="block text-sm font-medium text-gray-700"
            >
              สถานะ
            </label>
            <select
              name="status"
              id="status"
              value={form.status}
              onChange={handleChange}
              required
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 bg-white"
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status === "available"
                    ? "ว่าง"
                    : status === "occupied"
                    ? "ไม่ว่าง"
                    : status === "reserved"
                    ? "จอง"
                    : "ทำความสะอาด"}
                </option>
              ))}
            </select>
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
              : "เพิ่มโต๊ะ"}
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

      {/* ตารางแสดงรายการโต๊ะ */}
      <h2 className="text-2xl font-semibold mb-4 text-gray-800">
        รายการโต๊ะทั้งหมด
      </h2>
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-200 rounded-md">
          <thead className="bg-gray-100">
            <tr>
              <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">
                ชื่อโต๊ะ
              </th>
              <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">
                ความจุ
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
            {tables.map((table) => (
              <tr
                key={table.id}
                className="border-b border-gray-200 hover:bg-gray-50"
              >
                <td className="py-3 px-4 text-sm text-gray-800">
                  {table.name}
                </td>
                <td className="py-3 px-4 text-sm text-gray-800">
                  {table.capacity}
                </td>
                <td className="py-3 px-4 text-sm">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      table.status === "available"
                        ? "bg-green-100 text-green-800"
                        : table.status === "occupied"
                        ? "bg-red-100 text-red-800"
                        : table.status === "reserved"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-blue-100 text-blue-800"
                    } capitalize`}
                  >
                    {table.status === "available"
                      ? "ว่าง"
                      : table.status === "occupied"
                      ? "ไม่ว่าง"
                      : table.status === "reserved"
                      ? "จอง"
                      : "ทำความสะอาด"}
                  </span>
                </td>
                <td className="py-3 px-4 text-sm space-x-2">
                  <button
                    onClick={() => handleEdit(table)}
                    className="text-blue-600 hover:text-blue-800 font-medium"
                  >
                    แก้ไข
                  </button>
                  <button
                    onClick={() => handleDelete(table.id, table.name)}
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

export default TableManagement;
