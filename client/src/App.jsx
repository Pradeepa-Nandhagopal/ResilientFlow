
import { useEffect,useRef ,useState } from "react";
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
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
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
  const [simulation, setSimulation] = useState({
  enabled: false,
  failureRate: 100,
  responseDelay: 3000
});
  const simulationDirtyRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    try {
      const [analyticsRes, historyRes, circuitRes] = await Promise.all([
        axios.get(`${API}/analytics`),
        axios.get(`${API}/history`),
        axios.get(`${API}/circuit/status`)
      ]);

      setAnalytics(analyticsRes.data.analytics);
      setCircuitState(analyticsRes.data.circuitState);
      setFailureEnabled(
          analyticsRes.data.failureSimulationEnabled
      );
      if (!simulationDirtyRef.current && circuitRes.data.simulation) {
        setSimulation(circuitRes.data.simulation);
      }
      setBulkhead(analyticsRes.data.bulkhead);
      setHistory(historyRes.data.data || []);
      setError("");
    } catch {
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
    } catch {
      setError("Unable to change failure simulation.");
    } finally {
      setActionLoading(false);
    }
  };


const saveSimulation = async () => {
  setActionLoading(true);

  const configToSave = {
    enabled: simulation.enabled,
    failureRate: Number(simulation.failureRate),
    responseDelay: Number(simulation.responseDelay)
  };

  try {
    const response = await axios.put(`${API}/circuit/simulation`, configToSave);

    // Use the server's returned configuration when available.
    const savedConfig = response.data?.simulation ?? configToSave;

    simulationDirtyRef.current = false;
    setSimulation(savedConfig);
    setFailureEnabled(savedConfig.enabled);
    setError("");
    await fetchDashboard();
  } catch (err) {
    setError(
      err.response?.data?.message || "Unable to save simulation configuration."
    );
  } finally {
    setActionLoading(false);
  }
};


  const executeRequest = async () => {
    setActionLoading(true);

    try {
      await axios.get(`${API}/circuit/execute`);
      setError("");
    } catch {
      // Failed requests are also saved in MongoDB.
      setError("Inventory request failed. Check request history.");
    } finally {
      await fetchDashboard();
      setActionLoading(false);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(fetchDashboard);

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
                  simulation={simulation}
                  setSimulation={(updater) => {
                    simulationDirtyRef.current = true;
                    setSimulation(updater);
                  }}
                  saveSimulation={saveSimulation}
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
  const sloTarget = 99.9;
  const totalRequests = analytics?.totalRequests ?? 0;
  const successfulRequests = analytics?.successfulRequests ?? 0;
  const failedRequests = analytics?.failedRequests ?? 0;
  const availability = totalRequests > 0
    ? (successfulRequests / totalRequests) * 100
    : null;
  const allowedErrorRate = 1 - sloTarget / 100;
  const observedErrorRate = totalRequests > 0
    ? failedRequests / totalRequests
    : 0;
  const errorBudgetRemaining = totalRequests > 0
    ? Math.max(
        0,
        Math.min(
          100,
          ((allowedErrorRate - observedErrorRate) / allowedErrorRate) * 100
        )
      )
    : null;
  const circuitHealthClass = circuitState === "CLOSED"
    ? "state-closed"
    : circuitState === "OPEN"
      ? "state-open"
      : "state-half-open";
                          const latencyData = [...history]
    .slice(0, 20)
    .reverse()
    .map((item, index) => ({
      request: index + 1,
      latency: item.responseTime ?? 0,
      time: new Date(item.createdAt).toLocaleTimeString()
    }));
                          const failureTrendData = [...history]
                            .slice(0, 20)
                            .reverse()
                            .map((item, index) => ({
                              request: index + 1,
                              successful: item.status === "SUCCESS" ? 1 : 0,
                              failed: item.status === "FAILED" ? 1 : 0
                            }));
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

          <StatCard
              label="Failure Rate"
              value={`${
                analytics?.totalRequests
                  ? (
                      (analytics.failedRequests /
                        analytics.totalRequests) * 100
                    ).toFixed(2)
                  : 0
              }%`}
              icon={<ShieldAlert />}
              color="red"
          />

          <StatCard
              label="Average Response Time"
              value={`${analytics?.averageResponseTime ?? 0} ms`}
              icon={<Clock />}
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

        <section className="panel latency-panel">
          <h3>Response Latency Trend</h3>
          <p className="panel-subtitle">
            Response time across the latest 20 recorded requests.
          </p>

          <div className="chart-container">
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={latencyData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#26354b"
                />
                <XAxis
                  dataKey="request"
                  stroke="#8797b0"
                  label={{
                    value: "Recent requests",
                    position: "insideBottom",
                    offset: -5,
                    fill: "#8797b0"
                  }}
                />
                <YAxis stroke="#8797b0" />
                <Tooltip
                  contentStyle={{
                    background: "#111c30",
                    border: "1px solid #23334c",
                    color: "#e7edf7"
                  }}
                  labelFormatter={(value) => `Request ${value}`}
                  formatter={(value) => [`${value} ms`, "Latency"]}
                />
                <Line
                  type="monotone"
                  dataKey="latency"
                  stroke="#5795ff"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-card">
            <h3>Request Failure Trend</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={failureTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#263449" />
                <XAxis dataKey="request" stroke="#94a3b8" />
                <YAxis
                  stroke="#94a3b8"
                  allowDecimals={false}
                  domain={[0, 1]}
                />
                <Tooltip
                  contentStyle={{
                    background: "#111c30",
                    border: "1px solid #23334c",
                    color: "#e7edf7"
                  }}
                  labelFormatter={(value) => `Request ${value}`}
                  formatter={(value, name) => [
                    value === 1 ? "Yes" : "No",
                    name
                  ]}
                />
                <Legend />
                <Bar
                  dataKey="successful"
                  name="Successful"
                  fill="#22c55e"
                />
                <Bar
                  dataKey="failed"
                  name="Failed"
                  fill="#ef4444"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <IncidentAnalysis
          history={history}
          analytics={analytics}
          circuitState={circuitState}
        />

        <section className="panel reliability-panel">
          <h3>Service Health &amp; Reliability</h3>
          <p className="panel-subtitle">
            Based on all recorded requests since monitoring began, with a {sloTarget}% availability objective.

          </p>

          <div className="reliability-grid">
            <div className="reliability-metric">
              <span className="reliability-label">Availability</span>
              <strong className="reliability-value">
                {availability === null ? "—" : `${availability.toFixed(2)}%`}
              </strong>
            </div>

            <div className="reliability-metric">
              <span className="reliability-label">Error Budget Remaining</span>
              <strong className="reliability-value">
                {errorBudgetRemaining === null
                  ? "—"
                  : `${errorBudgetRemaining.toFixed(2)}%`}
              </strong>
              {errorBudgetRemaining !== null && (
                <div
                  className="reliability-budget-track"
                  role="progressbar"
                  aria-label="Error budget remaining"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Number(errorBudgetRemaining.toFixed(2))}
                >
                  <span style={{ width: `${errorBudgetRemaining}%` }} />
                </div>
              )}
            </div>

            <div className="reliability-metric">
              <span className="reliability-label">
                Successful vs Failed Requests
              </span>
              <div className="reliability-counts">
                <span className="state-closed">
                  {successfulRequests} successful
                </span>
                <span className="state-open">
                  {failedRequests} failed
                </span>
              </div>
            </div>

            <div className="reliability-metric">
              <span className="reliability-label">
                Current Circuit Breaker Health
              </span>
              <strong className={`reliability-value ${circuitHealthClass}`}>
                {circuitState}
              </strong>
            </div>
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
                              history,
                              simulation,
                              setSimulation,
                              saveSimulation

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

        <section className="panel simulation-settings">
          <div className="simulation-settings-heading">
            <div>
              <h3>Simulation Configuration</h3>
              <p className="panel-subtitle">
                Configure inventory service failure behaviour.
              </p>
            </div>
            <strong>
              {simulation.enabled ? "ENABLED" : "DISABLED"}
            </strong>
          </div>

          <div className="simulation-field">
            <div className="simulation-label-row">
              <label htmlFor="failureRate">Failure Probability</label>
              <strong>{simulation.failureRate}%</strong>
            </div>

            <input
              id="failureRate"
              type="range"
              min="0"
              max="100"
              step="5"
              value={simulation.failureRate}
              onChange={(e) =>
                setSimulation((current) => ({
                  ...current,
                  failureRate: Number(e.target.value)
                }))
              }
            />
            <div className="simulation-range-labels">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>

          <div className="simulation-field">
            <div className="simulation-label-row">
              <label htmlFor="responseDelay">Response Delay</label>
              <strong>{simulation.responseDelay} ms</strong>
            </div>

            <input
              id="responseDelay"
              type="range"
              min="0"
              max="4000"
              step="100"
              value={simulation.responseDelay}
              onChange={(e) =>
                setSimulation((current) => ({
                  ...current,
                  responseDelay: Number(e.target.value)
                }))
              }
            />
            <div className="simulation-range-labels">
              <span>0 ms</span>
              <span>4000 ms</span>
            </div>
          </div>

          <div className="simulation-settings-footer">
            <label>
              <input
                type="checkbox"
                checked={simulation.enabled}
                onChange={(e) =>
                  setSimulation((current) => ({
                    ...current,
                    enabled: e.target.checked
                  }))
                }
              />
              Enable failure simulation
            </label>

            <button
              className="execute-btn"
              onClick={saveSimulation}
              disabled={actionLoading}
            >
              {actionLoading ? "Saving..." : "Save Configuration"}
            </button>
          </div>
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
  const [endpointSearch, setEndpointSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const methods = [...new Set(history.map((item) => item.method))].sort();
  const filteredHistory = history.filter((item) => {
    const matchesEndpoint = item.endpoint
      .toLowerCase()
      .includes(endpointSearch.trim().toLowerCase());
    const matchesStatus =
      statusFilter === "ALL" || item.status === statusFilter;
    const matchesMethod =
      methodFilter === "ALL" || item.method === methodFilter;

    return matchesEndpoint && matchesStatus && matchesMethod;
  });

  return (
      <section className="panel history-panel">
        <div className="history-heading">
          <div>
            <h3>Live Request Log</h3>
            <p className="panel-subtitle">
              Latest recorded API requests from MongoDB
            </p>
          </div>
          <span className="live-indicator">
            <span className="live-indicator-dot" />
            LIVE
          </span>
        </div>

        <div className="history-filters">
          <label>
            Search endpoint
            <input
              type="search"
              placeholder="Search API endpoint"
              value={endpointSearch}
              onChange={(event) => setEndpointSearch(event.target.value)}
            />
          </label>
          <label>
            Status
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="ALL">All statuses</option>
              <option value="SUCCESS">Success</option>
              <option value="FAILED">Failed</option>
            </select>
          </label>
          <label>
            Method
            <select
              value={methodFilter}
              onChange={(event) => setMethodFilter(event.target.value)}
            >
              <option value="ALL">All methods</option>
              {methods.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
            <tr>
              <th>Endpoint</th>
              <th>Method</th>
              <th>Status</th>
              <th>Response Latency</th>
              <th>Circuit State</th>
              <th>Time</th>
            </tr>
            </thead>

            <tbody>
            {filteredHistory.map((item) => (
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
                  <td>
                    <span className={`circuit-state-pill state-${item.circuitState.toLowerCase()}`}>
                      {item.circuitState}
                    </span>
                  </td>
                  <td>
                    {new Date(item.createdAt).toLocaleTimeString()}
                  </td>
                </tr>
            ))}

            {filteredHistory.length === 0 && (
                <tr>
                  <td colSpan="6">
                    {history.length === 0
                      ? "No request history available."
                      : "No requests match these filters."}
                  </td>
                </tr>
            )}
            </tbody>
          </table>
        </div>
      </section>
  );
}


function IncidentAnalysis({ history, analytics, circuitState }) {
  const failedRequests = history.filter(
    (item) => item.status === "FAILED"
  );

  const failureRate = analytics?.totalRequests
    ? (
        (analytics.failedRequests / analytics.totalRequests) * 100
      ).toFixed(2)
    : "0.00";

  const recentIncidents = failedRequests.slice(0, 5);

  return (
    <section className="panel incident-panel">
      <div className="incident-heading">
        <div>
          <h3>Incident & Failure Analysis</h3>
          <p className="panel-subtitle">
            Recent service failures from MongoDB request history.
          </p>
        </div>

        <span className={`incident-state incident-${circuitState.toLowerCase()}`}>
          {circuitState}
        </span>
      </div>

      <div className="incident-summary">
        <div>
          <span>Total Failed Requests</span>
          <strong>{analytics?.failedRequests ?? 0}</strong>
        </div>

        <div>
          <span>Failure Rate</span>
          <strong>{failureRate}%</strong>
        </div>

        <div>
          <span>Recent Failures</span>
          <strong>{failedRequests.length}</strong>
        </div>
      </div>

      <h4>Recent Incidents</h4>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Endpoint</th>
              <th>HTTP Status</th>
              <th>Response Time</th>
              <th>Circuit State</th>
              <th>Time</th>
            </tr>
          </thead>

          <tbody>
            {recentIncidents.map((item) => (
              <tr key={item._id}>
                <td>{item.endpoint}</td>
                <td>
                  <span className="status-pill failed-pill">
                    {item.statusCode ?? "N/A"}
                  </span>
                </td>
                <td>{item.responseTime ?? 0} ms</td>
                <td>{item.circuitState ?? "N/A"}</td>
                <td>
                  {item.createdAt
                    ? new Date(item.createdAt).toLocaleString()
                    : "N/A"}
                </td>
              </tr>
            ))}

            {recentIncidents.length === 0 && (
              <tr>
                <td colSpan="5">No failed requests in the available history.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default App;
