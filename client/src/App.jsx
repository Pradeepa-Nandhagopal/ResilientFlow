


import { useEffect, useState } from "react";
import axios from "axios";
import {
  Activity,
  ShieldCheck,
  ShieldAlert,
  Server,
  RefreshCw,
  LayoutDashboard,
  Clock,
  Zap
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";

import "./App.css";
const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function App() {
  const [analytics, setAnalytics] = useState(null);
  const [history, setHistory] = useState([]);
  const [circuitState, setCircuitState] = useState("CLOSED");
  const [bulkhead, setBulkhead] = useState({});
  const [activePage, setActivePage] = useState("Dashboard");
  const [failureEnabled, setFailureEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    try {
      const [analyticsRes, historyRes] = await Promise.all([
        axios.get(`${API}/analytics`),
        axios.get(`${API}/history`)
      ]);

      setAnalytics(analyticsRes.data.analytics);
      setCircuitState(analyticsRes.data.circuitState);
      setFailureEnabled(
          analyticsRes.data.failureSimulationEnabled
      );
      setBulkhead(analyticsRes.data.bulkhead);
      setHistory(historyRes.data.data || []);
      setError("");
    } catch (err) {
      setError(
          "Unable to connect to backend. Check whether server is running."
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleFailure = async (enabled) => {
    setActionLoading(true);

    try {
      await axios.post(
          `${API}/circuit/failure/${enabled ? "on" : "off"}`
      );

      setFailureEnabled(enabled);
      setError("");
      await fetchDashboard();
    } catch (err) {
      setError("Unable to change failure simulation.");
    } finally {
      setActionLoading(false);
    }
  };

  const executeRequest = async () => {
    setActionLoading(true);

    try {
      await axios.get(`${API}/circuit/execute`);
      setError("");
    } catch (err) {
      // Failed requests are also saved in MongoDB.
      setError("Inventory request failed. Check request history.");
    } finally {
      await fetchDashboard();
      setActionLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();

    const interval = setInterval(fetchDashboard, 5000);

    return () => clearInterval(interval);
  }, []);

  const chartData = [
    {
      name: "Successful",
      requests: analytics?.successfulRequests || 0
    },
    {
      name: "Failed",
      requests: analytics?.failedRequests || 0
    }
  ];

  if (loading) {
    return <div className="loading">Loading ResilientFlow...</div>;
  }

  const pageDescriptions = {
    Dashboard: "Monitor your microservice resilience in real time.",
    "Circuit Breaker": "Monitor circuit states and simulate service failures.",
    Bulkhead: "Monitor and control concurrent request capacity."
  };

  return (
      <div className="dashboard">
        <aside className="sidebar">
          <div className="brand">
            <Activity size={27} />
            <span>ResilientFlow</span>
          </div>

          <p className="nav-label">MONITORING</p>

          <button
              className={`nav-item ${
                  activePage === "Dashboard" ? "active" : ""
              }`}
              onClick={() => setActivePage("Dashboard")}
          >
            <LayoutDashboard size={18} />
            Dashboard
          </button>

          <button
              className={`nav-item ${
                  activePage === "Circuit Breaker" ? "active" : ""
              }`}
              onClick={() => setActivePage("Circuit Breaker")}
          >
            <ShieldCheck size={18} />
            Circuit Breaker
          </button>

          <button
              className={`nav-item ${
                  activePage === "Bulkhead" ? "active" : ""
              }`}
              onClick={() => setActivePage("Bulkhead")}
          >
            <Server size={18} />
            Bulkhead
          </button>

          <div className="sidebar-footer">
            <span className="online-dot" />
            System Monitor
            <small>Local environment</small>
          </div>
        </aside>

        <main className="main-content">
          <header className="topbar">
            <div>
              <h1>{activePage}</h1>
              <p>{pageDescriptions[activePage]}</p>
            </div>

            <button className="refresh-btn" onClick={fetchDashboard}>
              <RefreshCw size={16} />
              Refresh
            </button>
          </header>

          {error && <div className="error-banner">{error}</div>}

          {activePage === "Dashboard" && (
              <DashboardPage
                  analytics={analytics}
                  history={history}
                  circuitState={circuitState}
                  bulkhead={bulkhead}
                  chartData={chartData}
                  executeRequest={executeRequest}
                  toggleFailure={toggleFailure}
                  actionLoading={actionLoading}
                  failureEnabled={failureEnabled}
              />
          )}

          {activePage === "Circuit Breaker" && (
              <CircuitBreakerPage
                  circuitState={circuitState}
                  failureEnabled={failureEnabled}
                  toggleFailure={toggleFailure}
                  executeRequest={executeRequest}
                  actionLoading={actionLoading}
                  analytics={analytics}
                  history={history}
              />
          )}

          {activePage === "Bulkhead" && (
              <BulkheadPage bulkhead={bulkhead} />
          )}

          <footer>
            ResilientFlow · Microservice Resilience Monitoring
          </footer>
        </main>
      </div>
  );
}

// DASHBOARD PAGE
function DashboardPage({
                         analytics,
                         history,
                         circuitState,
                         bulkhead,
                         chartData,
                         executeRequest,
                         toggleFailure,
                         actionLoading,
                         failureEnabled
                       }) {
  return (
      <>
        <section
            className={`status-banner ${
                circuitState === "CLOSED" ? "" : "status-warning"
            }`}
        >
          <div>
            <span className="eyebrow">CIRCUIT BREAKER STATUS</span>
            <h2>{circuitState}</h2>
            <p>
              {circuitState === "CLOSED"
                  ? "Service is operating normally."
                  : "Circuit protection is active."}
            </p>
          </div>

          {circuitState === "CLOSED"
              ? <ShieldCheck size={42} />
              : <ShieldAlert size={42} />}
        </section>

        <section className="stats-grid">
          <StatCard
              label="Total Requests"
              value={analytics?.totalRequests ?? 0}
              icon={<Activity />}
          />

          <StatCard
              label="Successful Requests"
              value={analytics?.successfulRequests ?? 0}
              icon={<ShieldCheck />}
              color="green"
          />

          <StatCard
              label="Failed Requests"
              value={analytics?.failedRequests ?? 0}
              icon={<ShieldAlert />}
              color="red"
          />

          <StatCard
              label="Success Rate"
              value={`${analytics?.successRate ?? 0}%`}
              icon={<Activity />}
          />
        </section>

        <section className="content-grid">
          <div className="panel">
            <h3>Request Analytics</h3>
            <p className="panel-subtitle">
              Successful vs failed requests
            </p>

            <div className="chart-container">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar
                      dataKey="requests"
                      fill="#6475ed"
                      radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="panel">
            <h3>Bulkhead Monitoring</h3>
            <p className="panel-subtitle">
              Concurrent request protection
            </p>

            <BulkheadSummary bulkhead={bulkhead} />

            <p>
              Average response time:{" "}
              {analytics?.averageResponseTime ?? 0} ms
            </p>
          </div>
        </section>

        <FailureControls
            executeRequest={executeRequest}
            toggleFailure={toggleFailure}
            actionLoading={actionLoading}
            failureEnabled={failureEnabled}
        />

        <RequestHistory history={history} />
      </>
  );
}

// CIRCUIT BREAKER PAGE
function CircuitBreakerPage({
                              circuitState,
                              failureEnabled,
                              toggleFailure,
                              executeRequest,
                              actionLoading,
                              analytics,
                              history
                            }) {
  return (
      <>
        <section className="panel circuit-detail">
          <div className="detail-heading">
            <div>
              <h3>Circuit Breaker Monitor</h3>
              <p className="panel-subtitle">
                Current protection state of the inventory service
              </p>
            </div>

            {circuitState === "CLOSED"
                ? <ShieldCheck size={45} color="#15945b" />
                : <ShieldAlert size={45} color="#dc5555" />}
          </div>

          <div className={`large-state state-${circuitState.toLowerCase()}`}>
            {circuitState}
          </div>

          <p>
            {circuitState === "CLOSED" &&
                "Requests are allowed through normally."}
            {circuitState === "OPEN" &&
                "Requests are blocked while the service recovers."}
            {circuitState === "HALF-OPEN" &&
                "A trial request is allowed to test service recovery."}
          </p>
        </section>

        <section className="stats-grid">
          <StatCard
              label="Total Requests"
              value={analytics?.totalRequests ?? 0}
              icon={<Activity />}
          />

          <StatCard
              label="Failed Requests"
              value={analytics?.failedRequests ?? 0}
              icon={<ShieldAlert />}
              color="red"
          />

          <StatCard
              label="Success Rate"
              value={`${analytics?.successRate ?? 0}%`}
              icon={<ShieldCheck />}
              color="green"
          />

          <StatCard
              label="Average Response"
              value={`${analytics?.averageResponseTime ?? 0} ms`}
              icon={<Clock />}
          />
        </section>

        <FailureControls
            executeRequest={executeRequest}
            toggleFailure={toggleFailure}
            actionLoading={actionLoading}
            failureEnabled={failureEnabled}
        />

        <RequestHistory history={history.slice(0, 10)} />
      </>
  );
}

// BULKHEAD PAGE
function BulkheadPage({ bulkhead }) {
  const active = bulkhead.activeRequests ?? 0;
  const peak = bulkhead.peakActiveRequests ?? 0;
  const waiting = bulkhead.waitingRequests ?? 0;
  const maximum = bulkhead.maxConcurrentCalls ?? 5;

  return (
      <>
        <section className="panel bulkhead-main">
          <h3>Bulkhead Concurrency Monitor</h3>
          <p className="panel-subtitle">
            Protecting the inventory service from excessive concurrent requests.
          </p>

          <div className="bulkhead-number">
            {peak}
            <span> / {maximum}</span>
          </div>

          <p>Peak concurrent requests reached</p>

          <div className="progress-track">
            <div
                className="progress-fill"
                style={{
                  width: `${Math.min(100, (peak / maximum) * 100)}%`
                }}
            />
          </div>

          <p>{Math.min(100, (peak / maximum) * 100)}% of configured capacity</p>
        </section>

        <section className="stats-grid">
          <StatCard
              label="Active Requests"
              value={active}
              icon={<Activity />}
          />

          <StatCard
              label="Waiting Requests"
              value={waiting}
              icon={<Clock />}
          />

          <StatCard
              label="Peak Requests"
              value={peak}
              icon={<Zap />}
              color="green"
          />

          <StatCard
              label="Maximum Capacity"
              value={maximum}
              icon={<Server />}
          />
        </section>

        <section className="panel">
          <h3>Bulkhead Configuration</h3>
          <div className="configuration-list">
            <div>
              <span>Maximum concurrent calls</span>
              <strong>{maximum}</strong>
            </div>
            <div>
              <span>Maximum waiting time</span>
              <strong>{(bulkhead.maxWaitTime ?? 5000) / 1000} seconds</strong>
            </div>
            <div>
              <span>Current active requests</span>
              <strong>{active}</strong>
            </div>
            <div>
              <span>Current waiting requests</span>
              <strong>{waiting}</strong>
            </div>
          </div>
        </section>
      </>
  );
}

// SHARED COMPONENTS
function StatCard({ label, value, icon, color = "" }) {
  return (
      <div className="stat-card">
        <div className={`stat-icon ${color}`}>{icon}</div>
        <p>{label}</p>
        <h2>{value}</h2>
      </div>
  );
}

function BulkheadSummary({ bulkhead }) {
  const peak = bulkhead.peakActiveRequests ?? 0;
  const maximum = bulkhead.maxConcurrentCalls ?? 5;

  return (
      <>
        <div className="bulkhead-number">
          {peak}
          <span> / {maximum}</span>
        </div>

        <p>Peak concurrent requests</p>

        <div className="progress-track">
          <div
              className="progress-fill"
              style={{
                width: `${Math.min(100, (peak / maximum) * 100)}%`
              }}
          />
        </div>

        <div className="bulkhead-details">
          <span>Active: {bulkhead.activeRequests ?? 0}</span>
          <span>Waiting: {bulkhead.waitingRequests ?? 0}</span>
        </div>
      </>
  );
}

function FailureControls({
                           executeRequest,
                           toggleFailure,
                           actionLoading,
                           failureEnabled
                         }) {
  return (
      <section className="panel controls-panel">
        <div>
          <h3>Failure Simulation</h3>
          <p className="panel-subtitle">
            Test how your system handles inventory service failures.
          </p>
          <p>
            Simulation: <strong>{failureEnabled ? "ENABLED" : "DISABLED"}</strong>
          </p>
        </div>

        <div className="control-buttons">
          <button
              className="danger-btn"
              onClick={() => toggleFailure(true)}
              disabled={actionLoading || failureEnabled}
          >
            Enable Failure
          </button>

          <button
              className="success-btn"
              onClick={() => toggleFailure(false)}
              disabled={actionLoading || !failureEnabled}
          >
            Disable Failure
          </button>

          <button
              className="execute-btn"
              onClick={executeRequest}
              disabled={actionLoading}
          >
            {actionLoading ? "Processing..." : "Execute Request"}
          </button>
        </div>
      </section>
  );
}

function RequestHistory({ history }) {
  return (
      <section className="panel history-panel">
        <h3>Recent Request History</h3>
        <p className="panel-subtitle">
          Latest recorded API requests from MongoDB
        </p>

        <div className="table-wrapper">
          <table>
            <thead>
            <tr>
              <th>Endpoint</th>
              <th>Method</th>
              <th>Status</th>
              <th>Response Time</th>
              <th>Circuit State</th>
              <th>Time</th>
            </tr>
            </thead>

            <tbody>
            {history.map((item) => (
                <tr key={item._id}>
                  <td>{item.endpoint}</td>
                  <td>{item.method}</td>
                  <td>
                  <span
                      className={`status-pill ${
                          item.status === "SUCCESS"
                              ? "success-pill"
                              : "failed-pill"
                      }`}
                  >
                    {item.status}
                  </span>
                  </td>
                  <td>{item.responseTime} ms</td>
                  <td>{item.circuitState}</td>
                  <td>
                    {new Date(item.createdAt).toLocaleTimeString()}
                  </td>
                </tr>
            ))}

            {history.length === 0 && (
                <tr>
                  <td colSpan="6">No request history available.</td>
                </tr>
            )}
            </tbody>
          </table>
        </div>
      </section>
  );
}

export default App;
