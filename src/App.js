import { useAuth } from "react-oidc-context";
import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";

const API_URL = "https://wbcfke1bch.execute-api.us-east-1.amazonaws.com/dev";

function WorkerPortal({ token }) {
  const [devices, setDevices] = useState([]);
  const [form, setForm] = useState({
    deviceType: "",
    storageType: "",
    nistMethod: "",
    assignedWorker: "",
  });
  const [message, setMessage] = useState("");

  const headers = {
    "Content-Type": "application/json",
    "Authorization": token
  };

  const fetchDevices = async () => {
    const res = await fetch(`${API_URL}/devices`, { headers });
    const data = await res.json();
    setDevices(data.devices);
  };

  useEffect(() => {
    fetchDevices();
  }, []);

  const handleSubmit = async () => {
    const res = await fetch(`${API_URL}/devices`, {
      method: "POST",
      headers,
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setMessage(`Device created: ${data.deviceId}`);
    fetchDevices();
  };

  const processDevice = async (device) => {
    await fetch(`${API_URL}/devices/process`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        nistMethod: device.nistMethod,
        device: {
          deviceId: device.deviceId,
          createdAt: device.createdAt,
          status: device.status,
          step: device.nistMethod
        }
      }),
    });
    setMessage(`Processing started for ${device.deviceId}`);
    fetchDevices();
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Intake a New Device</h2>
      <div style={{ display: "grid", gap: "10px", marginBottom: "20px", maxWidth: "400px" }}>
        <select onChange={e => setForm({ ...form, deviceType: e.target.value })} defaultValue="">
          <option value="" disabled>Device type</option>
          <option value="laptop">Laptop</option>
          <option value="desktop">Desktop</option>
          <option value="tablet">Tablet</option>
          <option value="mobile">Mobile</option>
        </select>
        <select onChange={e => setForm({ ...form, storageType: e.target.value })} defaultValue="">
          <option value="" disabled>Storage type</option>
          <option value="HDD">HDD</option>
          <option value="SSD">SSD</option>
          <option value="NVMe">NVMe</option>
        </select>
        <select onChange={e => setForm({ ...form, nistMethod: e.target.value })} defaultValue="">
          <option value="" disabled>NIST method</option>
          <option value="Clear">Clear (HDD overwrite)</option>
          <option value="Purge">Purge (SSD/NVMe crypto erase)</option>
          <option value="Destroy">Destroy (physical)</option>
        </select>
        <input
          placeholder="Assigned worker name"
          onChange={e => setForm({ ...form, assignedWorker: e.target.value })}
        />
        <button onClick={handleSubmit}>Submit Device</button>
      </div>

      {message && <p style={{ color: "green" }}>{message}</p>}

      <h2>My Devices</h2>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ borderBottom: "1px solid #ccc", textAlign: "left" }}>
            <th style={{ padding: "8px" }}>Device ID</th>
            <th style={{ padding: "8px" }}>Type</th>
            <th style={{ padding: "8px" }}>Storage</th>
            <th style={{ padding: "8px" }}>NIST Method</th>
            <th style={{ padding: "8px" }}>Status</th>
            <th style={{ padding: "8px" }}>Worker</th>
            <th style={{ padding: "8px" }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {devices.map(d => (
            <tr key={d.deviceId} style={{ borderBottom: "1px solid #eee" }}>
              <td style={{ padding: "8px" }}>{d.deviceId}</td>
              <td style={{ padding: "8px" }}>{d.deviceType}</td>
              <td style={{ padding: "8px" }}>{d.storageType}</td>
              <td style={{ padding: "8px" }}>{d.nistMethod}</td>
              <td style={{ padding: "8px" }}>{d.status}</td>
              <td style={{ padding: "8px" }}>{d.assignedWorker}</td>
              <td style={{ padding: "8px" }}>
                <button
                  disabled={d.status === "completed" || d.status === "sanitizing"}
                  onClick={() => processDevice(d)}
                >
                  {d.status === "completed" ? "Done" : d.status === "sanitizing" ? "Processing..." : "Process"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SupervisorDashboard({ token }) {
  const [devices, setDevices] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    intake: 0,
    pending_destroy: 0,
    sanitizing: 0
  });

  const headers = {
    "Content-Type": "application/json",
    "Authorization": token
  };

  const fetchDevices = async () => {
    const res = await fetch(`${API_URL}/devices`, { headers });
    const data = await res.json();
    const all = data.devices;
    setDevices(all);
    setStats({
      total: all.length,
      completed: all.filter(d => d.status === "completed").length,
      intake: all.filter(d => d.status === "intake").length,
      pending_destroy: all.filter(d => d.status === "pending_destroy").length,
      sanitizing: all.filter(d => d.status === "sanitizing").length,
    });
  };

  useEffect(() => {
    fetchDevices();
  }, []);

  const generateCert = async (device) => {
    const res = await fetch(`${API_URL}/devices/cert`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        deviceId: device.deviceId,
        createdAt: device.createdAt
      }),
    });
    const data = await res.json();
    window.open(data.certUrl, "_blank");
    fetchDevices();
  };

  const statusColor = (status) => {
    switch(status) {
      case "completed": return "#22c55e";
      case "intake": return "#3b82f6";
      case "pending_destroy": return "#ef4444";
      case "sanitizing": return "#f59e0b";
      default: return "#6b7280";
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Compliance Overview</h2>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "30px" }}>
        <div style={{ background: "#f3f4f6", borderRadius: "8px", padding: "16px", textAlign: "center" }}>
          <div style={{ fontSize: "13px", color: "#6b7280" }}>Total devices</div>
          <div style={{ fontSize: "28px", fontWeight: "500" }}>{stats.total}</div>
        </div>
        <div style={{ background: "#f0fdf4", borderRadius: "8px", padding: "16px", textAlign: "center" }}>
          <div style={{ fontSize: "13px", color: "#16a34a" }}>Completed</div>
          <div style={{ fontSize: "28px", fontWeight: "500", color: "#16a34a" }}>{stats.completed}</div>
        </div>
        <div style={{ background: "#fef2f2", borderRadius: "8px", padding: "16px", textAlign: "center" }}>
          <div style={{ fontSize: "13px", color: "#dc2626" }}>Pending destroy</div>
          <div style={{ fontSize: "28px", fontWeight: "500", color: "#dc2626" }}>{stats.pending_destroy}</div>
        </div>
        <div style={{ background: "#fffbeb", borderRadius: "8px", padding: "16px", textAlign: "center" }}>
          <div style={{ fontSize: "13px", color: "#d97706" }}>In progress</div>
          <div style={{ fontSize: "28px", fontWeight: "500", color: "#d97706" }}>{stats.sanitizing}</div>
        </div>
      </div>

      <h2>All Devices</h2>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ borderBottom: "1px solid #ccc", textAlign: "left" }}>
            <th style={{ padding: "8px" }}>Device ID</th>
            <th style={{ padding: "8px" }}>Type</th>
            <th style={{ padding: "8px" }}>Storage</th>
            <th style={{ padding: "8px" }}>NIST Method</th>
            <th style={{ padding: "8px" }}>Worker</th>
            <th style={{ padding: "8px" }}>Created</th>
            <th style={{ padding: "8px" }}>Status</th>
            <th style={{ padding: "8px" }}>Steps</th>
            <th style={{ padding: "8px" }}>Cert</th>
          </tr>
        </thead>
        <tbody>
          {devices.map(d => (
            <tr key={d.deviceId} style={{ borderBottom: "1px solid #eee" }}>
              <td style={{ padding: "8px" }}>{d.deviceId}</td>
              <td style={{ padding: "8px" }}>{d.deviceType}</td>
              <td style={{ padding: "8px" }}>{d.storageType}</td>
              <td style={{ padding: "8px" }}>{d.nistMethod}</td>
              <td style={{ padding: "8px" }}>{d.assignedWorker}</td>
              <td style={{ padding: "8px" }}>{new Date(d.createdAt).toLocaleDateString()}</td>
              <td style={{ padding: "8px" }}>
                <span style={{
                  background: statusColor(d.status) + "20",
                  color: statusColor(d.status),
                  padding: "2px 8px",
                  borderRadius: "12px",
                  fontSize: "12px",
                  fontWeight: "500"
                }}>
                  {d.status}
                </span>
              </td>
              <td style={{ padding: "8px", fontSize: "12px", color: "#6b7280" }}>
                {d.steps && d.steps.length > 0 ? d.steps.join(" → ") : "No steps yet"}
              </td>
              <td style={{ padding: "8px" }}>
                {d.status === "completed" ? (
                  d.certUrl ? (
                    <a href={d.certUrl} target="_blank" rel="noreferrer" style={{ color: "#3b82f6" }}>View cert</a>
                  ) : (
                    <button onClick={() => generateCert(d)}>Generate cert</button>
                  )
                ) : (
                  <span style={{ color: "#9ca3af", fontSize: "12px" }}>Not ready</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function App() {
  const auth = useAuth();

  if (auth.isLoading) return <div>Loading...</div>;
  if (auth.error) return <div>Error: {auth.error.message}</div>;

  if (auth.isAuthenticated) {
    const token = auth.user?.id_token;

    return (
      <BrowserRouter>
        <div style={{ fontFamily: "sans-serif", maxWidth: "1100px", margin: "0 auto", padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e5e7eb", paddingBottom: "12px", marginBottom: "20px" }}>
            <h1 style={{ margin: 0 }}>CityServe Device Portal</h1>
            <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
              <Link to="/" style={{ textDecoration: "none", color: "#3b82f6" }}>Worker Portal</Link>
              <Link to="/supervisor" style={{ textDecoration: "none", color: "#3b82f6" }}>Supervisor Dashboard</Link>
              <button onClick={() => auth.removeUser()}>Sign out</button>
            </div>
          </div>

          <Routes>
            <Route path="/" element={<WorkerPortal token={token} />} />
            <Route path="/supervisor" element={<SupervisorDashboard token={token} />} />
          </Routes>
        </div>
      </BrowserRouter>
    );
  }

  return (
    <div style={{ fontFamily: "sans-serif", maxWidth: "400px", margin: "100px auto", textAlign: "center" }}>
      <h1>CityServe Device Portal</h1>
      <p>Sign in to access the device management system.</p>
      <button onClick={() => auth.signinRedirect()}>Sign in</button>
    </div>
  );
}

export default App;