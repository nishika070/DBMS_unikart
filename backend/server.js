const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// Use a connection pool to avoid single-connection blocking issues
const pool = mysql
  .createPool({
    host: "localhost",
    user: "root",
    password: "dharm@002", // <-- change this if needed
    database: "maggishop_db",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  })
  .promise();

console.log("MySQL pool created");

//  LOGIN API
app.post("/login", async (req, res) => {
  const { user_id, password } = req.body;
  try {
    const [rows] = await pool.query(
      "SELECT * FROM users WHERE user_id = ? AND password = ?",
      [user_id, password]
    );

    if (rows.length > 0) {
      return res.json({ success: true, user: rows[0] });
    } else {
      return res.json({ success: false, message: "Invalid Hostel ID or Password" });
    }
  } catch (err) {
    console.error("/login error:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ✅ GET ITEMS API (Group by ID Ranges)
// ✅ GET ITEMS API (Group by ID Ranges)
// ✅ GET ITEMS API (Grouped by ID Ranges)
app.get("/items", async (req, res) => {
  const sql = "SELECT * FROM items ORDER BY item_id ASC";
  try {
    const [result] = await pool.query(sql);

    // Grouping logic based on your 1–35 IDs
    const grouped = {
      food: result.filter((i) => i.item_id >= 1 && i.item_id <= 10),        // 1–10 packaged snacks
      grocery: result.filter((i) => i.item_id >= 11 && i.item_id <= 20),    // 11–20 daily essentials
      stationery: result.filter((i) => i.item_id >= 21 && i.item_id <= 30), // 21–30 stationery items
      cafe: result.filter((i) => i.item_id >= 31 && i.item_id <= 35),       // 31–35 drinks/cafe
    };

    res.json(grouped);
  } catch (err) {
    console.error("/items error:", err);
    res.status(500).json({ error: err.message });
  }
});


//  PLACE ORDER API (Calls Stored Procedure)
// ✅ PLACE ORDER API (Multiple Items Support)
app.post("/order", async (req, res) => {
  const { user_id, cart, delivery_time } = req.body;

  if (!cart || cart.length === 0) {
    return res.json({ success: false, message: "Cart is empty" });
  }

  try {
    // Use a dedicated connection + transaction to create an order and its items
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Create order row directly and get insertId
      const [orderResult] = await conn.query(
        "INSERT INTO orders (user_id, order_date, status, total_amount, delivery_time) VALUES (?, NOW(), 'Pending', NULL, ?)",
        [user_id, delivery_time]
      );
      const orderId = orderResult.insertId;

      // Insert each item into order_items with correct subtotal
      for (const c of cart) {
        const itemId = c.item?.item_id ?? c.item?.id ?? c.item_id;
        const qty = Number(c.quantity) || 1;
        const price = Number(c.item?.price) || 0;
        const subtotal = price * qty;

        await conn.query(
          "INSERT INTO order_items (order_id, item_id, quantity, subtotal) VALUES (?, ?, ?, ?)",
          [orderId, itemId, qty, subtotal]
        );
      }

      // Update order total
    await conn.query(
  "UPDATE orders SET total_amount = (SELECT SUM(subtotal) FROM order_items WHERE order_id = ?) WHERE order_id = ?",
  [orderId, orderId]
);


      await conn.commit();
      conn.release();

      return res.json({ success: true, message: "Order placed successfully ✅", order_id: orderId });
    } catch (txErr) {
      await conn.rollback();
      conn.release();
      throw txErr;
    }
  } catch (err) {
    console.error("Order Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});



//  Start Backend Server
app.listen(5000, () => {
  console.log(" Backend Server Running at: http://localhost:5000");
});
