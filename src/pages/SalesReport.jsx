// restaurant-frontend/src/pages/SalesReport.jsx
import React, { useState, useEffect } from "react";
import apiClient from "../apiClient";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

// ลงทะเบียน Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

// ฟังก์ชัน helper สำหรับ format วันที่ (YYYY-MM-DD)
const getISODate = (date) => {
  return date.toISOString().split("T")[0];
};

function SalesReport() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ตั้งค่าวันเริ่มต้นเป็นวันแรกของเดือนปัจจุบัน
  const [startDate, setStartDate] = useState(
    getISODate(new Date(new Date().setDate(1)))
  );
  // ตั้งค่าวันสิ้นสุดเป็นวันปัจจุบัน
  const [endDate, setEndDate] = useState(getISODate(new Date()));

  const [reportData, setReportData] = useState({
    summary: null,
    dailySales: [],
    paymentMethods: [],
    topItems: [],
  });

  // เรียก API เมื่อวันที่เปลี่ยนแปลง
  useEffect(() => {
    fetchReports();
  }, [startDate, endDate]);

  const fetchReports = async () => {
    if (!startDate || !endDate) return;

    setLoading(true);
    setError(null);
    try {
      const params = { start_date: startDate, end_date: endDate };

      // เรียก API ทั้ง 2 ตัวพร้อมกัน
      const [summaryRes, topItemsRes] = await Promise.all([
        apiClient.get("/reports/summary", { params }),
        apiClient.get("/reports/top-items", { params }),
      ]);

      setReportData({
        summary: summaryRes.data.summary,
        dailySales: summaryRes.data.daily_sales,
        paymentMethods: summaryRes.data.payment_methods,
        topItems: topItemsRes.data,
      });
    } catch (err) {
      console.error("Error fetching reports:", err);
      setError("ไม่สามารถโหลดข้อมูลรายงานได้");
    } finally {
      setLoading(false);
    }
  };

  // --- ข้อมูลสำหรับ Chart.js ---
  const chartData = {
    labels: reportData.dailySales.map((d) => d.date),
    datasets: [
      {
        label: "ยอดขายรายวัน (บาท)",
        data: reportData.dailySales.map((d) => d.total),
        backgroundColor: "rgba(54, 162, 235, 0.6)",
        borderColor: "rgba(54, 162, 235, 1)",
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { position: "top" },
      title: { display: true, text: "กราฟยอดขายรายวัน" },
    },
  };
  // --- สิ้นสุดส่วน Chart.js ---

  return (
    <div className="p-4 bg-gray-50 min-h-screen">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">
        รายงานสรุปยอดขาย
      </h1>

      {/* ส่วนเลือกวันที่ */}
      <div className="flex flex-col md:flex-row gap-4 mb-6 p-4 bg-white rounded-lg shadow-md">
        <div className="flex-1">
          <label
            htmlFor="start_date"
            className="block text-sm font-medium text-gray-700"
          >
            ตั้งแต่วันที่
          </label>
          <input
            type="date"
            id="start_date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
          />
        </div>
        <div className="flex-1">
          <label
            htmlFor="end_date"
            className="block text-sm font-medium text-gray-700"
          >
            ถึงวันที่
          </label>
          <input
            type="date"
            id="end_date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
          />
        </div>
      </div>

      {loading && (
        <div className="text-center text-xl p-8">กำลังโหลดรายงาน...</div>
      )}
      {error && (
        <div className="text-center text-xl text-red-600 p-8">{error}</div>
      )}

      {!loading && !error && reportData.summary && (
        <>
          {/* การ์ดสรุปยอด */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <SummaryCard
              title="ยอดขายรวมสุทธิ"
              value={`${parseFloat(reportData.summary.total_sales || 0).toFixed(
                2
              )} บาท`}
            />
            <SummaryCard
              title="จำนวนออเดอร์"
              value={`${reportData.summary.total_orders || 0} รายการ`}
            />
            <SummaryCard
              title="ยอดเฉลี่ยต่อออเดอร์"
              value={`${parseFloat(
                reportData.summary.average_order_value || 0
              ).toFixed(2)} บาท`}
            />
          </div>

          {/* ส่วนแสดงผลรายงาน */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* กราฟแท่ง (ซ้าย) */}
            <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold mb-4 text-gray-800">
                ยอดขายรายวัน
              </h2>
              {reportData.dailySales.length > 0 ? (
                <Bar options={chartOptions} data={chartData} />
              ) : (
                <p className="text-gray-500">ไม่มีข้อมูลยอดขายในช่วงเวลานี้</p>
              )}
            </div>

            {/* ข้อมูลสรุป (ขวา) */}
            <div className="space-y-6">
              {/* 5 อันดับขายดี */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-xl font-semibold mb-4 text-gray-800">
                  5 อันดับเมนูขายดี
                </h2>
                {reportData.topItems.length > 0 ? (
                  <ul className="space-y-3">
                    {reportData.topItems.map((item, index) => (
                      <li
                        key={index}
                        className="flex justify-between items-center text-gray-700 border-b pb-2 last:border-b-0"
                      >
                        <span>
                          {index + 1}. {item.item_name}
                        </span>
                        <span className="font-semibold">
                          {item.total_quantity_sold} จาน
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-gray-500">ไม่มีข้อมูล</p>
                )}
              </div>

              {/* สรุปช่องทางชำระเงิน */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-xl font-semibold mb-4 text-gray-800">
                  สรุปช่องทางชำระเงิน
                </h2>
                {reportData.paymentMethods.length > 0 ? (
                  <ul className="space-y-3">
                    {reportData.paymentMethods.map((method, index) => (
                      <li
                        key={index}
                        className="flex justify-between items-center text-gray-700 border-b pb-2 last:border-b-0"
                      >
                        <span className="capitalize">
                          {method.payment_method === "cash"
                            ? "เงินสด"
                            : method.payment_method === "qr_promptpay"
                            ? "QR PromptPay"
                            : method.payment_method === "credit_card"
                            ? "บัตรเครดิต"
                            : "โอนเงิน"}
                        </span>
                        <span className="font-semibold">
                          {parseFloat(method.total_amount).toFixed(2)} บาท
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-gray-500">ไม่มีข้อมูล</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// Component ย่อยสำหรับการ์ดสรุป
const SummaryCard = ({ title, value }) => (
  <div className="bg-white p-6 rounded-lg shadow-md text-center">
    <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">
      {title}
    </h3>
    <p className="mt-1 text-3xl font-semibold text-blue-600">{value}</p>
  </div>
);

export default SalesReport;
