import React, { useState, useEffect } from "react";
import Header from "./Header";

const LandingPage = () => {
  const [hostelId, setHostelId] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [items, setItems] = useState({});
  const [cart, setCart] = useState([]);
  const [deliveryTime, setDeliveryTime] = useState("");
  const [error, setError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [orderLoading, setOrderLoading] = useState(false);
  
  useEffect(() => {
    fetch("http://localhost:5000/items")
      .then((res) => res.json())
      .then((data) => setItems(data))
      .catch((err) => console.log("Error fetching items:", err));
  }, []);

  // Restore login from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem("maggishop_user");
      if (raw) {
        const u = JSON.parse(raw);
        setUser(u);
        setHostelId(u.user_id || "");
        setIsLoggedIn(true);
      }
    } catch (e) {
      console.warn("Failed to parse stored user", e);
    }
  }, []);

  const handleLogin = (e) => {
    e.preventDefault();
    setLoginLoading(true);
    setError("");
    fetch("http://localhost:5000/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: hostelId, password }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setIsLoggedIn(true);
          setUser(data.user);
          localStorage.setItem("maggishop_user", JSON.stringify(data.user));
        } else setError("Invalid Hostel ID or Password");
      })
      .catch((err) => {
        console.error("login error", err);
        setError("Login failed. Try again.");
      })
      .finally(() => setLoginLoading(false));
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setHostelId("");
    setPassword("");
    setCart([]);
    setError("");
    setUser(null);
    localStorage.removeItem("maggishop_user");
  };

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.item.item_id === item.item_id);
      if (existing) {
        return prev.map((c) =>
          c.item.item_id === item.item_id
            ? { ...c, quantity: c.quantity + 1 }
            : c
        );
      } else {
        return [...prev, { item, quantity: 1 }];
      }
    });
  };

  const removeFromCart = (id) =>
    setCart((prev) => prev.filter((c) => c.item.item_id !== id));

  const changeQty = (id, q) =>
    setCart((prev) =>
      prev.map((c) =>
        c.item.item_id === id ? { ...c, quantity: Math.max(1, q) } : c
      )
    );

  const clearCart = () => setCart([]);
  // Handle delivery time input
const handleTimeChange = (e) => {
  setDeliveryTime(e.target.value);
};

  const handleOrder = () => {
    if (!deliveryTime) {
      alert("Please select delivery time.");
      return;
    }

    const userIdToSend = user?.user_id || hostelId;
    setOrderLoading(true);
    fetch("http://localhost:5000/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userIdToSend, cart, delivery_time: deliveryTime }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          // nicer UX
          alert("Order Placed Successfully!");
          setCart([]);
          setDeliveryTime("");
        } else {
          console.error("order failed", data);
          alert("Order failed: " + (data.message || data.error || "Unknown"));
        }
      })
      .catch((err) => {
        console.error("order error", err);
        alert("Order failed. See console for details.");
      })
      .finally(() => setOrderLoading(false));
  };

  return (
    <div className="min-h-screen bg-yellow-50 px-4 py-10">
      <Header hostelId={hostelId} isLoggedIn={isLoggedIn} onLogout={handleLogout} />

      {!isLoggedIn ? (
        <form
          className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md mx-auto border border-yellow-200"
          onSubmit={handleLogin}
        >
          <h2 className="text-2xl font-bold mb-6 text-gray-700 text-center">Login</h2>

          <input
            type="text"
            placeholder="Enter Hostel ID"
            value={hostelId}
            onChange={(e) => setHostelId(e.target.value)}
            className="w-full p-3 mb-4 border rounded-md focus:ring-2 focus:ring-yellow-400 outline-none"
          />

          <input
            type="password"
            placeholder="Enter Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-3 mb-4 border rounded-md focus:ring-2 focus:ring-yellow-400 outline-none"
          />

          {error && <p className="text-red-500 text-sm mb-3 text-center">{error}</p>}

          <button
            type="submit"
            disabled={loginLoading}
            className={`w-full text-white py-3 rounded-md transition ${loginLoading ? "bg-gray-400 cursor-not-allowed" : "bg-yellow-500 hover:bg-yellow-600"}`}
          >
            {loginLoading ? "Logging in..." : "Login"}
          </button>
        </form>
      ) : (
        <div className="flex flex-col md:flex-row max-w-7xl mx-auto gap-6">

          <div className="flex-1 flex flex-col gap-10">
            {Object.entries(items).map(([category, list]) => (
              <div key={category}>
                <h2 className="text-2xl font-bold capitalize mb-4 text-gray-700 border-b-2 border-yellow-400 pb-2">
                  {category}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {list.map((item) => (
                    <div
                      key={item.item_id}
                      className="bg-white p-4 rounded-xl shadow hover:shadow-lg transition flex flex-col justify-between border border-yellow-200 hover:scale-[1.03] cursor-pointer"
                    >
                      <h3 className="text-lg font-semibold mb-1">{item.name}</h3>
                      <p className="text-gray-600 mb-4">₹{item.price}</p>
                      <button
                        onClick={() => addToCart(item)}
                        className="bg-yellow-500 text-white py-2 rounded-md hover:bg-yellow-600 transition font-medium"
                      >
                        Add to Cart
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="w-full md:w-80 bg-white p-6 rounded-xl shadow-lg border border-gray-200 sticky top-10 h-fit">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold">Your Cart</h3>
              <div className="flex items-center gap-3">
                <button onClick={clearCart} className="text-sm text-red-500 hover:underline">Clear</button>
                <button onClick={handleLogout} className="text-sm text-gray-600 hover:underline">Logout</button>
              </div>
            </div>

            {cart.length === 0 ? (
              <p className="text-gray-500 text-center py-10">Your cart is empty</p>
            ) : (
              <>
                <ul className="flex flex-col gap-3 mb-4 max-h-64 overflow-y-auto pr-1">
                  {cart.map((c) => (
                    <li key={c.item.item_id} className="flex justify-between items-center border-b pb-2">
                      <div>
                        <span className="font-medium">{c.item.name}</span>
                        <p className="text-gray-500 text-sm">₹{c.item.price}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => changeQty(c.item.item_id, c.quantity - 1)} className="bg-gray-200 px-2 rounded">-</button>
                        <span>{c.quantity}</span>
                        <button onClick={() => changeQty(c.item.item_id, c.quantity + 1)} className="bg-gray-200 px-2 rounded">+</button>
                        <button onClick={() => removeFromCart(c.item.item_id)} className="text-red-500 font-bold px-2">x</button>
                      </div>
                    </li>
                  ))}
                </ul>

                <p className="font-semibold text-gray-700 mb-3">
                  Total: ₹{cart.reduce((s, c) => s + c.item.price * c.quantity, 0)}
                </p>

                <label className="text-sm font-semibold text-gray-700 mb-1 block">Delivery Time:</label>
                <input
                  type="time"
                  value={deliveryTime}
                  onChange={handleTimeChange}
                  className="w-full p-2 border rounded-md mb-3"
                />
                {error && <p className="text-red-500 text-sm mb-3">{error}</p>}

                <button
                  onClick={handleOrder}
                  disabled={orderLoading}
                  className={`w-full mt-2 py-2 px-4 rounded-md text-white transition ${orderLoading ? "bg-gray-400 cursor-not-allowed" : "bg-green-500 hover:bg-green-600"}`}
                >
                  {orderLoading ? "Placing order..." : "Order Now"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
