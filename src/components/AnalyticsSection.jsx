import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

const STAGE_COLORS = {
  Applied: "#6b7280",
  OA: "#1d4ed8",
  Interview: "#d97706",
  Selected: "#16a34a"
};

function AnalyticsSection({ analytics, loading }) {
  const {
    totalApplications = 0,
    statusCounts = {},
    interviewRate = 0,
    successRate = 0,
    monthlyApplications = []
  } = analytics;

  const stageData = [
    { stage: "Applied", count: statusCounts.Applied || 0 },
    { stage: "OA", count: statusCounts.OA || 0 },
    { stage: "Interview", count: statusCounts.Interview || 0 },
    { stage: "Selected", count: statusCounts.Selected || 0 }
  ];

  return (
    <section className="section">
      <div className="analytics-header">
        <h2>Analytics & Insights</h2>

        <div className="analytics-badges">
          <span className="metric-pill">Interview Rate: {interviewRate}%</span>
          <span className="metric-pill success">
            Success Rate: {successRate}%
          </span>
        </div>
      </div>

      {loading && totalApplications === 0 ? (
        <p className="empty-message">Loading analytics...</p>
      ) : totalApplications === 0 ? (
        <p className="empty-message">
          Add your first application to see monthly trends and stage charts.
        </p>
      ) : (
        <div className="analytics-grid">
          <div className="chart-card">
            <h3>Monthly Applications (Last 6 Months)</h3>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={monthlyApplications}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#6b7280" }} />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: "#6b7280" }}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    name="Applications"
                    fill="#111827"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="chart-card">
            <h3>Stage Distribution</h3>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={stageData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="stage" tick={{ fontSize: 12, fill: "#6b7280" }} />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: "#6b7280" }}
                  />
                  <Tooltip />
                  <Bar dataKey="count" name="Count" radius={[6, 6, 0, 0]}>
                    {stageData.map((entry) => (
                      <Cell
                        key={entry.stage}
                        fill={STAGE_COLORS[entry.stage]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default AnalyticsSection;
